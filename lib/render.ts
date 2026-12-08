import { Marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import hljs from 'highlight.js/lib/common';
import { classifyFile, extname } from './storage';

export interface MarkdownContext {
  /** 项目 ID：用于把项目内相对路径改写成 /api/files/<projectId>/... */
  projectId: string;
  /** 该 Markdown 文件所在目录（POSIX 相对路径，'' 表示项目根目录） */
  baseDir?: string;
}

/** 站外地址、站内绝对路径、锚点、data: 都不需要改写 */
function isExternalOrAbsolute(href: string): boolean {
  return /^([a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(href.trim());
}

/** 按 baseDir 归一化项目内相对路径；越界（.. 超出根）时返回 null */
function resolveInside(baseDir: string, href: string): string | null {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return null;
  const parts = (baseDir ? baseDir.split('/') : []).concat(clean.split('/'));
  const out: string[] = [];
  for (const seg of parts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      out.pop();
      continue;
    }
    out.push(seg);
  }
  return out.length ? out.join('/') : null;
}

function escapeAttr(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'div', 'span',
    'blockquote', 'pre', 'code', 'em', 'strong', 'del', 's', 'u', 'sub', 'sup',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'a', 'img', 'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'input',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel', 'class', 'aria-label'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    code: ['class'],
    pre: ['class'],
    span: ['class', 'role', 'tabindex'],
    div: ['class'],
    figure: ['class'],
    figcaption: ['class'],
    input: ['type', 'checked', 'disabled'],
    th: ['align'],
    td: ['align'],
    // h1~h6 的 id 供详情页侧边栏目录锚点使用
    h1: ['id'],
    h2: ['id'],
    h3: ['id'],
    h4: ['id'],
    h5: ['id'],
    h6: ['id'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
  },
};

/**
 * Markdown 代码块 → 带语言标题栏与复制按钮的卡片。
 * 复制按钮由 components/DocBehaviors.tsx 的事件委托统一处理。
 */
function renderCodeBlock(token: { text?: string; lang?: string }): string {
  const raw = token.text ?? '';
  const lang = (token.lang ?? '').trim().toLowerCase();
  const label = lang || 'text';
  const highlighted =
    lang && hljs.getLanguage(lang)
      ? hljs.highlight(raw, { language: lang, ignoreIllegals: true }).value
      : escapeHtml(raw);
  return (
    '<figure class="code-block">' +
    '<figcaption class="code-block__head">' +
    `<span class="code-block__lang">${escapeAttr(label)}</span>` +
    '<span class="code-block__copy" role="button" tabindex="0">复制</span>' +
    '</figcaption>' +
    `<pre><code class="hljs language-${escapeAttr(label)}">${highlighted}</code></pre>` +
    '</figure>'
  );
}

/**
 * Markdown → 安全 HTML（GitHub 风格渲染，脚本与事件属性全部剥离）。
 * 传入 ctx 时，项目内相对路径的图片会改写到 /api/files/<projectId>/...，
 * 相对链接改写到项目内文件查看页，实现在 README 里直接访问图片与其它文件。
 */
export function renderMarkdown(md: string, ctx?: MarkdownContext): string {
  const instance = new Marked({ gfm: true, breaks: false });
  const projectId = ctx?.projectId;
  instance.use({
    renderer: {
      code(token) {
        return renderCodeBlock(token);
      },
      image(token) {
        const href = token.href ?? '';
        if (projectId && href && !isExternalOrAbsolute(href)) {
          const inner = resolveInside(ctx?.baseDir ?? '', href);
          if (inner) token.href = `/api/files/${projectId}/${inner}`;
        }
        const title = token.title ? ` title="${escapeAttr(token.title)}"` : '';
        return `<img src="${escapeAttr(token.href ?? '')}" alt="${escapeAttr(token.text ?? '')}"${title}>`;
      },
      link(token) {
        const href = token.href ?? '';
        if (projectId && href && !isExternalOrAbsolute(href)) {
          const inner = resolveInside(ctx?.baseDir ?? '', href);
          if (inner) token.href = `/projects/${projectId}/blob/${inner}`;
        }
        const title = token.title ? ` title="${escapeAttr(token.title)}"` : '';
        return `<a href="${escapeAttr(token.href ?? '')}" rel="noopener noreferrer"${title}>${token.text ?? ''}</a>`;
      },
    },
  });
  const raw = instance.parse(md ?? '', { async: false }) as string;
  return sanitizeHtml(raw, SANITIZE_OPTIONS);
}

export interface TocItem {
  /** 标题层级 1~6 */
  level: number;
  /** 标题文本（已去掉内联标签） */
  text: string;
  /** 锚点 id */
  id: string;
}

/**
 * 在 renderMarkdown 基础上为 h1~h6 注入锚点 id 与 hover 锚点链接（a.md-anchor），
 * 并返回标题目录，供项目详情页侧边栏"项目说明"分级跳转使用。
 */
export function renderMarkdownWithToc(
  md: string,
  ctx?: MarkdownContext,
): { html: string; toc: TocItem[] } {
  const html = renderMarkdown(md, ctx);
  const toc: TocItem[] = [];
  let seq = 0;
  const withAnchors = html.replace(
    /<h([1-6])>([\s\S]*?)<\/h\1>/g,
    (_match, level: string, inner: string) => {
      seq += 1;
      const id = `sec-${seq}`;
      const text = inner.replace(/<[^>]+>/g, '').trim();
      toc.push({ level: Number(level), text, id });
      return (
        `<h${level} id="${id}">${inner}` +
        `<a class="md-anchor" href="#${id}" aria-label="跳转到本节">#</a>` +
        `</h${level}>`
      );
    },
  );
  return { html: withAnchors, toc };
}

const HLJS_LANGUAGES: Record<string, string> = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.json': 'json',
  '.py': 'python',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.css': 'css',
  '.html': 'xml',
  '.htm': 'xml',
  '.xml': 'xml',
  '.svg': 'xml',
  '.sh': 'bash',
  '.sql': 'sql',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.md': 'markdown',
  '.txt': 'plaintext',
};

export function languageOf(path: string): string {
  return HLJS_LANGUAGES[extname(path)] ?? 'plaintext';
}

export interface HighlightedCode {
  html: string;
  language: string;
  languageLabel: string;
  highlighted: boolean;
}

/** 代码高亮；语言未知时退化为纯文本（仍然转义） */
export function highlightCode(source: string, filePath: string): HighlightedCode {
  const language = languageOf(filePath);
  const languageLabel = language === 'plaintext' ? '文本' : language;
  if (language === 'plaintext' || !hljs.getLanguage(language)) {
    return { html: escapeHtml(source), language, languageLabel, highlighted: false };
  }
  try {
    return {
      html: hljs.highlight(source, { language, ignoreIllegals: true }).value,
      language,
      languageLabel,
      highlighted: true,
    };
  } catch {
    return { html: escapeHtml(source), language, languageLabel, highlighted: false };
  }
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 是否可在网页中直接内联预览（不下载） */
export function isPreviewable(path: string): boolean {
  const kind = classifyFile(path);
  return kind === 'markdown' || kind === 'image' || kind === 'video' || kind === 'code' || kind === 'text';
}
