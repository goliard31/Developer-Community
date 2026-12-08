/**
 * lib/vgpu.ts —— 首页 ShapeWaves 背景所需的最小 WebGPU 封装。
 *
 * 背景：React Bits 的 ShapeWaves 组件依赖 npm 包 `vgpu`。实测 `npm i vgpu@0.6.0`
 * 会连带装入 99MB 依赖（原生 webgpu 绑定、@modelcontextprotocol/server、three 等），
 * 其中大部分只有 Node CLI 才用，对一个纯前端背景动画是纯粹的浪费，也会拖慢服务器的
 * `npm install --omit=dev`。而组件本身只用到 8 个很薄的 WebGPU 包装函数：
 * init / surface / target / uniforms / storage / sampler / effect / frame。
 *
 * 因此这里按同一套调用约定实现了这 8 个函数（无新增依赖），行为与 vgpu 一致：
 *   - `gpu.gpu` 是原始 GPUDevice，`gpu.device.createTexture()` 返回带 `.gpu` 的包装对象；
 *   - `effect()` 在没有 @vertex 入口时自动补一个全屏三角形顶点阶段；
 *   - `frame(gpu, f => f.pass(target, effect))` 一次提交一帧内的多个渲染通道；
 *   - uniform 缓冲区布局从 WGSL struct 推导，绑定时才创建缓冲区。
 *
 * 只实现 ShapeWaves 用到的部分，不是 vgpu 的完整替代品。
 */

/* ------------------------------------------------- WebGPU 常量（本文件内自持） */

const BUFFER_USAGE = {
  MAP_READ: 0x0001,
  MAP_WRITE: 0x0002,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  INDEX: 0x0010,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100,
  QUERY_RESOLVE: 0x0200,
} as const;

const TEXTURE_USAGE = {
  COPY_SRC: 0x01,
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  STORAGE_BINDING: 0x08,
  RENDER_ATTACHMENT: 0x10,
} as const;

const SHADER_STAGE = { VERTEX: 0x1, FRAGMENT: 0x2, COMPUTE: 0x4 } as const;

const FULLSCREEN_VERTEX_SOURCE = `
struct VgpuFullscreenVertexOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};
@vertex fn vgpu_fullscreen_vs(@builtin(vertex_index) vi: u32) -> VgpuFullscreenVertexOut {
  var pos = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var uv = array<vec2f, 3>(vec2f(0.0, 1.0), vec2f(2.0, 1.0), vec2f(0.0, -1.0));
  var out: VgpuFullscreenVertexOut;
  out.position = vec4f(pos[vi], 0.0, 1.0);
  out.uv = uv[vi];
  return out;
}
`;

/* ------------------------------------------------------------------ 类型 */

export interface VgpuTexture {
  /** 原始 GPUTexture */
  gpu: any;
  destroy(): void;
}

export interface VgpuDevice {
  createTexture(desc: {
    size: [number, number];
    format?: string;
    usage?: string[];
    label?: string;
  }): VgpuTexture;
}

export interface VgpuSurface {
  readonly size: [number, number];
  readonly format: string;
  readonly context: any;
  resize(size: [number, number]): void;
}

export interface VgpuTarget {
  readonly size: [number, number];
  readonly format: string;
  /** 原始 GPUTexture */
  readonly gpu: any;
  resize(size: [number, number]): void;
}

export interface VgpuUniforms {
  set(values: Record<string, number[]>): void;
  /** 绑定到着色器之后才存在 */
  readonly gpu: any;
  readonly layoutSize: number;
}

export interface VgpuStorage {
  readonly size: number;
  readonly gpu: any;
  write(data: ArrayBufferView | ArrayBuffer, offset?: number): void;
  destroy(): void;
}

export interface VgpuEffect {
  set(values: Record<string, unknown>): void;
  compile(target: VgpuTarget | { colors: string[] }): Promise<void>;
  /** @internal 供 frame() 使用 */
  encode(pass: any, format: string): void;
}

export interface VgpuGpu {
  /** 原始 GPUDevice */
  gpu: any;
  device: VgpuDevice;
  onError(cb: (error: Error) => void): () => void;
  dispose(): void;
}

/* ------------------------------------------------------- WGSL 结构解析 */

