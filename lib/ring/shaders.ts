/**
 * 环形卡片两视图（Inside / Outside）——WebGL2 着色器。
 *
 * 两趟渲染：
 *  1) 卡片趟：22 张卡片各自由 98 条竖列组成（96 条在卡内 + 两侧各 1 条余量），
 *     顶点着色器按规格计算每列的屏幕位姿，片元着色器画流体渐变（正面）或图片（背面），
 *     并按从远到近的顺序以预乘 alpha 画进离屏纹理。
 *  2) 合成趟：全屏采样该纹理；Inside 时在两侧 160px 玻璃带内做折射偏移 + 七采样色散 + 高光。
 *
 * 关键公式（全部来自用户规格）：
 *   s = wrap(i*step - offset)                    弧向位置，缠绕到 [-N*step/2, N*step/2)
 *   c = bend / R                                 有符号曲率
 *   a = s*c, x = sin(a)/c, z = (1-cos(a))/c      bend=1 为 Inside（z 朝观众），-1 为 Outside
 *   P = mix(pIn, pOut, (1-bend)/2)              眼睛到正面卡的距离
 *   屏幕坐标 = (x*P/(P-z), y*P/(P-z))           以画面中心为原点
 */

/** 六套调色板，每套 4 色（c0..c3），按卡片序号循环取用。 */
export const PALETTES: readonly (readonly [string, string, string, string])[] = [
  ['#ff7a3d', '#ff3d77', '#ffc46b', '#7a2cff'], // Tangerine
  ['#00c2c7', '#2f6bff', '#9ff3e0', '#0b2a6f'], // Lagoon
  ['#ff8fb1', '#ffd1dc', '#b84dff', '#ff5a5f'], // Peony
  ['#ffe14d', '#7ee081', '#ff9f1c', '#2ec4b6'], // Citrus
  ['#6a5cff', '#b18cff', '#ff7ad9', '#1b1464'], // Iris
  ['#2af598', '#009efd', '#b3ffab', '#12123a'], // Aurora
];

/** 两趟共用的工具函数。 */
const COMMON = /* glsl */ `
const float PI = 3.141592653589793;

/** 自带反向边界支持的 smoothstep（GLSL 对 edge0 >= edge1 未定义）。 */
float sstep(float a, float b, float x) {
  float t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

/** 值噪声；uv 的 1 个单位约等于卡片宽度 / 0.9 个像素。 */
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

/** fBm 3 个八度：每八度后旋转 (0.8,-0.6;0.6,0.8)、缩放 2.02、平移 (1.7,9.2)、振幅减半。
 *  blurPx 为换算成卡片像素的模糊半径：比模糊更细的八度按比例衰减。 */
float fbm3(vec2 p, float cellPx, float blurPx) {
  float amp = 0.5;
  float sum = 0.0;
  float norm = 0.0;
  float freq = 1.0;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    float period = cellPx / freq;
    float keep = 1.0 - sstep(period * 0.6, period * 1.6, blurPx);
    sum += amp * keep * vnoise(p);
    norm += amp * keep;
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / max(norm, 1e-4);
}

vec3 srgb(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}

vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
`;

