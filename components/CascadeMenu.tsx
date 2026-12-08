'use client';

/**
 * 级联菜单 CascadeMenu
 * ---------------------------------------------------------------
 * 一个保持子菜单稳定的嵌套菜单：安全区 + 三个延迟。
 *   · 220ms 打开延迟：悬停一行后「有意」才生效，路过不误开
 *   · 安全区（指针上一位置 → 子菜单近边两角的三角形，加上父级朝子菜单
 *     一侧最后 min(90px, max(56px, 43% 父宽))）：斜向前往子菜单时，
 *     途中穿过的行既不高亮、也不打开自己的子菜单
 *   · 安全窗口（80ms 复检 / 1200ms 上限）：指针停在安全区内不切换，
 *     停久了仍然给新子菜单
 *   · 360ms 关闭延迟：短暂滑出菜单不消失，及时回来则取消
 *   · 420ms 拖拽延迟：拖着项目悬停文件夹行更宽容
 *   · 指针进入已打开的子菜单即结束所有保护
 *
 * 每级都是 popover="manual"，进顶层：不被父级滚动裁切、不压在 sticky
 * header 下、不需要 z-index。位置用 CSS anchor 定位锚到打开的那一行；
 * 不支持 anchor-name 时用 JS 依 getBoundingClientRect() 兜底放置。
 *
 * 计时值全部来自 lib/cascade-timing.ts，安全区数学全部来自
 * lib/cascade-geometry.ts（纯函数，scripts/test-cascade-geometry.mjs 有单测）。
 */

import * as React from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Icon, type IconName } from './Icon';
import './cascade-menu.css';
import { CASCADE_TIMING as T } from '@/lib/cascade-timing';
import {
  apexFromHistory,
  buildSafeTriangle,
  isInsideRect,
  isInSafeZone,
  nearEdge,
  pushPointer,
  safeZoneBand,
  submenuSide,
  type Point,
  type Rect,
  type SafeZone,
  type Side,
} from '@/lib/cascade-geometry';

export interface CascadeItem {
  label: string;
  /** Icon 名称；文件夹行固定用 folder / folderOpen */
  icon?: IconName;
  /** 普通行的导航目标 */
  href?: string;
  /** 有 children 即文件夹行 */
  children?: CascadeItem[];
  /** 稳定键，缺省用 label */
  value?: string;
}

export interface CascadeMenuProps {
  /** 项目树 */
  items: CascadeItem[];
  /** 触发按钮内容（点击打开） */
  anchor: React.ReactNode;
  /** 触发按钮的 aria-label */
  anchorLabel?: string;
  anchorClassName?: string;
  className?: string;
  /** 普通行被点击（鼠标或键盘 Enter） */
  onSelect?: (item: CascadeItem, path: string[]) => void;
  /** 文件夹行被鼠标点击：选中该目录 */
  onSelectFolder?: (item: CascadeItem, path: string[]) => void;
  onOpenChange?: (open: boolean) => void;
  /** 打开安全区调试浮层（默认关）；也可在控制台执行 `window.__CASCADE_DEBUG__ = true` 后打开菜单 */
  debug?: boolean;
}

type RowState = 'idle' | 'hovered' | 'active' | 'skipped';

interface RowEntry {
  item: CascadeItem;
  path: string[];
  /** 所在层级（0 = 根级里的行） */
  level: number;
}

interface LevelData {
  items: CascadeItem[];
  title: string;
  prefix: string[];
}

/** useId() 带冒号等字符，CSS 标识符不接受，剥掉 */
function safeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '');
}

const keyOf = (path: string[]) => path.join('\u0000');

/** 把树摊平，便于键盘上下移动时取行 */
function flatten(items: CascadeItem[], level: number, prefix: string[], out: RowEntry[]): RowEntry[] {
  items.forEach((item) => {
    const path = [...prefix, item.value ?? item.label];
    out.push({ item, path, level });
    if (item.children?.length) flatten(item.children, level + 1, path, out);
  });
  return out;
}

function rectOf(el: HTMLElement): Rect | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