type BindingKind = 'uniform' | 'storage' | 'texture' | 'sampler';

interface ParsedBinding {
  index: number;
  name: string;
  kind: BindingKind;
  structName?: string;
}

function parseBindings(source: string): ParsedBinding[] {
  const out: ParsedBinding[] = [];
  const re = /@binding\((\d+)\)\s*var(?:<([^>]*)>)?\s*(\w+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    const index = Number(m[1]);
    const addressSpace = m[2];
    const name = m[3];
    const type = m[4].trim();
    if (addressSpace && /uniform/.test(addressSpace)) {
      out.push({ index, name, kind: 'uniform', structName: type });
    } else if (addressSpace && /storage/.test(addressSpace)) {
      out.push({ index, name, kind: 'storage' });
    } else if (type === 'sampler') {
      out.push({ index, name, kind: 'sampler' });
    } else {
      out.push({ index, name, kind: 'texture' });
    }
  }
  return out.sort((a, b) => a.index - b.index);
}

interface FieldLayout {
  name: string;
  offset: number;
  length: number;
}

function alignUp(value: number, align: number): number {
  return Math.ceil(value / align) * align;
}

function typeInfo(type: string): { size: number; align: number; length: number } {
  const vec = /^vec([234])[fiu]$/.exec(type);
  if (vec) {
    const length = Number(vec[1]);
    return { size: length * 4, align: length === 2 ? 8 : 16, length };
  }
  return { size: 4, align: 4, length: 1 };
}

/** 解析 WGSL struct，算出 uniform 缓冲区大小与每个字段的偏移。 */
function structLayout(source: string, name: string): { size: number; fields: FieldLayout[] } {
  const re = new RegExp(`struct\\s+${name}\\s*\\{([\\s\\S]*?)\\}`);
  const body = re.exec(source)?.[1] ?? '';
  const memberRe = /(\w+)\s*:\s*(vec[234][fiu]|f32|i32|u32)/g;
  const fields: FieldLayout[] = [];
  let offset = 0;
  let align = 16;
  let m: RegExpExecArray | null;
  while ((m = memberRe.exec(body))) {
    const info = typeInfo(m[2]);
    offset = alignUp(offset, info.align);
    fields.push({ name: m[1], offset, length: info.length });
    offset += info.size;
    align = Math.max(align, info.align);
  }
  return { size: alignUp(Math.max(offset, 16), 16), fields };
}

/* --------------------------------------------- 资源标识（判断是否要重建绑定组） */

const resourceIds = new WeakMap<object, number>();
let nextResourceId = 1;

function resourceId(value: unknown): string {
  if (value === null || value === undefined) return 'none';
  if (typeof value !== 'object') return String(value);
  let id = resourceIds.get(value as object);
  if (id === undefined) {
    id = nextResourceId++;
    resourceIds.set(value as object, id);
  }
  return String(id);
}

/* ------------------------------------------------------------ 具体实现 */

class SharedUniformsImpl implements VgpuUniforms {
  private gpuRef: VgpuGpu;
  private values: Record<string, number[]> = {};
  private layout: { size: number; fields: FieldLayout[] } | null = null;
  private buffer: any = null;

  constructor(gpu: VgpuGpu, values: Record<string, number[]>) {
    this.gpuRef = gpu;
    this.values = { ...values };
  }

  /** 由 effect 在绑定时调用：从着色器里拿到 struct 布局后再建缓冲区。 */
  adopt(structName: string, source: string): void {
    if (this.layout) return;
    this.layout = structLayout(source, structName);
    this.buffer = this.gpuRef.gpu.createBuffer({
      size: this.layout.size,
      usage: BUFFER_USAGE.UNIFORM | BUFFER_USAGE.COPY_DST,
      label: `${structName}.sharedUniform`,
    });
    this.write();
  }

  set(values: Record<string, number[]>): void {
    Object.assign(this.values, values);
    this.write();
  }

  get gpu(): any {
    return this.buffer;
  }

  get layoutSize(): number {
    return this.layout ? this.layout.size : 0;
  }