/** 卡片趟顶点着色器：静态属性只有 (卡片序号, 列号, 列内角点)，其余全部按帧推算。 */
export const CARDS_VERT = /* glsl */ `#version 300 es
precision highp float;

layout(location = 0) in float aCard;   // 0..N-1
layout(location = 1) in float aCol;    // 0..TOTAL_COLS-1（第 0 列与最后一列是模糊余量）
layout(location = 2) in vec2 aCorner;  // 列内角点：(0,0) 左上 (1,0) 右上 (1,1) 右下 (0,1) 左下

uniform float uOffset;
uniform float uBend;
uniform float uP;
uniform float uStep;
uniform float uR;
uniform float uN;
uniform float uW;
uniform float uH;
uniform float uCols;
uniform float uPressCard;
uniform float uPressAmount;
uniform vec2 uResolution;
uniform float uScale;    // 世界→屏幕整体缩放（随画布高度，让卡片铺满整屏）

out float vCard;
out vec2 vLocal;    // 相对卡片中心的像素（x 向右，y 向下）
out vec2 vUv;       // 卡内贴图坐标（可略微越界到余量列）
out float vCardS;   // 卡片中心的弧向位置
out float vScale;   // 该列透视缩放 P/(P-z)
out float vZ;
out vec2 vScreen;   // 该列角点的屏幕坐标（y 向上，原点在画面中心）
out vec4 vBox;      // 卡片的屏幕包围盒 left/right/bottom/top

/** 弧向位置 → 屏幕 x、缩放、深度。c 为有符号曲率（bend/R）。 */
void proj(float s, float c, out float sx, out float sc, out float z) {
  float x;
  if (abs(c) < 1e-7) {
    x = s;
    z = 0.0;
  } else {
    float a = s * c;
    x = sin(a) / c;
    z = (1.0 - cos(a)) / c;
  }
  sc = uP / max(uP - z, 1.0);
  sx = x * sc;
}

void main() {
  float halfRow = uN * uStep * 0.5;
  float cardS = mod(aCard * uStep - uOffset + halfRow, uN * uStep) - halfRow;

  float u = (aCol - 1.0 + aCorner.x) / uCols;
  float sx = u * uW - uW * 0.5;
  float sy = (aCorner.y - 0.5) * uH;   // y 向下：aCorner.y=0 是卡片上沿
  float press = (abs(aCard - uPressCard) < 0.5) ? uPressAmount : 1.0;
  sx *= press;
  sy *= press;

  float c = uBend / uR;
  float myX;
  float myScale;
  float myZ;
  proj(cardS + sx, c, myX, myScale, myZ);
  vec2 screen = vec2(myX, sy * myScale);

  // 卡片整体包围盒：中心列 + 首列 + 末列（屏幕 x 在可见区间单调，取三者包络）
  float cX, cS, cZ, lX, lS, lZ, rX, rS, rZ;
  proj(cardS, c, cX, cS, cZ);
  proj(cardS - uW * 0.5 * press, c, lX, lS, lZ);
  proj(cardS + uW * 0.5 * press, c, rX, rS, rZ);
  float left = min(cX, min(lX, rX));
  float right = max(cX, max(lX, rX));
  float maxScale = max(cS, max(lS, rS));
  float halfW = uW * 0.5 * press * maxScale;
  float halfH = uH * 0.5 * press * maxScale;

  // 世界→屏幕整体缩放：让环形卡片随画布高度等比放大，铺满整屏 hero。
  // 只放大屏幕坐标；玻璃带宽度、景深半径仍是屏幕像素，不受影响。
  screen *= uScale;
  left *= uScale;
  right *= uScale;
  halfW *= uScale;
  halfH *= uScale;

  vCard = aCard;
  vLocal = vec2(sx, sy);
  vUv = vec2(u, aCorner.y);
  vCardS = cardS;
  vScale = myScale;
  vZ = myZ;
  vScreen = screen;
  // left / right / top / bottom（y 向下：top=-halfH 在上，bottom=+halfH 在下）
  // 片元里 du = vScreen.y - vBox.z（到上边的距离）、dd = vBox.w - vScreen.y（到下边的距离），
  // 与 dl/dr 同向：卡片内部为正。
  vBox = vec4(left, right, -halfH, halfH);

  // —— 剔除：任一部分距眼睛不足 140 单位，或完全出画 ——
  float zMax = max(cZ, max(lZ, rZ));
  bool tooClose = (uP - zMax) < 140.0;
  bool offFrame = right < -uResolution.x * 0.5 || left > uResolution.x * 0.5
               || halfH < -uResolution.y * 0.5 || -halfH > uResolution.y * 0.5;
  if (tooClose || offFrame) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);   // 整卡移出裁剪面，不产生任何片元
    return;
  }

  // screen 以画面中心为原点、y 向下 → 裁剪空间
  vec2 clip = vec2(2.0 * screen.x / uResolution.x, -2.0 * screen.y / uResolution.y);
  gl_Position = vec4(clip.x, clip.y, 0.0, 1.0);
}
`;

/** 卡片趟片元着色器：流体渐变 / 图片、superellipse 圆角、景深覆盖度、远侧渐隐。 */
export const CARDS_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision mediump sampler2DArray;

in float vCard;
in vec2 vLocal;
in vec2 vUv;
in float vCardS;
in float vScale;
in float vZ;
in vec2 vScreen;
in vec4 vBox;

