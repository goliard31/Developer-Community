import fs from 'node:fs';
import path from 'node:path';

export type Role = 'admin' | 'user';

/** 账号审核状态：pending 待审核 / approved 已通过 / rejected 已拒绝 */
export type UserStatus = 'pending' | 'approved' | 'rejected';

export type GroupKey = 'project' | 'rd' | 'design';

export interface User {
  id: string;
  username: string;
  displayName: string;
  /** 注册时必填；用于管理员核验与检索 */
  email: string;
  passwordHash: string;
  salt: string;
  role: Role;
  /** 注册后需管理员审核通过才能登录（首个注册用户与种子管理员自动 approved） */
  status: UserStatus;
  createdAt: string;
  /** 管理员审核时间 */
  reviewedAt?: string;
}

export interface ProjectFile {
  /** 项目内的相对路径，统一用 POSIX 分隔符，如 "docs/readme.md" */
  path: string;
  name: string;
  size: number;
  mime: string;
  kind: 'code' | 'markdown' | 'image' | 'video' | 'text' | 'other';
  uploadedAt: string;
  note?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  tags: string[];
  group: GroupKey;
  ownerId: string;
  ownerName: string;
  pinned: boolean;
  /** 封面图：项目内相对路径（如 "images/cover.png" 或 ".meta/cover/xxx.png"），空表示未设置 */
  cover?: string;
  createdAt: string;
  updatedAt: string;
  files: ProjectFile[];
}

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface DbShape {
  users: User[];
  projects: Project[];
  sessions: Session[];
}

const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY: DbShape = { users: [], projects: [], sessions: [] };

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readDb(): DbShape {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) return { ...EMPTY };
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DbShape>;
    return {
      // 兼容旧数据：没有 email / status 字段的老账号一律按"已审核通过"处理
      users: (parsed.users ?? []).map((u) => ({
        ...u,
        email: typeof u.email === 'string' ? u.email : '',
        status: u.status === 'pending' || u.status === 'rejected' ? u.status : 'approved',
      })) as User[],
      projects: parsed.projects ?? [],
      // 顺手清理已过期的会话，避免 db.json 与"有效会话"统计无限膨胀
      sessions: (parsed.sessions ?? []).filter(
        (s) => !s.expiresAt || new Date(s.expiresAt).getTime() > Date.now(),
      ),
    };
  } catch (err) {
    console.error('[db] 读取 db.json 失败，使用空数据库：', err);
    return { ...EMPTY };
  }
}

export function writeDb(db: DbShape): void {
  ensureDir();
  // 顺手清理已过期的会话：否则每次登录/注册都会往 db.json 里堆一条，
  // 有效会话早就失效了，文件却只涨不减（实测堆到 348 条）。
  const now = Date.now();
  const sessions = (db.sessions ?? []).filter(
    (s) => !s.expiresAt || new Date(s.expiresAt).getTime() > now,
  );
  const next: DbShape = { ...db, sessions };

  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  const payload = JSON.stringify(next, null, 2);
  // Windows 上 rename 目标被杀毒/索引器短暂占用时会抛 EPERM/EBUSY/EACCES，
  // 退避重试几次基本都能过；仍失败就只记日志，绝不让它把服务进程带崩
  // （未处理的 rejection 在 Node 里会直接终止进程，表现为"服务器莫名退出"）。
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      fs.writeFileSync(tmp, payload, 'utf8');
      fs.renameSync(tmp, DB_FILE);
      return;
    } catch (err) {
      lastErr = err;
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES') throw err;
      const backoff = 20 * (attempt + 1);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, backoff);
    }
  }
  try {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  } catch {
    /* 清理失败无所谓 */
  }
  console.error('[db] 写入 db.json 失败（已重试 5 次）：', lastErr);
}

export function updateDb<T>(mutator: (db: DbShape) => T): T {
  const db = readDb();
  const result = mutator(db);
  writeDb(db);
  return result;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function findUserByUsername(db: DbShape, username: string): User | undefined {
  const key = username.trim().toLowerCase();
  return db.users.find((u) => u.username.toLowerCase() === key);
}

export function findUserByEmail(db: DbShape, email: string): User | undefined {
  const key = email.trim().toLowerCase();
  if (!key) return undefined;
  return db.users.find((u) => (u.email ?? '').toLowerCase() === key);
}

export function findUserById(db: DbShape, id: string): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function publicUser(u: User) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email ?? '',
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
  };
}

export type PublicUser = ReturnType<typeof publicUser>;
