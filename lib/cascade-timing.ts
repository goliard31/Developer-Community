/**
 * 级联菜单（CascadeMenu）所有计时值的唯一来源。
 * 组件、安全区数学与单元测试都从这里取值，避免同一语义散落多处。
 */

export const CASCADE_TIMING = {
  /** 悬停一行后生效的打开延迟：文件夹行打开子菜单，普通行关掉更深的子菜单 */
  OPEN_DELAY: 220,
  /** 拖拽项目悬停到文件夹行上的打开延迟（比普通悬停更宽容，避免误开） */
  DRAG_OPEN_DELAY: 420,
  /** 安全窗口内复检指针是否离开安全区的间隔 */
  SAFE_RECHECK: 80,
  /** 安全窗口上限：悬停开始后这么久，即使指针仍停在安全区内也切换子菜单 */
  SAFE_WINDOW: 1200,
  /** 指针离开 anchor、所有打开层级与安全区之后，整体关闭的延迟 */
  CLOSE_DELAY: 360,
  /** 安全区在父级内朝向子菜单一侧的范围：min(90, max(56, 43% 父宽)) */
  SAFE_ZONE_MIN: 56,
  SAFE_ZONE_MAX: 90,
  SAFE_ZONE_RATIO: 0.43,
  /** 跟踪的 pointermove 位置数量，较旧者作为安全三角形顶点 */
  POINTER_HISTORY: 2,
  /** 子菜单与父级的重叠像素 */
  OVERLAP: 8,
  /** 动效时长（毫秒），与 components/cascade-menu.css 保持一致 */
  ANIM_OPACITY: 170,
  ANIM_TRANSFORM: 360,
  ANIM_ICON: 460,
  ANIM_THEME: 500,
} as const;

export type CascadeTiming = typeof CASCADE_TIMING;