uniform float uW;
uniform float uH;
uniform float uR;
uniform float uStep;
uniform float uFlip;      // 翻牌进度 0..1
uniform float uPhi;       // 流场角度（逐帧累加，改 Flow 不跳变）
uniform float uCorner;    // superellipse 半径
uniform float uBlur;      // Outside 景深半径（屏幕像素）
uniform float uFade;      // Outside 远侧渐隐强度 0..1
uniform float uPicCount;
uniform float uTexW;
uniform sampler2DArray uPics;
uniform vec3 uPal[24];
uniform vec2 uResolution;
uniform float uDebug;    // 调试：>0.5 时按卡片序号输出灰度，用来定位窜色/窜卡

out vec4 fragColor;
${COMMON}

void main() {
  // GPU 的透视校正插值会按 (v/w) 插值再除回去，引入约 1e-7 的误差：
  // 卡 21 可能变成 20.9999998，于是 int(mod(vCard, 6.0)) 把 2.9999998 截断成 2，
  // 整张卡取错调色板 —— 表现为卡面冒出几条邻卡配色的细竖线。
  // 凡是按卡序号查表的地方，都必须先把 vCard 取整。
  float cardId = floor(vCard + 0.5);

  // —— 翻牌：从前排向外依次转 180°，lag 由弧向距离决定 ——
  float lag = min(abs(vCardS) / (6.0 * uStep), 1.0);
  float turn = PI * sstep(0.0, 1.0, uFlip * 1.55 - lag * 0.55);
  bool showBack = turn >= PI * 0.5;

  // —— 景深模糊半径：横向 + 纵深取较大者 ——
  float back01 = clamp(-vZ / (2.0 * uR), 0.0, 1.0);
  float bLat = uBlur * pow(sstep(110.0, uResolution.x * 0.5, abs(vScreen.x)), 1.4);
  float bDep = uBlur * pow(sstep(0.25, 0.8, back01), 1.2);
  float b = max(bLat, bDep);

  // —— 覆盖度：把模糊当成屏幕空间盒式模糊，按卡片左右/上下被覆盖的比例算 alpha ——
  float dl = vScreen.x - vBox.x;
  float dr = vBox.y - vScreen.x;
  float du = vScreen.y - vBox.z;
  float dd = vBox.w - vScreen.y;
  float alpha = 1.0;
  if (b > 0.5) {
    float across = clamp((min(dl, b) + min(dr, b)) / (2.0 * b), 0.0, 1.0);
    float down = clamp((min(du, b) + min(dd, b)) / (2.0 * b), 0.0, 1.0);
    alpha = sstep(0.0, 1.0, across) * sstep(0.0, 1.0, down);
  }
  // 卡片外轮廓的抗锯齿
  alpha *= sstep(0.0, 1.5, min(dl, min(dr, min(du, dd))));

  // —— superellipse 圆角（指数 4），模糊时用同一 b 柔化边 ——
  vec2 p = abs(vLocal) - vec2(uW, uH) * 0.5 + uCorner;
  vec2 m = max(p, vec2(0.0));
  float dist = pow(m.x * m.x * m.x * m.x + m.y * m.y * m.y * m.y, 0.25)
             + min(max(p.x, p.y), 0.0) - uCorner;
  float aa = max(1.0, b * 0.5);
  alpha *= 1.0 - sstep(-aa, aa, dist);
  if (alpha <= 0.002) discard;

  float blurCardPx = b / max(vScale, 0.05);
  float cellPx = uW / 0.9;
  vec3 lin;

  if (!showBack) {
    // —— 正面：流体渐变 ——
    float seed = cardId * 3.7 + 0.43;
    vec2 uv = vLocal / uW * 0.9 + vec2(seed);
    float rho = 0.35;
    vec2 o1 = rho * vec2(cos(uPhi), sin(uPhi));
    vec2 o2 = rho * vec2(cos(uPhi + 2.1), sin(uPhi + 2.1));
    vec2 w1 = vec2(fbm3(uv + o1, cellPx, blurCardPx),
                   fbm3(uv + vec2(5.2, 1.3) - o1, cellPx, blurCardPx));
    vec2 w2 = vec2(fbm3(uv + 1.5 * w1 + vec2(1.7, 9.2) + o2, cellPx, blurCardPx),
                   fbm3(uv + 1.5 * w1 + vec2(8.3, 2.8) - o2, cellPx, blurCardPx));
    float f = fbm3(uv * 0.9 + 1.7 * w2, cellPx, blurCardPx);

    int pi = int(mod(cardId, 6.0));
    vec3 c0 = srgb(uPal[pi * 4 + 0]);
    vec3 c1 = srgb(uPal[pi * 4 + 1]);
    vec3 c2 = srgb(uPal[pi * 4 + 2]);
    vec3 c3 = srgb(uPal[pi * 4 + 3]);
    vec3 col = mix(c0, c1, sstep(0.3, 0.7, f));
    col = mix(col, c2, sstep(0.42, 0.72, w2.x) * 0.9);
    col = mix(col, c3, sstep(0.5, 0.8, w1.y) * 0.7);
    // 顶部一道柔光
    col = mix(col, vec3(1.0), sstep(0.1, -0.6, vLocal.y / uH) * 0.12);
    // 胶片颗粒 ±1.75%，模糊下淡出
    float grain = hash21(vLocal * 1.37 + vec2(cardId * 17.0, 3.0)) - 0.5;
    col *= 1.0 + grain * 0.035 * (1.0 - sstep(0.0, 6.0, b));
    lin = col;
  } else if (uPicCount > 0.5) {
    // —— 背面：图片（左右镜像，翻过来才正）；按模糊程度降 mip ——
    float idx = mod(cardId, uPicCount);
    float mip = log2(max(1.0, b * (uTexW / max(uW * vScale, 1.0))));
    vec3 col = textureLod(uPics, vec3(1.0 - vUv.x, vUv.y, idx), mip).rgb;
    lin = srgb(col);
  } else {
    int pi = int(mod(cardId, 6.0));
    lin = srgb(uPal[pi * 4 + 1]) * 0.92;
  }

  // 远侧朝页面（白）渐隐
  lin = mix(lin, vec3(1.0), uFade * sstep(0.3, 1.0, back01));

  // 调试输出：R=卡号/32，G=是否已翻到背面，B=lag
  if (uDebug > 0.5) {
    lin = vec3(cardId / 32.0, showBack ? 1.0 : 0.0, lag);
  }

  fragColor = vec4(lin * alpha, alpha);
}
`;

/** 合成趟顶点着色器：全屏四边形。 */
export const COMPOSITE_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/** 合成趟片元着色器：Inside 的玻璃带（折射 + 七采样色散 + 高光）。 */
export const COMPOSITE_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision mediump sampler2D;

uniform sampler2D uCards;
uniform vec2 uResolution;
uniform float uRim;         // 玻璃带宽度（已按 bend 渐隐）
uniform float uDispersion;  // 色散百分比

out vec4 fragColor;
${COMMON}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  // FBO 纹理的 v=0 在底部，而 p.y 是「向下、0 在顶部」，取样必须翻 v
  vec2 uv = vec2(p.x / uResolution.x, 1.0 - p.y / uResolution.y);
  vec4 base = texture(uCards, uv);
  vec3 lin;
  float a;

  float d = min(p.x, uResolution.x - p.x);
  if (uRim > 0.5 && d < uRim) {
    float k = pow(1.0 - d / uRim, 2.4);
    // 沿「指向眼睛点（画面中心、卡片中线高度）」的方向取样更靠内的内容
    vec2 n = normalize(uResolution * 0.5 - p + vec2(1e-4, 1e-4));
    vec2 off = 0.4 * uRim * k * n;
    float spread = (uDispersion / 100.0) * k;
    vec3 acc = vec3(0.0);
    vec3 wsum = vec3(0.0);
    float asum = 0.0;
    for (int i = 0; i < 7; i++) {
      float t = float(i) / 6.0;
      vec2 o = off * (1.0 + spread * (1.0 - 2.0 * t));
      vec4 s = texture(uCards, uv + vec2(o.x / uResolution.x, -o.y / uResolution.y));
      vec3 unpre = s.a > 0.002 ? s.rgb / s.a : vec3(0.0);
      vec3 w = clamp(vec3(1.5 - 3.0 * t, 1.0 - 1.5 * abs(2.0 * t - 1.0), 3.0 * t - 1.5), 0.0, 1.0);
      acc += unpre * w;
      wsum += w;
      asum += s.a;
    }
    lin = acc / max(wsum, vec3(1e-4));
    a = max(asum / 7.0, base.a);
    lin = mix(lin, vec3(1.0), pow(k, 3.0) * 0.12);
  } else {
    lin = base.a > 0.002 ? base.rgb / base.a : vec3(0.0);
    a = base.a;
  }

  fragColor = vec4(linearToSrgb(lin) * a, a);
}
`;
