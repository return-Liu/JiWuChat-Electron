import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";
import hljs from "highlight.js";

const ALLOWED_TAGS = [
  "a",
  "blockquote",
  "br",
  "code",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "li",
  "ol",
  "p",
  "pre",
  "span",
  "strong",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "ul",
];

const ALLOWED_ATTR = ["class", "href", "rel", "target", "title", "id"];

const md = new MarkdownIt({
  html: false,
  linkify: true,
  highlight: (source: string, language: string): string => {
    if (language && hljs.getLanguage(language)) {
      try {
        const highlighted = hljs.highlight(source, {
          language,
          ignoreIllegals: true,
        }).value;
        return `<pre><code class="hljs language-${md.utils.escapeHtml(language)}">${highlighted}</code></pre>`;
      } catch {
        // Fall through to escaped plain code.
      }
    }
    return `<pre><code>${md.utils.escapeHtml(source)}</code></pre>`;
  },
});

// markdown-it 默认关闭表格，更新公告的下载列表依赖表格渲染
md.enable("table");

/** 从 renderer 规则签名反推真实类型，避免依赖 @types/markdown-it 的命名空间导出 */
type RenderRule = NonNullable<(typeof md.renderer.rules)[string]>;
type MdTokens = Parameters<RenderRule>[0];
type MdOptions = Parameters<RenderRule>[2];
type MdRenderer = Parameters<RenderRule>[4];

/** 每次渲染独立的标题去重表，避免模块级状态在重复渲染 / SSR 并发下互相串号 */
interface RenderEnv {
  headingSlugs?: Map<string, number>;
}

function createRenderEnv(): RenderEnv {
  return { headingSlugs: new Map<string, number>() };
}

const defaultLinkOpen = md.renderer.rules.link_open;
md.renderer.rules.link_open = (
  tokens: MdTokens,
  index: number,
  options: MdOptions,
  env: any,
  self: MdRenderer,
) => {
  const token = tokens[index];
  const href = token.attrGet("href") || "";
  // 仅外链新开窗口，页内锚点（#xxx）与相对路径保持当前页面跳转
  if (/^https?:\/\//i.test(href)) {
    token.attrSet("target", "_blank");
    token.attrSet("rel", "noopener noreferrer");
  }
  return defaultLinkOpen
    ? defaultLinkOpen(tokens, index, options, env, self)
    : self.renderToken(tokens, index, options);
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * 从标题节点中提取纯文本。
 * heading_open 后面紧跟的 inline token 已完成行内解析，
 * 直接读 children 才能正确还原链接、粗体、行内代码与图片 alt。
 */
function getHeadingText(tokens: MdTokens, index: number): string {
  const inline = tokens[index + 1];
  if (!inline || inline.type !== "inline") return "";
  const children = inline.children || [];
  if (children.length === 0) {
    return inline.content.replace(/[*_`~]/g, "").trim();
  }

  let text = "";
  for (const child of children) {
    if (child.type === "text" || child.type === "code_inline" || child.type === "image") {
      text += child.content;
    }
  }
  return text.replace(/\s+/g, " ").trim();
}

md.renderer.rules.heading_open = (
  tokens: MdTokens,
  index: number,
  options: MdOptions,
  env: any,
  self: MdRenderer,
) => {
  const token = tokens[index];
  const text = getHeadingText(tokens, index);
  // 空标题兜底，避免生成空 id / "-1" 这类无效锚点
  const base = slugify(text) || `heading-${index}`;
  const slugs: Map<string, number> =
    env?.headingSlugs || (env.headingSlugs = new Map<string, number>());
  const count = slugs.get(base) ?? 0;
  slugs.set(base, count + 1);
  token.attrSet("id", count > 0 ? `${base}-${count}` : base);

  return self.renderToken(tokens, index, options);
};

const PURIFY_CONFIG = {
  ALLOWED_TAGS: [...ALLOWED_TAGS],
  ALLOWED_ATTR: [...ALLOWED_ATTR],
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
};

const FALLBACK_TAGS = new Set(ALLOWED_TAGS);
const FALLBACK_ATTRS = new Set(ALLOWED_ATTR);
const SAFE_PROTOCOL = /^(?:https?:|mailto:|tel:|\/|#)/i;
const DANGEROUS_TAGS = "script|style|iframe|object|embed|template|svg|math";
const ATTR_PATTERN = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

/**
 * 无 DOM 环境（Nuxt SSR / 构建期）下的兜底净化。
 * DOMPurify 依赖真实 DOM，Node 侧不可用；此处按同一份白名单重建标签，
 * 保证服务端输出不会因为缺少净化而放大 XSS 面。
 */
function sanitizeWithoutDom(html: string): string {
  return (
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(new RegExp(`<(${DANGEROUS_TAGS})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, "gi"), "")
      .replace(new RegExp(`<\\/?(${DANGEROUS_TAGS})\\b[^>]*>`, "gi"), "")
      .replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (raw, tag: string, attrs: string) => {
        const name = tag.toLowerCase();
        if (!FALLBACK_TAGS.has(name)) return "";
        if (raw.startsWith("</")) return `</${name}>`;

        const kept: string[] = [];
        ATTR_PATTERN.lastIndex = 0;
        let matched: RegExpExecArray | null;
        while ((matched = ATTR_PATTERN.exec(attrs))) {
          const attrName = matched[1].toLowerCase();
          if (!FALLBACK_ATTRS.has(attrName)) continue;
          const value = matched[3] ?? matched[4] ?? matched[5] ?? "";
          if (attrName === "href" && !SAFE_PROTOCOL.test(value.trim())) continue;
          kept.push(`${attrName}="${value.replace(/"/g, "&quot;")}"`);
        }
        return `<${name}${kept.length ? ` ${kept.join(" ")}` : ""}>`;
      })
  );
}