export function CascadeMenu({
  items,
  anchor,
  anchorLabel,
  anchorClassName,
  className,
  onSelect,
  onSelectFolder,
  onOpenChange,
  debug = false,
}: CascadeMenuProps) {
  const uid = safeId(React.useId());
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const anchorRef = React.useRef<HTMLButtonElement>(null);
  const levelRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const rowEls = React.useRef(new Map<string, HTMLElement>());
  /** 调试开关：prop 或全局 window.__CASCADE_DEBUG__（便于线上按需打开，不重新构建） */
  const [globalDebug, setGlobalDebug] = React.useState(false);
  React.useEffect(() => {
    if (debug) return;
    const read = () => setGlobalDebug((globalThis as { __CASCADE_DEBUG__?: boolean }).__CASCADE_DEBUG__ === true);
    read();
    window.addEventListener('cascade-debug', read);
    return () => window.removeEventListener('cascade-debug', read);
  }, [debug]);
  const debugOn = debug || globalDebug;

  // chain[d] = 第 d 层打开的文件夹路径，其子项显示在第 d+1 层
  const [chain, setChain] = React.useState<string[][]>([]);
  const [open, setOpen] = React.useState(false);
  /** 行状态：hovered 高亮 / active 键盘焦点 / skipped 安全区内被穿过 */
  const [rowState, setRowState] = React.useState<Record<string, RowState>>({});
  /** 当前生效的安全区（只对最深打开的子菜单） */
  const [zone, setZoneState] = React.useState<SafeZone | null>(null);
  const [debugTimer, setDebugTimer] = React.useState('');

  const rows = React.useMemo(() => flatten(items, 0, [], []), [items]);

  /** levels[d] = 第 d 层展示的内容；levels[0] 是根级 */
  const levels = React.useMemo<LevelData[]>(() => {
    const out: LevelData[] = [{ items, title: '', prefix: [] }];
    for (let d = 0; d < chain.length; d += 1) {
      const parent = out[d];
      const found = parent.items.find(
        (it) => (it.value ?? it.label) === chain[d][chain[d].length - 1],
      );
      if (!found?.children?.length) break;
      out.push({ items: found.children, title: found.label, prefix: chain[d] });
    }
    return out;
  }, [chain, items]);

  const deepest = levels.length - 1;

  /* ---------------- 定时器与指针历史 ---------------- */

  const timers = React.useRef<Record<string, number | undefined>>({});
  const pointerHistory = React.useRef<Point[]>([]);
  const dragScheduled = React.useRef<string | null>(null);
  /** 打开后要把焦点移进的那一行（行 key），键盘打开 / 键盘展开文件夹时设置 */
  const focusKeyRef = React.useRef<string | null>(null);
  const dragging = React.useRef(false);

  const clearTimer = React.useCallback((key: string) => {
    const id = timers.current[key];
    if (id !== undefined) window.clearTimeout(id);
    timers.current[key] = undefined;
  }, []);

  const clearInteractionTimers = React.useCallback(() => {
    clearTimer('open');
    clearTimer('recheck');
    clearTimer('window');
  }, [clearTimer]);

  const clearAllTimers = React.useCallback(() => {
    clearInteractionTimers();
    clearTimer('close');
  }, [clearInteractionTimers, clearTimer]);

  /**
   * 安全区以 ref 为唯一真相源：setZone 同步写 ref 再触发渲染。
   * 否则 pointermove 里重建三角形后，紧接着的 pointerover 仍会读到旧 zone
   * （React 重渲染尚未发生），斜穿保护就会失效。
   */
  const zoneRef = React.useRef<SafeZone | null>(null);
  const setZone = React.useCallback((next: SafeZone | null) => {
    zoneRef.current = next;
    setZoneState(next);
  }, []);

  /* ---------------- 打开 / 关闭 ---------------- */

  const openRoot = React.useCallback(() => {
    setOpen(true);
    setChain([]);
    setRowState({});
    setZone(null);
    pointerHistory.current = [];
    setDebugTimer('opened root');
  }, []);

  /**
   * 打开一个层级后同步它的位置：
   *  · 支持 anchor-name：读 rect 判断落在父级哪一侧（安全区要用该边缘）
   *  · 不支持：用 JS 依行/按钮的 rect 直接放置
   */
  const syncLevel = React.useCallback((level: number) => {
    const el = levelRefs.current[level];
    if (!el) return;
    const sub = rectOf(el);
    if (!sub) return;
    if (typeof CSS !== 'undefined' && !CSS.supports('anchor-name: --a')) {
      // 兜底放置
      const source =
        level === 0
          ? anchorRef.current
          : rowEls.current.get(keyOf(chain[level - 1] ?? []));
      if (!source) return;
      const r = source.getBoundingClientRect();
      if (level === 0) {
        el.style.position = 'fixed';
        el.style.top = `${r.bottom}px`;
        el.style.left = `${r.left}px`;
      } else {
        el.style.position = 'fixed';
        el.style.top = `${r.top - 6 - 17}px`;
        el.style.left = `${r.right - T.OVERLAP}px`;
      }
      return;
    }
    const parentEl = levelRefs.current[level - 1];
    if (!parentEl) return;
    const parent = rectOf(parentEl);
    if (!parent) return;
    const side = submenuSide(sub, parent);
    el.dataset.side = side;
    const apex =
      apexFromHistory(pointerHistory.current) ??
      ({ x: parent.left + (parent.right - parent.left) / 2, y: parent.top + 16 } as Point);
    const edge = nearEdge(sub, side);
    setZone({
      triangle: buildSafeTriangle(apex, edge.top, edge.bottom),
      band: safeZoneBand(parent, side),
      submenu: sub,
      level,
      side,
    });
  }, [chain]);

  const closeAll = React.useCallback(
    (restoreFocus = false) => {
      clearAllTimers();
      setOpen(false);
      setChain([]);
      setRowState({});
      setZone(null);
      setDebugTimer('');
      pointerHistory.current = [];
      dragScheduled.current = null;
      if (restoreFocus) anchorRef.current?.focus();
    },
    [clearAllTimers],
  );

  React.useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  /** open / chain 变化时同步每一级 popover 的显示与隐藏 */
  React.useEffect(() => {
    levelRefs.current.forEach((el, d) => {
      if (!el) return;
      const shouldOpen = open && d <= chain.length;
      const isOpen = el.matches(':popover-open');
      if (!shouldOpen) {
        if (isOpen) {
          // 冻结当前位置再隐藏，避免 anchor 失效导致退场时跳位
          const r = el.getBoundingClientRect();
          el.style.position = 'fixed';
          el.style.top = `${r.top}px`;
          el.style.left = `${r.left}px`;
          try {
            el.hidePopover();
          } catch {
            /* 环境不支持 popover 时忽略 */
          }
        }
        return;
      }
      // 重新打开：清掉上次退场冻结的 inline 定位
      el.style.position = '';
      el.style.top = '';
      el.style.left = '';
      if (!isOpen) {
        try {
          el.showPopover();
        } catch {
          /* 忽略 */
        }
      }
      syncLevel(d);
      // 键盘打开 / 键盘展开文件夹后，把焦点移进目标层的那一行，
      // 方向键才能继续用（ARIA menu button 模式；Left 也才有「返回的层级」可回）。
      if (focusKeyRef.current) {
        const target = focusKeyRef.current;
        const inThisLevel = levels[d].items.some(
          (it) => keyOf([...levels[d].prefix, it.value ?? it.label]) === target,
        );
        if (inThisLevel) {
          focusKeyRef.current = null;
          requestAnimationFrame(() => {
            setRowState((prev) => {
              const next: Record<string, RowState> = {};
              for (const k of Object.keys(prev)) if (prev[k] === 'active') next[k] = 'idle';
              next[target] = 'active';
              return next;
            });
            rowEls.current.get(target)?.focus();
          });
        }
      }
    });
  }, [open, chain, syncLevel]);

  React.useEffect(() => clearAllTimers, [clearAllTimers]);

  /* ---------------- 行的悬停逻辑 ---------------- */

  const setRowHovered = (entry: RowEntry, state: RowState) => {
    setRowState((prev) => (prev[keyOf(entry.path)] === state ? prev : { ...prev, [keyOf(entry.path)]: state }));
  };

  /** 悬停生效：文件夹行开子菜单，普通行关掉更深的子菜单 */
  const applyRow = React.useCallback((entry: RowEntry, viaDrag: boolean) => {
    setRowHovered(entry, 'hovered');
    setChain((prev) => {
      const next = prev.slice(0, entry.level);
      if (entry.item.children?.length) next.push(entry.path);
      return next.length === prev.length && next.every((p, i) => keyOf(p) === keyOf(prev[i]))
        ? prev
        : next;
    });
    setDebugTimer(viaDrag ? `drag → open 「${entry.item.label}」` : `open 「${entry.item.label}」`);
  }, []);

  /** 悬停一行：OPEN_DELAY（拖拽 DRAG_OPEN_DELAY）后生效，之前离开则取消 */
  const scheduleRow = React.useCallback(
    (entry: RowEntry, viaDrag: boolean) => {
      clearTimer('open');
      clearTimer('recheck');
      clearTimer('window');
      const delay = viaDrag ? T.DRAG_OPEN_DELAY : T.OPEN_DELAY;
      setDebugTimer(`hover 「${entry.item.label}」 → ${delay}ms`);
      timers.current.open = window.setTimeout(() => {
        timers.current.open = undefined;
        applyRow(entry, viaDrag);
      }, delay);
    },
    [applyRow, clearTimer],
  );

  /**
   * 安全窗口：安全区内悬停的行不立即切换。
   * 每 SAFE_RECHECK 复检：指针进入已打开级 → 丢弃；离开安全区 → 生效；
   * 距悬停开始超过 SAFE_WINDOW → 生效（停住不动也能拿到新子菜单）。
   */
  const startSafeWindow = React.useCallback(
    (entry: RowEntry, viaDrag: boolean, startedAt: number) => {
      clearTimer('recheck');
      clearTimer('window');
      setRowHovered(entry, 'skipped');
      const tick = () => {
        timers.current.recheck = undefined;
        const z = zoneRef.current;
        const p = pointerHistory.current[pointerHistory.current.length - 1];
        if (z && p && isInsideRect(p, z.submenu)) {
          setDebugTimer('指针进入子菜单 → 保护结束');
          return;
        }
        if (!z || !p || !isInSafeZone(p, z)) {
          setDebugTimer(`离开安全区 → open 「${entry.item.label}」`);
          applyRow(entry, viaDrag);
          return;
        }
        const elapsed = Date.now() - startedAt;
        if (elapsed >= T.SAFE_WINDOW) {
          setDebugTimer(`安全窗口 ${T.SAFE_WINDOW}ms → open 「${entry.item.label}」`);
          applyRow(entry, viaDrag);
          return;
        }
        setDebugTimer(`安全区内 ${elapsed}ms（${T.SAFE_WINDOW}ms 后切换）`);
        timers.current.recheck = window.setTimeout(tick, T.SAFE_RECHECK);
      };
      timers.current.recheck = window.setTimeout(tick, T.SAFE_RECHECK);
    },
    [applyRow, clearTimer],
  );

  /** 指针落在一行上：先看是否在安全区内 */
  const hoverRow = React.useCallback(
    (entry: RowEntry, viaDrag: boolean, p: Point) => {
      const z = zoneRef.current;
      if (z && z.level >= entry.level && isInSafeZone(p, z)) {
        startSafeWindow(entry, viaDrag, Date.now());
      } else {
        setZone(null);
        scheduleRow(entry, viaDrag);
      }
    },
    [scheduleRow, startSafeWindow],
  );

  /** 指针离开菜单整体：CLOSE_DELAY 后关闭 */
  const scheduleClose = React.useCallback(() => {
    clearInteractionTimers();
    clearTimer('close');
    setDebugTimer(`离开菜单 → ${T.CLOSE_DELAY}ms 后关闭`);
    timers.current.close = window.setTimeout(() => {
      timers.current.close = undefined;
      closeAll();
    }, T.CLOSE_DELAY);
  }, [clearInteractionTimers, clearTimer, closeAll]);

  const cancelClose = React.useCallback(() => clearTimer('close'), [clearTimer]);

  /* ---------------- 全局事件 ---------------- */

  React.useEffect(() => {
    if (!open) return;
    const onPointerMove = (e: PointerEvent) => {
      // 只在这里记录指针历史，保证「最近两次 pointermove」语义准确
      pointerHistory.current = pushPointer(pointerHistory.current, { x: e.clientX, y: e.clientY });
      const root = rootRef.current;
      if (!root) return;
      const inside = e.target instanceof Node && root.contains(e.target);
      // 只有回到菜单内才取消关闭；在外面移动不能续命，否则 360ms 关闭延迟形同虚设
      if (inside) cancelClose();
      // 规则 6：指针进入「子菜单本身或更深层级」才结束所有保护。
      // 注意不能命中父级——指针在父级里穿行正是安全区要保护的场景。
      const levelEl =
        e.target instanceof Element
          ? (e.target.closest('.cascade__level') as HTMLElement | null)
          : null;
      const zone = zoneRef.current;
      const enteredSubmenu =
        levelEl !== null &&
        zone !== null &&
        levelEl.matches(':popover-open') &&
        levelRefs.current.indexOf(levelEl as HTMLDivElement) >= zone.level;
      if (enteredSubmenu) {
        setZone(null);
        clearTimer('recheck');
        clearTimer('window');
        setDebugTimer('指针进入子菜单 → 保护结束');
        return;
      }
      // 指针每移动一次就用「较旧的那次位置」重建三角形，安全区随动而不塌缩。
      // 只在指针还停留在父级（或两级之间的空隙）时重建，进入子菜单就不再需要。
      const overParent =
        levelEl !== null &&
        zone !== null &&
        levelEl.matches(':popover-open') &&
        levelRefs.current.indexOf(levelEl as HTMLDivElement) === zone.level - 1;
      if (zone && (overParent || levelEl === null)) {
        const apex = apexFromHistory(pointerHistory.current);
        if (apex) {
          const edge = nearEdge(zone.submenu, zone.side);
          setZone({ ...zone, triangle: buildSafeTriangle(apex, edge.top, edge.bottom) });
        }
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const root = rootRef.current;
      if (root && e.target instanceof Node && !root.contains(e.target)) closeAll();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closeAll(true);
    };
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, cancelClose, clearTimer, closeAll]);

  /* ---------------- 交互 ---------------- */

  /**
   * 点击触发器开合。只有「键盘触发」（detail === 0）才把焦点移进菜单首行，
   * 鼠标点击时首行不应被激活，否则一打开就有行带着 aria-current / tabIndex=0。
   */
  const toggle = (e?: React.MouseEvent) => {
    if (open) closeAll();
    else {
      focusKeyRef.current = e && e.detail === 0 ? keyOf([levels[0]?.items[0]?.value ?? levels[0]?.items[0]?.label ?? '']) : null;
      openRoot();
    }
  };

  const activateRow = (entry: RowEntry) => {
    if (entry.item.children?.length) {
      setChain((prev) => [...prev.slice(0, entry.level), entry.path]);
      setRowState((prev) => ({ ...prev, [keyOf(entry.path)]: 'active' }));
      // 键盘展开文件夹后把焦点移进子菜单首行，Left 才有「返回的层级」可回
      const first = entry.item.children[0];
      focusKeyRef.current = first ? keyOf([...entry.path, first.value ?? first.label]) : null;
    } else {
      onSelect?.(entry.item, entry.path);
      closeAll();
    }
  };

  const clickRow = (entry: RowEntry) => {
    if (entry.item.children?.length) {
      // 鼠标点文件夹行 = 选中该目录
      onSelectFolder?.(entry.item, entry.path);
      closeAll();
    } else {
      activateRow(entry);
    }
  };

  /* ---------------- 键盘 ---------------- */

  const onLevelKeyDown = (e: React.KeyboardEvent, level: number) => {
    const data = levels[level];
    if (!data) return;
    const list = data.items;
    const current = list.findIndex(
      (it) => rowState[keyOf([...data.prefix, it.value ?? it.label])] === 'active',
    );
    const focusRow = (index: number) => {
      const item = list[index];
      if (!item) return;
      const path = [...data.prefix, item.value ?? item.label];
      setRowState((prev) => {
        const next: Record<string, RowState> = {};
        for (const k of Object.keys(prev)) if (prev[k] === 'active') next[k] = 'idle';
        next[keyOf(path)] = 'active';
        return next;
      });
      rowEls.current.get(keyOf(path))?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusRow(current < 0 ? 0 : (current + 1) % list.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusRow(current < 0 ? list.length - 1 : (current - 1 + list.length) % list.length);
        break;
      case 'Home':
        e.preventDefault();
        focusRow(0);
        break;
      case 'End':
        e.preventDefault();
        focusRow(list.length - 1);
        break;
      case 'ArrowRight':
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const item = current < 0 ? list[0] : list[current];
        if (!item) return;
        const path = [...data.prefix, item.value ?? item.label];
        const entry = rows.find((r) => keyOf(r.path) === keyOf(path));
        if (entry) activateRow(entry);
        break;
      }
      case 'ArrowLeft':
        e.preventDefault();
        if (level === 0) return;
        setChain((prev) => prev.slice(0, level - 1));
        requestAnimationFrame(() => {
          // chain[level - 1] 是「打开当前这一级子菜单的那个文件夹行」；
          // levels[level - 1].prefix 对根级是 []，取不到任何行元素。
          const path = chain[level - 1];
          setRowState((p) => ({ ...p, [keyOf(path)]: 'active' }));
          rowEls.current.get(keyOf(path))?.focus();
        });
        break;
      default:
        break;
    }
  };

  /* ---------------- 渲染 ---------------- */

  const renderRow = (item: CascadeItem, level: number) => {
    const path = [...levels[level].prefix, item.value ?? item.label];
    const key = keyOf(path);
    const state = rowState[key] ?? 'idle';
    const isFolder = Boolean(item.children?.length);
    const isOpen = isFolder && chain.length > level && keyOf(chain[level]) === key;
    const setRowRef = (el: HTMLButtonElement | HTMLAnchorElement | null) => {
      if (el) rowEls.current.set(key, el as HTMLElement);
      else rowEls.current.delete(key);
    };
    const shared = {
      key,
      ref: setRowRef,
      role: 'menuitem',
      tabIndex: state === 'active' ? 0 : -1,
      'data-path': key,
      'data-state': state,
      'data-open': isOpen ? 'true' : 'false',
      className: 'cascade__row',
      'aria-expanded': isFolder ? isOpen : undefined,
      'aria-haspopup': isFolder ? 'menu' : undefined,
      'aria-current': state === 'active' ? 'true' : undefined,
      style: isOpen ? { anchorName: `--cascade-${level + 1}-${uid}` } : undefined,
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === 'touch') {
          // 触摸立即生效
          if (isFolder) {
            setChain((prev) => [...prev.slice(0, level), path]);
            setRowHovered({ item, path, level }, 'hovered');
          }
          return;
        }
        const entry = rows.find((r) => keyOf(r.path) === key);
        if (entry) hoverRow(entry, dragging.current, { x: e.clientX, y: e.clientY });
      },
      onPointerLeave: () => {
        if (timers.current.open !== undefined) {
          clearTimer('open');
          setDebugTimer('延迟内离开 → 取消');
        }
      },
      onClick: () => {
        const entry = rows.find((r) => keyOf(r.path) === key);
        if (entry) clickRow(entry);
      },
      onDragOver: (e: React.DragEvent) => {
        if (!isFolder) return;
        e.preventDefault();
        if (dragScheduled.current !== key) {
          dragScheduled.current = key;
          const entry = rows.find((r) => keyOf(r.path) === key);
          if (entry) scheduleRow(entry, true);
        }
      },
    } as const;
    const body = (
      <>
        {isFolder ? (
          <span className="cascade__icon">
            <span className="cascade__glyph cascade__glyph--closed">
              <Icon name="folder" className="w-[18px] h-[18px]" />
            </span>
            <span className="cascade__glyph cascade__glyph--open">
              <Icon name="folderOpen" className="w-[18px] h-[18px]" />
            </span>
          </span>
        ) : item.icon ? (
          <span className="cascade__icon cascade__icon--brand">
            <Icon name={item.icon} className="w-[18px] h-[18px]" />
          </span>
        ) : null}
        <span className="cascade__label">{item.label}</span>
        {isFolder ? <Icon name="chevronRight" className="cascade__chevron" /> : null}
      </>
    );
    if (isFolder || !item.href) {
      return (
        <button type="button" {...shared}>
          {body}
        </button>
      );
    }
    return (
      <Link href={item.href} {...shared}>
        {body}
      </Link>
    );
  };

  const renderLevel = (level: number) => {
    const data = levels[level];
    if (!data) return null;
    const isRoot = level === 0;
    return (
      <div
        key={level}
        ref={(el) => {
          levelRefs.current[level] = el;
        }}
        popover="manual"
        role="menu"
        aria-label={isRoot ? (anchorLabel ?? '菜单') : data.title}
        className={`cascade__level cascade__level--${isRoot ? 'root' : 'child'}`}
        style={{ '--cm-anchor': isRoot ? `--cascade-root-${uid}` : `--cascade-${level}-${uid}` } as React.CSSProperties}
        data-level={level}
        onKeyDown={(e) => onLevelKeyDown(e, level)}
        onPointerEnter={() => {
          cancelClose();
          if (level > 0) syncLevel(level);
        }}
        onPointerLeave={() => {
          if (level === deepest) scheduleClose();
        }}
      >
        {isRoot ? null : <div className="cascade__title">{data.title}</div>}
        {data.items.map((item) => renderRow(item, level))}
      </div>
    );
  };

  return (
    <span
      ref={rootRef}
      className={`cascade ${className ?? ''}`}
      onPointerLeave={scheduleClose}
      onPointerEnter={cancelClose}
      onDragOver={() => {
        dragging.current = true;
      }}
      onDragEnd={() => {
        dragging.current = false;
        dragScheduled.current = null;
      }}
      onDrop={() => {
        dragging.current = false;
        dragScheduled.current = null;
      }}
    >
      <button
        ref={anchorRef}
        type="button"
        className={`cascade__anchor ${anchorClassName ?? ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={anchorLabel}
        style={{ anchorName: `--cascade-root-${uid}` } as React.CSSProperties}
        onClick={toggle}
      >
        {anchor}
      </button>
      {levels.map((_, level) => renderLevel(level))}
      {debugOn && open && zone ? <DebugOverlay zone={zone} timer={debugTimer} /> : null}    </span>
  );
}

/** 调试浮层：画安全区（蓝色 16% 填充 + 蓝色虚线轮廓）与运行中的计时器 */
function DebugOverlay({ zone, timer }: { zone: SafeZone; timer: string }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === 'undefined') return null;
  const t = zone.triangle;
  const top = Math.min(t.apex.y, zone.submenu.top) - 40;
  const height = zone.submenu.bottom - top + 40;
  return createPortal(
    <div className="cascade-debug" aria-hidden="true">
      <svg className="cascade-debug__svg">
        <rect
          className="cascade-debug__band"
          x={zone.band.min}
          y={top}
          width={zone.band.max - zone.band.min}
          height={height}
        />
        <polygon
          className="cascade-debug__zone"
          points={`${t.apex.x},${t.apex.y} ${t.nearTop.x},${t.nearTop.y} ${t.nearBottom.x},${t.nearBottom.y}`}
        />
      </svg>
      <pre className="cascade-debug__panel">{`安全区 · 第 ${zone.level} 级
三角形 ${Math.round(t.apex.x)},${Math.round(t.apex.y)} → ${Math.round(t.nearTop.x)},${Math.round(
        t.nearTop.y,
      )} → ${Math.round(t.nearBottom.x)},${Math.round(t.nearBottom.y)}
带状区 x ∈ [${Math.round(zone.band.min)}, ${Math.round(zone.band.max)}]
${timer}`}</pre>
    </div>,
    document.body,
  );
}

export type { Side };
