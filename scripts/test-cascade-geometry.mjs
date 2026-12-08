/**
 * lib/cascade-geometry.ts 的单元测试（无测试框架，node 直接跑）。
 * 运行：node scripts/test-cascade-geometry.mjs
 */
import assert from 'node:assert/strict';
import {
  apexFromHistory,
  buildSafeTriangle,
  isInBand,
  isInSafeZone,
  isInsideRect,
  nearEdge,
  pointInTriangle,
  pushPointer,
  safeZoneBand,
  safeZoneExtent,
  submenuSide,
} from '../lib/cascade-geometry.ts';

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (err) {
    failures.push(`${name}: ${err.message}`);
  }
}

const T = (x, y) => ({ x, y });
const R = (left, top, right, bottom) => ({ left, top, right, bottom });

/* ---------------- pointInTriangle：三条边叉积同号 ---------------- */

test('三角形内部点为真', () => {
  const a = T(0, 0), b = T(10, 0), c = T(0, 10);
  assert.equal(pointInTriangle(T(1, 1), a, b, c), true);
  assert.equal(pointInTriangle(T(4, 4), a, b, c), true);
});

test('三角形外部点为假', () => {
  const a = T(0, 0), b = T(10, 0), c = T(0, 10);
  assert.equal(pointInTriangle(T(9, 9), a, b, c), false);
  assert.equal(pointInTriangle(T(-1, 5), a, b, c), false);
  assert.equal(pointInTriangle(T(5, -1), a, b, c), false);
});

test('顶点与边上的点算在内（含边界）', () => {
  const a = T(0, 0), b = T(10, 0), c = T(0, 10);
  assert.equal(pointInTriangle(T(0, 0), a, b, c), true);
  assert.equal(pointInTriangle(T(5, 0), a, b, c), true);
  assert.equal(pointInTriangle(T(0, 5), a, b, c), true);
});

test('顶点顺序不影响判定（顺时针/逆时针等价）', () => {
  const a = T(0, 0), b = T(10, 0), c = T(0, 10);
  assert.equal(pointInTriangle(T(2, 2), a, b, c), pointInTriangle(T(2, 2), a, c, b));
  assert.equal(pointInTriangle(T(9, 9), a, b, c), pointInTriangle(T(9, 9), a, c, b));
});

test('退化三角形（三点共线）只包含线上的点', () => {
  const a = T(0, 0), b = T(10, 0), c = T(20, 0);
  assert.equal(pointInTriangle(T(5, 0), a, b, c), true);
  assert.equal(pointInTriangle(T(5, 1), a, b, c), false);
});

test('真实的斜向安全三角形：底边在右侧', () => {
  // 父级 R(100,0,400,300) 宽 300 → extent 90，band = [310, 400]
  // 子菜单与父级重叠 8px → 左边缘 x=392，范围 y 100..300
  const apex = T(360, 200); // 指针上一位置：父级内靠右的一行上
  const near = { top: T(392, 100), bottom: T(392, 300) };
  const zone = {
    triangle: buildSafeTriangle(apex, near.top, near.bottom),
    band: safeZoneBand(R(100, 0, 400, 300), 'right'),
    submenu: R(392, 100, 600, 300),
    side: 'right',
    level: 1,
  };
  // 斜向前往子菜单途中的点：在三角形内且在带状区内
  assert.equal(isInSafeZone(T(380, 210), zone), true);
  assert.equal(isInSafeZone(T(375, 195), zone), true);
  // 已经越过子菜单左边缘：不在三角形内
  assert.equal(isInSafeZone(T(450, 200), zone), false);
  // 反向离开：不在三角形内
  assert.equal(isInSafeZone(T(150, 200), zone), false);
});

/* ---------------- safeZoneExtent ---------------- */

test('安全区范围 = min(90, max(56, 43% 父宽))', () => {
  assert.equal(safeZoneExtent(100), 56); // 43% = 43 → 下限 56
  assert.equal(safeZoneExtent(130), 56); // 43% = 55.9 → 下限 56
  assert.equal(safeZoneExtent(200), 86); // 43% = 86
  assert.equal(safeZoneExtent(210), 90); // 43% = 90.3 → 上限 90
  assert.equal(safeZoneExtent(1000), 90);
});

/* ---------------- safeZoneBand ---------------- */

test('右侧子菜单：带状区取父级右端', () => {
  const band = safeZoneBand(R(100, 0, 300, 400), 'right');
  assert.equal(band.max, 300);
  assert.equal(band.min, 300 - 86); // 宽 200 → 86
});

test('左侧（翻转）子菜单：带状区取父级左端', () => {
  const band = safeZoneBand(R(100, 0, 300, 400), 'left');
  assert.equal(band.min, 100);
  assert.equal(band.max, 100 + 86);
});

