/**
 * 级联菜单安全区（safe zone）数学：纯函数，无 DOM、无副作用。
 * 由 scripts/test-cascade-geometry.mjs 单元测试覆盖。
 *
 * 安全区 = 以「指针上一个位置」为顶点、以「子菜单近边两角」为底边的三角形，
 * 且指针同时落在父级朝子菜单一侧的最后 min(90px, max(56px, 43% 父宽)) 范围内。
 * 指针在安全区内说明它正在斜向前往子菜单：途中穿过的行不高亮、不打开自己的子菜单。
 */

// 显式带 .ts 扩展名：Node 的类型剥离（type stripping）不做无扩展名解析，
// 这样同一份文件既能被 Next 打包，也能被 scripts/ 下的单测直接 import。
import { CASCADE_TIMING } from './cascade-timing.ts';

export interface Point {
  x: number;
  y: number;
}

export interface SafeTriangle {
  /** 顶点：指针上一个位置（较旧的那次 pointermove） */
  apex: Point;
  /** 底边第一角：子菜单近边的顶端 */
  nearTop: Point;
  /** 底边第二角：子菜单近边的底端 */
  nearBottom: Point;
}

export interface Band {
  min: number;
  max: number;
}

export interface SafeZone {
  triangle: SafeTriangle;
  /** 父级内朝向子菜单的带状范围 */
  band: Band;
  /** 子菜单矩形，用于判断指针是否已进入子菜单 */
  submenu: Rect;
  /** 该安全区所属的子菜单层级 */
  level: number;
  /** 子菜单相对父级落在哪一侧（决定用哪条近边） */
  side: Side;
}

/** 矩形（与 DOMRect 同构，测试里可以用普通对象） */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type Side = 'right' | 'left';

/** 三条边叉积的符号：>0 顺时针，<0 逆时针，0 共线 */
function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (b.x - o.x) * (a.y - o.y);
}

/**
 * 点是否在三角形内（含边界）：三条边叉积同号即在内。
 * 这是唯一需要的几何判定——不求交、不求重心坐标。
 */
export function pointInTriangle(p: Point, a: Point, b: Point, c: Point): boolean {
  const d1 = cross(a, b, p);
  const d2 = cross(b, c, p);
  const d3 = cross(c, a, p);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/** 安全区在父级内的范围：min(90px, max(56px, 43% 父宽)) */
export function safeZoneExtent(parentWidth: number): number {
  return Math.min(
    CASCADE_TIMING.SAFE_ZONE_MAX,
    Math.max(CASCADE_TIMING.SAFE_ZONE_MIN, parentWidth * CASCADE_TIMING.SAFE_ZONE_RATIO),
  );
}

/** 由指针上一位置与子菜单近边两角构造安全三角形 */
export function buildSafeTriangle(apex: Point, nearTop: Point, nearBottom: Point): SafeTriangle {
  return { apex, nearTop, nearBottom };
}

/** 父级朝子菜单一侧的带状范围（右侧子菜单取父级右端，左侧子菜单取父级左端） */
export function safeZoneBand(parent: Rect, side: Side): Band {
  const extent = safeZoneExtent(parent.right - parent.left);
  return side === 'right'
    ? { min: parent.right - extent, max: parent.right }
    : { min: parent.left, max: parent.left + extent };
}

/** x 是否落在带状范围内 */
export function isInBand(x: number, band: Band): boolean {
  return x >= band.min && x <= band.max;
}

/** 子菜单近边：右侧子菜单取左边缘，左侧（翻转）子菜单取右边缘 */
export function nearEdge(submenu: Rect, side: Side): { top: Point; bottom: Point } {
  const x = side === 'right' ? submenu.left : submenu.right;
  return { top: { x, y: submenu.top }, bottom: { x, y: submenu.bottom } };
}

/** 指针是否位于安全区内：三角形内且在父级带状范围内 */
export function isInSafeZone(pointer: Point, zone: SafeZone): boolean {
  return (
    pointInTriangle(pointer, zone.triangle.apex, zone.triangle.nearTop, zone.triangle.nearBottom) &&
    isInBand(pointer.x, zone.band)
  );
}

/** 指针是否在矩形内（含边界） */
export function isInsideRect(p: Point, r: Rect): boolean {
  return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
}

/** 按中心点判断子菜单落在了父级的哪一侧（右侧为正常，左侧为翻转） */
export function submenuSide(submenu: Rect, parent: Rect): Side {
  const submenuCenter = (submenu.left + submenu.right) / 2;
  const parentCenter = (parent.left + parent.right) / 2;
  return submenuCenter < parentCenter ? 'left' : 'right';
}

/**
 * 从最近若干次 pointermove 位置中取顶点：用较旧的那一个，
 * 这样三角形永远不会塌缩到当前点（退化成零面积）。
 */
export function apexFromHistory(history: Point[]): Point | undefined {
  if (history.length === 0) return undefined;
  if (history.length === 1) return history[0];
  return history[history.length - CASCADE_TIMING.POINTER_HISTORY];
}

/** 跟踪 pointermove 位置：只保留最近 POINTER_HISTORY 个 */
export function pushPointer(history: Point[], p: Point): Point[] {
  const next = [...history, p];
  return next.length > CASCADE_TIMING.POINTER_HISTORY
    ? next.slice(next.length - CASCADE_TIMING.POINTER_HISTORY)
    : next;
}
