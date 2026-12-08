'use client';

import * as React from 'react';
import Link from 'next/link';
import { Icon, fileIconName } from '@/components/Icon';
import { BatchDownload } from '@/components/BatchDownload';
import { DeleteFileButton } from '@/components/DeleteFileButton';
import { CascadeMenu, type CascadeItem } from '@/components/CascadeMenu';
import { formatSize } from '@/lib/format';

/** 与详情页服务端一致的条目形状（可序列化） */
export interface FileBrowserEntry {
  path: string;
  name?: string;
  size: number;
  kind: string;
  uploadedAt?: string;
}

interface TreeNode {
  name: string;
  /** 目录为目录相对路径（无尾斜杠）；文件为完整相对路径 */
  path: string;
  isDir: boolean;
  children: TreeNode[];
}

function buildTree(files: FileBrowserEntry[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', isDir: true, children: [] };
  for (const f of files) {
    const parts = f.path.split('/');
    let node = root;
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      let child = node.children.find((c) => c.name === part && c.isDir === !isLast);
      if (!child) {
        child = { name: part, path: parts.slice(0, i + 1).join('/'), isDir: !isLast, children: [] };
        node.children.push(child);
      }
      node = child;
    }
  }
  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
    nodes.forEach((n) => sort(n.children));
  };
  sort(root.children);
  return root.children;
}

/** 在 / 后插入零宽空格，让长路径换行时断在目录分隔符处 */
function prettyPath(p: string): string {
  return p.split('/').join('/\u200b');
}