test('isInBand 含边界', () => {
  const band = { min: 214, max: 300 };
  assert.equal(isInBand(214, band), true);
  assert.equal(isInBand(300, band), true);
  assert.equal(isInBand(213, band), false);
  assert.equal(isInBand(301, band), false);
});

/* ---------------- nearEdge ---------------- */

test('右侧子菜单取左边缘，左侧子菜单取右边缘', () => {
  const sub = R(400, 100, 600, 300);
  assert.deepEqual(nearEdge(sub, 'right'), { top: T(400, 100), bottom: T(400, 300) });
  assert.deepEqual(nearEdge(sub, 'left'), { top: T(600, 100), bottom: T(600, 300) });
});

/* ---------------- submenuSide ---------------- */

test('按中心点判断子菜单落在哪一侧', () => {
  assert.equal(submenuSide(R(410, 0, 610, 300), R(100, 0, 400, 300)), 'right');
  assert.equal(submenuSide(R(100, 0, 300, 300), R(400, 0, 700, 300)), 'left');
});

/* ---------------- isInSafeZone ---------------- */

test('指针在三角形内但不在带状区内 → 不在安全区', () => {
  // 父级 R(100,0,400,300) 宽 300 → extent 90，band = [310, 400]
  // 顶点远离右边缘（x=200），三角形覆盖 x∈[200,392]，其中 x<310 的部分已出带状区
  const zone = {
    triangle: buildSafeTriangle(T(200, 200), T(392, 100), T(392, 300)),
    band: safeZoneBand(R(100, 0, 400, 300), 'right'),
    submenu: R(392, 100, 600, 300),
    side: 'right',
    level: 1,
  };
  // x=250 在三角形内，但不在 [310,400] 带状区内 → 不算正在前往
  assert.equal(pointInTriangle(T(250, 200), zone.triangle.apex, zone.triangle.nearTop, zone.triangle.nearBottom), true);
  assert.equal(isInSafeZone(T(250, 200), zone), false);
  // x=350 在三角形内且在带状区内
  assert.equal(isInSafeZone(T(350, 200), zone), true);
});

test('指针进入子菜单后不在安全区（三角形在子菜单左侧）', () => {
  const zone = {
    triangle: buildSafeTriangle(T(360, 200), T(392, 100), T(392, 300)),
    band: safeZoneBand(R(100, 0, 400, 300), 'right'),
    submenu: R(392, 100, 600, 300),
    side: 'right',
    level: 1,
  };
  assert.equal(isInSafeZone(T(500, 200), zone), false);
  assert.equal(isInsideRect(T(500, 200), zone.submenu), true);
});

/* ---------------- isInsideRect ---------------- */

test('isInsideRect 含边界', () => {
  const r = R(10, 20, 110, 220);
  assert.equal(isInsideRect(T(10, 20), r), true);
  assert.equal(isInsideRect(T(110, 220), r), true);
  assert.equal(isInsideRect(T(60, 120), r), true);
  assert.equal(isInsideRect(T(9, 120), r), false);
  assert.equal(isInsideRect(T(60, 221), r), false);
});

/* ---------------- apexFromHistory / pushPointer ---------------- */

test('顶点取较旧的那次 pointermove，不会塌缩到当前点', () => {
  const history = [T(300, 200), T(320, 205)];
  assert.deepEqual(apexFromHistory(history), T(300, 200));
  // 只有一个位置时用它自己
  assert.deepEqual(apexFromHistory([T(300, 200)]), T(300, 200));
  assert.deepEqual(apexFromHistory([]), undefined);
});

test('三角形顶点滞后一次移动：底边固定在子菜单近边时三角形面积不为零', () => {
  const apex = apexFromHistory([T(360, 200), T(360, 200)]); // 指针停住不动
  const zone = {
    triangle: buildSafeTriangle(apex, T(392, 100), T(392, 300)),
    band: safeZoneBand(R(100, 0, 400, 300), 'right'),
    submenu: R(392, 100, 600, 300),
    side: 'right',
    level: 1,
  };
  // 指针停在与顶点同一行：仍在三角形内（底边不为零，三角形没有塌缩）
  assert.equal(isInSafeZone(T(360, 200), zone), true);
});

test('pushPointer 只保留最近两个位置', () => {
  let h = [];
  h = pushPointer(h, T(1, 1));
  h = pushPointer(h, T(2, 2));
  h = pushPointer(h, T(3, 3));
  assert.deepEqual(h, [T(2, 2), T(3, 3)]);
});

/* ---------------- 汇总 ---------------- */

if (failures.length > 0) {
  console.error(`GEOMETRY_FAIL (${failures.length}/${passed + failures.length})`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`ALL_GEOMETRY_OK (${passed} 项断言全部通过)`);