const canUseDomPurify = typeof DOMPurify.sanitize === "function";

const sanitize = (html: string): string =>
  canUseDomPurify ? DOMPurify.sanitize(html, PURIFY_CONFIG) : sanitizeWithoutDom(html);

/**
 * 修复形如「[Latest] (https://...)」的整行链接笔误，避免排版成裸露文本。
 * 只在链接独占一行（允许前置列表符号）时修复，避免误伤正文里「引用 (说明)」的写法。
 */
function normalizeLinks(content: string): string {
  return content.replace(
    /^([ \t]*(?:[-*+]\s*)?)\[([^\]\n]+)\][ \t]*[(（](https?:\/\/[^)\s）]+)[)）][ \t]*$/gm,
    "$1[$2]($3)",
  );
}

export const renderMarkdown = (content: string | null | undefined): string => {
  if (!content) return "";
  return sanitize(md.render(normalizeLinks(content), createRenderEnv()));
};

const PLATFORM_TITLES: Record<"pc" | "android", string> = {
  pc: "PC客户端",
  android: "安卓版",
};

/**
 * 渲染带「#PC客户端 / #安卓版」标记的更新日志。
 * 标记之后到下一个标记之间的全部内容归入该平台块，
 * 连续出现标记时后者覆盖前者，不会把标记残留到无关段落。
 */
export const renderUpdateLogMarkdown = (content: string | null | undefined): string => {
  if (!content) return "";

  const marker = /#(PC客户端|安卓版)/g;
  const env = createRenderEnv();
  let html = "";
  let cursor = 0;
  let pending: "pc" | "android" | null = null;

  const emit = (text: string): void => {
    const value = text.trim();
    if (!value) return;

    const rendered = md.render(value, env);
    if (!pending) {
      html += rendered;
      return;
    }

    const platform = pending;
    html += `<div class="platform-block ${platform}"><strong>${PLATFORM_TITLES[platform]}</strong><div>${rendered}</div></div>`;
    pending = null;
  };

  let matched: RegExpExecArray | null;
  while ((matched = marker.exec(content))) {
    emit(content.slice(cursor, matched.index));
    pending = matched[1] === "PC客户端" ? "pc" : "android";
    cursor = matched.index + matched[0].length;
  }
  emit(content.slice(cursor));

  return sanitize(html);
};

/** 下载项 */
export interface DownloadItem {
  label: string;
  file: string;
  url: string;
}

/** 拆分出「下载」章节，供前端用列表渲染，避免表格挤压 */
export interface ParsedUpdateContent {
  before: string;
  downloads: DownloadItem[];
  after: string;
}

const DOWNLOAD_HEADING = /^#{1,4}[ \t]*(?:下载(?:说明|地址|安装包)?|安装包下载|下载地址)[ \t]*$/m;
const NEXT_HEADING = /\n#{1,4}[ \t]*\S/;
const TABLE_DIVIDER = /^\|?[\s:|-]+\|?$/;
const CELL_PLACEHOLDER = "\u0000";