  private write(): void {
    if (!this.layout || !this.buffer) return;
    const data = new Float32Array(this.layout.size / 4);
    for (const field of this.layout.fields) {
      const value = this.values[field.name];
      if (!value) continue;
      for (let i = 0; i < field.length; i++) data[field.offset / 4 + i] = Number(value[i] ?? 0);
    }
    this.gpuRef.gpu.queue.writeBuffer(this.buffer, 0, data);
  }
}

class StorageBufferImpl implements VgpuStorage {
  readonly size: number;
  private gpuRef: VgpuGpu;
  private buffer: any;
  private destroyed = false;

  constructor(gpu: VgpuGpu, bytes: number) {
    this.gpuRef = gpu;
    this.size = Math.max(4, bytes);
    this.buffer = gpu.gpu.createBuffer({
      size: this.size,
      usage: BUFFER_USAGE.STORAGE | BUFFER_USAGE.COPY_DST | BUFFER_USAGE.COPY_SRC,
      label: 'shape-waves-charges',
    });
  }

  get gpu(): any {
    return this.buffer;
  }

  write(data: ArrayBufferView | ArrayBuffer, offset = 0): void {
    if (this.destroyed) return;
    this.gpuRef.gpu.queue.writeBuffer(this.buffer, offset, data as BufferSource);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.buffer.destroy();
  }
}

class CanvasSurfaceImpl implements VgpuSurface {
  readonly format: string;
  readonly context: any;

  constructor(
    private gpuRef: VgpuGpu,
    private canvas: HTMLCanvasElement,
    opts: { dpr?: number; size?: [number, number]; format?: string } = {},
  ) {
    void gpuRef;
    const context = canvas.getContext('webgpu') as unknown as {
      configure: (config: Record<string, unknown>) => void;
    } | null;
    if (!context) throw new Error('canvas.getContext("webgpu") 失败：当前浏览器不支持 WebGPU');
    this.context = context;
    this.format = opts.format ?? (navigator as any).gpu?.getPreferredCanvasFormat?.() ?? 'bgra8unorm';
    if (opts.size) {
      canvas.width = Math.max(1, Math.floor(opts.size[0]));
      canvas.height = Math.max(1, Math.floor(opts.size[1]));
    }
    context.configure({
      device: gpuRef.gpu,
      format: this.format,
      alphaMode: 'premultiplied',
    });
  }

  get size(): [number, number] {
    return [this.canvas.width, this.canvas.height];
  }

  resize(size: [number, number]): void {
    this.canvas.width = Math.max(1, Math.floor(size[0]));
    this.canvas.height = Math.max(1, Math.floor(size[1]));
  }
}

class OffscreenTargetImpl implements VgpuTarget {
  readonly format: string;
  private gpuRef: VgpuGpu;
  private texture: any;
  private currentSize: [number, number];

  constructor(gpu: VgpuGpu, opts: { size: [number, number]; format?: string; label?: string }) {
    this.gpuRef = gpu;
    this.format = opts.format ?? 'rgba8unorm';
    this.currentSize = [Math.max(1, Math.floor(opts.size[0])), Math.max(1, Math.floor(opts.size[1]))];
    this.texture = this.allocate(this.currentSize, opts.label);
  }

  private allocate(size: [number, number], label?: string): any {
    return this.gpuRef.gpu.createTexture({
      size,
      format: this.format,
      usage: TEXTURE_USAGE.RENDER_ATTACHMENT | TEXTURE_USAGE.TEXTURE_BINDING,
      label,
    });
  }

  get gpu(): any {
    return this.texture;
  }

  get size(): [number, number] {
    return this.currentSize;
  }

  resize(size: [number, number]): void {
    const next: [number, number] = [Math.max(1, Math.floor(size[0])), Math.max(1, Math.floor(size[1]))];
    if (next[0] === this.currentSize[0] && next[1] === this.currentSize[1]) return;
    const previous = this.texture;
    this.texture = this.allocate(next);
    this.currentSize = next;
    previous.destroy();
  }
}

class EffectImpl implements VgpuEffect {
  private bindings: ParsedBinding[];
  private hasVertex: boolean;
  private module: any;
  private bindGroupLayout: any;
  private pipelineLayout: any;
  private pipelines = new Map<string, any>();
  private values: Record<string, unknown>;
  private bindGroup: any = null;
  private bindGroupKey = '';