function formatUploadedAt(value?: string): string {
  if (!value) return '时间未知';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '时间未知' : date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function toCascadeItems(nodes: TreeNode[], projectId: string, kindOf: Map<string, string>): CascadeItem[] {
  return nodes.map((n) =>
    n.isDir
      ? { label: n.name, value: n.path, children: toCascadeItems(n.children, projectId, kindOf) }
      : {
          label: n.name,
          value: n.path,
          icon: fileIconName(kindOf.get(n.path) ?? 'other'),
          href: `/projects/${projectId}/blob/${n.path}`,
        },
  );
}

function findNode(nodes: TreeNode[], path: string): TreeNode | undefined {
  for (const n of nodes) {
    if (n.path === path) return n;
    if (n.isDir) {
      const hit = findNode(n.children, path);
      if (hit) return hit;
    }
  }
  return undefined;
}

const KIND_LABEL: Record<string, string> = {
  code: '代码',
  markdown: '图文',
  image: '图片',
  video: '视频',
  text: '文本',
  other: '其他',
};

/**
 * 项目详情页的文件面板：级联菜单选择目录，文件表按该目录过滤显示。
 * 左栏目录树已并入本面板——级联菜单即目录导航，面包屑负责回退。
 */
export function FileBrowser({
  projectId,
  files,
  canManage,
  debug = false,
  readmes = {},
  initialDir = '',
}: {
  projectId: string;
  files: FileBrowserEntry[];
  canManage: boolean;
  debug?: boolean;
  readmes?: Record<string, { path: string; html: string }>;
  initialDir?: string;
}) {
  const [dir, setDir] = React.useState(initialDir);

  const tree = React.useMemo(() => buildTree(files), [files]);
  const applyDir = React.useCallback((next: string) => {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('dir', next);
    else url.searchParams.delete('dir');
    window.history.pushState(null, '', url.toString());
    setDir(next);
  }, []);
  React.useEffect(() => {
    const onPop = () => {
      const url = new URL(window.location.href);
      setDir(url.searchParams.get('dir') ?? '');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const kindOf = React.useMemo(() => new Map(files.map((f) => [f.path, f.kind])), [files]);
  const cascadeItems = React.useMemo(() => toCascadeItems(tree, projectId, kindOf), [tree, projectId, kindOf]);

  const current: TreeNode = React.useMemo(
    () => (dir ? (findNode(tree, dir) ?? { name: '', path: '', isDir: true, children: [] }) : { name: '', path: '', isDir: true, children: tree }),
    [dir, tree],
  );

  const visibleNodes = current.children;
  const visibleFiles = React.useMemo(() => {
    const paths = new Set(visibleNodes.filter((n) => !n.isDir).map((n) => n.path));
    return files.filter((f) => paths.has(f.path));
  }, [files, visibleNodes]);
  const shownBytes = visibleFiles.reduce((s, f) => s + f.size, 0);
  const directoryReadme = readmes[dir];
  const tableNodes = React.useMemo(() => {
    if (!directoryReadme) return visibleNodes;
    return visibleNodes.filter((node) => node.path !== directoryReadme.path);
  }, [directoryReadme, visibleNodes]);

  const crumbs = dir ? dir.split('/') : [];
  const shown = visibleFiles;
  const selectDir = React.useCallback((path: string) => {
    applyDir(path);
  }, [applyDir]);

  return (
    <div className="repo-layout file-browser">
      <div className="file-browser__toolbar">
        <div className="repo-panel__bar">
          <CascadeMenu
            className="repo-panel__cascade"
            anchorClassName="repo-panel__picker"
            items={cascadeItems}
            anchorLabel={dir ? `当前目录：${dir}` : '当前目录：全部文件'}
            debug={debug}
            anchor={
              <>
                <Icon name={dir ? 'folderOpen' : 'folder'} className="w-4 h-4 shrink-0" />
                <span className="repo-panel__picker-label">{dir ? current.name : '全部文件'}</span>
                <Icon name="chevronRight" className="repo-panel__picker-chevron" />
              </>
            }
            onSelectFolder={(_item, path) => {
              selectDir(path.join('/'));
            }}
          />

          <span className="ml-auto">
            <BatchDownload
              projectId={projectId}
              files={shown.map((f) => ({ path: f.path, size: f.size, kind: f.kind }))}
            />
          </span>
        </div>

        <div className="repo-panel__sub">
          <nav className="repo-crumbs" aria-label="当前目录">
            <button
              type="button"
              className="repo-crumbs__item"
              aria-current={dir ? undefined : 'true'}
              onClick={() => selectDir('')}
            >
              全部
            </button>
            {crumbs.map((seg, i) => {
              const path = crumbs.slice(0, i + 1).join('/');
              const last = i === crumbs.length - 1;
              return (
                <React.Fragment key={path}>
                  <span className="repo-crumbs__sep">/</span>
                  <button
                    type="button"
                    className="repo-crumbs__item"
                    aria-current={last ? 'true' : undefined}
                    onClick={() => selectDir(path)}
                  >
                    {seg}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
          <span className="file-meta">
            {shown.length} 个文件 · {formatSize(shownBytes)}
            {dir ? `（${dir} 下）` : ''}
          </span>
        </div>
      </div>

      <div className={directoryReadme ? 'file-browser__body file-browser__body--with-readme' : 'file-browser__body'}>
        <div className="file-browser__files card">
          {tableNodes.length === 0 ? (
            <p className="empty-note file-browser__empty">该目录下没有文件。</p>
          ) : (
            /* 表格包一层 .table-scroll：窄屏下表格超宽时横向滚动，操作列不会被裁掉 */
            <div className="table-scroll">
              <table className="file-table">
                <thead>
                  <tr>
                    <th style={{ width: '34px' }}>
                      <span className="sr-only">选择文件</span>
                    </th>
                    <th style={{ width: '46%' }}>名称</th>
                    <th>类型</th>
                    <th>大小</th>
                    <th>最近更新时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {tableNodes.map((node) => {
                    const f = node.isDir ? undefined : files.find((item) => item.path === node.path);
                    return (
                      <tr key={node.path}>
                        <td>
                          {f ? <input type="checkbox" data-batch-checkbox="" data-path={f.path} aria-label={`选择 ${f.path}`} className="accent-primary w-4 h-4" /> : null}
                        </td>
                        <td>
                          {node.isDir ? (
                            <button type="button" className="file-name file-name--dir font-semibold" onClick={() => selectDir(node.path)} aria-label={`进入目录 ${node.name}`}>
                              <Icon name="folder" /> {node.name}
                            </button>
                          ) : f ? (
                            <Link className="file-name" href={`/projects/${projectId}/blob/${f.path}`}>
                              <Icon name={fileIconName(f.kind)} /> {f.name || prettyPath(f.path)}
                            </Link>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap">{f ? <span className={`badge badge--kind-${f.kind}`}>{KIND_LABEL[f.kind] ?? f.kind}</span> : <span className="file-meta">文件夹</span>}</td>
                        <td className="file-meta whitespace-nowrap">{f ? formatSize(f.size) : '—'}</td>
                        <td className="file-meta whitespace-nowrap">{f ? formatUploadedAt(f.uploadedAt) : '—'}</td>
                        <td>
                          {f && <span className="file-row__actions flex gap-3 flex-nowrap"><Link className="file-name file-row__view" href={`/projects/${projectId}/blob/${f.path}`}>查看</Link><a className="file-name" href={`/api/files/${projectId}/${f.path}`} download>下载</a>{canManage && <DeleteFileButton projectId={projectId} path={f.path} />}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {directoryReadme && (
          <article className="file-browser__readme card">
            <div className="file-browser__readme-head">
              <span className="repo-panel__title">{directoryReadme.path}</span>
              <Link className="file-name file-browser__readme-link" href={`/projects/${projectId}/blob/${directoryReadme.path}`}>查看原始 Markdown</Link>
            </div>
            <div className="markdown-body" dangerouslySetInnerHTML={{ __html: directoryReadme.html }} />
          </article>
        )}
      </div>
    </div>
  );
}