/** 按未转义的竖线切分表格行，兼容单元格内的 `\|` */
const splitTableRow = (row: string): string[] =>
  row
    .replace(/\\\|/g, CELL_PLACEHOLDER)
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.split(CELL_PLACEHOLDER).join("|").trim());

const parseDownloadRows = (section: string): DownloadItem[] => {
  const rows = section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|"));
  if (rows.length === 0) return [];

  // 只有首行表头 + 次行分隔线时才丢弃首行；无表头的表格照常解析
  const hasHeader = rows.length > 1 && TABLE_DIVIDER.test(rows[1]);
  const items: DownloadItem[] = [];

  rows.forEach((row, index) => {
    if (hasHeader && index === 0) return;
    if (TABLE_DIVIDER.test(row)) return;

    const cells = splitTableRow(row);
    if (cells.length === 0) return;

    const linkIndex = cells.findIndex((cell) => /\[[^\]]+\]\([^)\s]+\)/.test(cell));
    const linkCell = linkIndex >= 0 ? cells[linkIndex] : cells[cells.length - 1] || "";
    const matched = linkCell.match(/\[([^\]]+)\]\(([^)\s]+)\)/);
    const file = (matched ? matched[1] : linkCell).replace(/[*`]/g, "").trim();
    const url = matched ? matched[2] : "";
    const label = cells
      .filter((_, index) => index !== linkIndex)
      .join(" ")
      .replace(/[*`_]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!label && !file) return;
    items.push({ label, file, url });
  });

  return items;
};

export const splitDownloadSection = (
  content: string | null | undefined,
): ParsedUpdateContent => {
  const raw = content || "";
  const heading = raw.match(DOWNLOAD_HEADING);
  if (!heading || heading.index === undefined) {
    return { before: raw, downloads: [], after: "" };
  }

  const start = heading.index + heading[0].length;
  const rest = raw.slice(start);
  const nextHeadingIndex = rest.search(NEXT_HEADING);
  const section = nextHeadingIndex === -1 ? rest : rest.slice(0, nextHeadingIndex);
  const afterRaw = nextHeadingIndex === -1 ? "" : rest.slice(nextHeadingIndex);

  const downloads = parseDownloadRows(section);
  // 该章节中的非表格文本（如 Full Changelog）保留在正文尾部，按原文顺序拼接
  const leftovers = section
    .split("\n")
    .filter((line) => !line.trim().startsWith("|"))
    .join("\n")
    .trim();

  return {
    before: stripReleaseHeading(raw.slice(0, heading.index)),
    downloads,
    after: stripReleaseHeading([leftovers, afterRaw.trim()].filter(Boolean).join("\n\n")),
  };
};

/** 去掉与弹窗重复的「# Release vX.Y.Z」主标题 */
function stripReleaseHeading(content: string): string {
  return content.replace(/^\s*#\s*release\b[^\n]*\n?/i, "").trim();
}

/** 按平台归类的下载分组 */
export interface DownloadGroup {
  platform: string;
  items: DownloadItem[];
}

const PLATFORM_MATCHERS: Array<[string, RegExp]> = [
  ["Windows", /^windows/i],
  ["macOS", /^(?:mac\s*os|macintosh|os\s*x)/i],
  ["Linux", /^linux/i],
  ["Android", /^(?:android|安卓)/i],
];

const PLATFORM_PREFIX = /^(windows|mac\s*os|macintosh|os\s*x|linux|android|安卓)[\s:：-]*/i;

/** 去掉描述里的平台前缀，例如「Windows x64 安装程序」→「x64 安装程序」 */
export const stripPlatformPrefix = (label: string): string =>
  (label || "").replace(PLATFORM_PREFIX, "").trim();

/** 取文件名后缀作为格式标签，例如 JiwuChat_1.0.7_x64-setup.exe → EXE */
export const getFileExt = (file: string): string => {
  const matched = (file || "").match(/\.([a-z0-9]{1,12})$/i);
  return matched ? matched[1].toUpperCase() : "";
};

export const groupDownloads = (items: DownloadItem[]): DownloadGroup[] => {
  const groups: DownloadGroup[] = [];
  const others: DownloadItem[] = [];

  for (const item of items) {
    const matched = PLATFORM_MATCHERS.find(([, pattern]) => pattern.test(item.label || ""));
    if (!matched) {
      others.push(item);
      continue;
    }
    let group = groups.find((entry) => entry.platform === matched[0]);
    if (!group) {
      group = { platform: matched[0], items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }

  if (others.length > 0) {
    groups.push({ platform: "其他", items: others });
  }

  return groups;
};