  constructor(
    private gpuRef: VgpuGpu,
    private source: string,
    opts: { label?: string; set?: Record<string, unknown> } = {},
  ) {
    const label = opts.label ?? 'effect';
    this.bindings = parseBindings(source);
    this.hasVertex = /@vertex/.test(source);
    this.module = gpuRef.gpu.createShaderModule({
      code: this.hasVertex ? source : `${FULLSCREEN_VERTEX_SOURCE}\n${source}`,
      label,
    });
    this.bindGroupLayout = gpuRef.gpu.createBindGroupLayout({
      label: `${label}.bgl`,
      entries: this.bindings.map((b) => {
        if (b.kind === 'uniform') {
          return { binding: b.index, visibility: SHADER_STAGE.FRAGMENT, buffer: { type: 'uniform' as const } };
        }
        if (b.kind === 'storage') {
          return {
            binding: b.index,
            visibility: SHADER_STAGE.FRAGMENT,
            buffer: { type: 'read-only-storage' as const },
          };
        }
        if (b.kind === 'sampler') {
          return { binding: b.index, visibility: SHADER_STAGE.FRAGMENT, sampler: { type: 'filtering' as const } };
        }
        return { binding: b.index, visibility: SHADER_STAGE.FRAGMENT, texture: { sampleType: 'float' as const } };
      }),
    });
    this.pipelineLayout = gpuRef.gpu.createPipelineLayout({
      label: `${label}.pl`,
      bindGroupLayouts: [this.bindGroupLayout],
    });
    this.values = { ...(opts.set ?? {}) };
    // uniform 布局要从着色器里推导，所以 effect 一建成就让 shared uniforms 落地。
    for (const b of this.bindings) {
      if (b.kind !== 'uniform') continue;
      const value = this.values[b.name];
      if (value instanceof SharedUniformsImpl && b.structName) value.adopt(b.structName, source);
    }
    this.refreshBindGroup();
  }

  set(values: Record<string, unknown>): void {
    for (const [key, value] of Object.entries(values)) this.values[key] = value;
    this.refreshBindGroup();
  }

  compile(target: VgpuTarget | { colors: string[] }): Promise<void> {
    this.pipeline(targetFormat(target));
    return Promise.resolve();
  }

  encode(pass: any, format: string): void {
    pass.setPipeline(this.pipeline(format));
    if (this.bindGroup) pass.setBindGroup(0, this.bindGroup);
    pass.draw(3);
  }

  private pipeline(format: string): any {
    let pipeline = this.pipelines.get(format);
    if (pipeline) return pipeline;
    pipeline = this.gpuRef.gpu.createRenderPipeline({
      label: 'shape-waves-pipeline',
      layout: this.pipelineLayout,
      vertex: { module: this.module, entryPoint: this.hasVertex ? 'vs_main' : 'vgpu_fullscreen_vs' },
      fragment: { module: this.module, entryPoint: 'fs_main', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
    this.pipelines.set(format, pipeline);
    return pipeline;
  }

  /** 资源本身没变就不重建绑定组（uniform 的数值变化不需要新绑定组）。 */
  private refreshBindGroup(): void {
    const key = this.bindings.map((b) => `${b.index}:${resourceId(this.values[b.name])}`).join(',');
    if (key === this.bindGroupKey && this.bindGroup) return;
    this.bindGroupKey = key;
    this.bindGroup = this.gpuRef.gpu.createBindGroup({
      label: 'shape-waves-bind',
      layout: this.bindGroupLayout,
      entries: this.bindings.map((b) => {
        const value = this.values[b.name] as any;
        if (b.kind === 'uniform') return { binding: b.index, resource: { buffer: value.gpu, offset: 0, size: value.layoutSize } };
        if (b.kind === 'storage') return { binding: b.index, resource: { buffer: value.gpu } };
        if (b.kind === 'sampler') return { binding: b.index, resource: value };
        return { binding: b.index, resource: value.gpu.createView() };
      }),
    });
  }
}

function targetFormat(target: VgpuSurface | VgpuTarget | { colors: string[] }): string {
  if ('colors' in target && Array.isArray((target as { colors?: string[] }).colors)) {
    return (target as { colors: string[] }).colors[0] ?? 'rgba8unorm';
  }
  return (target as VgpuTarget | VgpuSurface).format;
}

function targetView(target: VgpuSurface | VgpuTarget): any {
  const canvasSurface = target as CanvasSurfaceImpl;
  if (canvasSurface.context) return canvasSurface.context.getCurrentTexture().createView();
  return (target as VgpuTarget).gpu.createView();
}

/* ------------------------------------------------------------- 导出 API */

export function init(opts: { powerPreference?: 'low-power' | 'high-performance' } = {}): Promise<VgpuGpu> {
  return (async () => {
    const nav = navigator as any;
    if (!nav.gpu) throw new Error('当前浏览器不支持 WebGPU（navigator.gpu 不存在）');
    const adapter = await nav.gpu.requestAdapter({ powerPreference: opts.powerPreference });
    if (!adapter) throw new Error('WebGPU 适配器获取失败（requestAdapter 返回 null）');
    const device = await adapter.requestDevice();

    const usageFromNames = (names: string[]): number =>
      names.reduce((acc, name) => acc | (TEXTURE_USAGE as any)[name.toUpperCase()], 0);

    const deviceWrapper: VgpuDevice = {
      createTexture(desc) {
        const texture = device.createTexture({
          size: [desc.size[0], desc.size[1]],
          format: desc.format ?? 'rgba8unorm',
          usage: usageFromNames(desc.usage ?? ['texture_binding', 'copy_dst', 'render_attachment']),
          label: desc.label,
        });
        return {
          gpu: texture,
          destroy() {
            texture.destroy();
          },
        };
      },
    };

    const gpu: VgpuGpu = {
      gpu: device,
      device: deviceWrapper,
      onError(cb) {
        const onUncaptured = (event: any) => cb(new Error(event?.error?.message ?? 'WebGPU 未知错误'));
        device.addEventListener?.('uncapturederror', onUncaptured);
        let released = false;
        void device.lost?.then((info: any) => {
          if (released) return;
          cb(new Error(`GPU 设备已丢失：${info?.reason ?? 'unknown'}`));
        });
        return () => {
          released = true;
          device.removeEventListener?.('uncapturederror', onUncaptured);
        };
      },
      dispose() {
        device.destroy();
      },
    };
    return gpu;
  })();
}

export function surface(
  gpu: VgpuGpu,
  canvas: HTMLCanvasElement,
  opts: { dpr?: number; size?: [number, number]; autoResize?: boolean; format?: string } = {},
): VgpuSurface {
  return new CanvasSurfaceImpl(gpu, canvas, opts);
}

export function target(gpu: VgpuGpu, opts: { size: [number, number]; format?: string; label?: string }): VgpuTarget {
  return new OffscreenTargetImpl(gpu, opts);
}

export function uniforms(gpu: VgpuGpu, values: Record<string, number[]>): VgpuUniforms {
  return new SharedUniformsImpl(gpu, values);
}

export function storage(gpu: VgpuGpu, bytes: number, _access: 'read' | 'read-write' = 'read-write'): VgpuStorage {
  return new StorageBufferImpl(gpu, bytes);
}

export function sampler(gpu: VgpuGpu, desc: Record<string, unknown> = {}): any {
  return gpu.gpu.createSampler(desc);
}

export function effect(
  gpu: VgpuGpu,
  source: string,
  opts: { label?: string; set?: Record<string, unknown> } = {},
): VgpuEffect {
  return new EffectImpl(gpu, source, opts);
}

export function frame(
  gpu: VgpuGpu,
  cb: (currentFrame: { pass(target: VgpuSurface | VgpuTarget, fx: VgpuEffect): void }) => void,
): void {
  const encoder = gpu.gpu.createCommandEncoder({ label: 'shape-waves-frame' });
  const currentFrame = {
    pass(target: VgpuSurface | VgpuTarget, fx: VgpuEffect) {
      const pass = encoder.beginRenderPass({
        label: 'shape-waves-pass',
        colorAttachments: [
          {
            view: targetView(target),
            loadOp: 'clear' as const,
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
            storeOp: 'store' as const,
          },
        ],
      });
      fx.encode(pass, targetFormat(target));
      pass.end();
    },
  };
  cb(currentFrame);
  gpu.gpu.queue.submit([encoder.finish()]);
}
