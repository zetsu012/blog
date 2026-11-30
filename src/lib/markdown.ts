// Markdown → HTML pipeline (runs on save and for the editor's live preview).
// Produces Zed-blog-styled markup: anchored h2/h3, figures with captions, dual-theme Shiki code.
import { Marked, type Tokens } from 'marked';
import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

export interface TocEntry {
  id: string;
  text: string;
  depth: number;
}

let highlighterPromise: Promise<HighlighterCore> | undefined;
function getHighlighter() {
  highlighterPromise ??= createHighlighterCore({
    themes: [import('shiki/themes/one-dark-pro.mjs'), import('shiki/themes/light-plus.mjs')],
    langs: [
      import('shiki/langs/typescript.mjs'),
      import('shiki/langs/javascript.mjs'),
      import('shiki/langs/tsx.mjs'),
      import('shiki/langs/python.mjs'),
      import('shiki/langs/bash.mjs'),
      import('shiki/langs/json.mjs'),
      import('shiki/langs/css.mjs'),
      import('shiki/langs/html.mjs'),
      import('shiki/langs/sql.mjs'),
      import('shiki/langs/yaml.mjs'),
      import('shiki/langs/vue.mjs'),
      import('shiki/langs/rust.mjs'),
      import('shiki/langs/go.mjs'),
      import('shiki/langs/diff.mjs'),
      import('shiki/langs/markdown.mjs'),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighterPromise;
}

const LANG_ALIASES: Record<string, string> = {
  ts: 'typescript', js: 'javascript', py: 'python', sh: 'bash', shell: 'bash', zsh: 'bash',
  yml: 'yaml', md: 'markdown', jsx: 'tsx',
};

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .slice(0, 80);
}

const LINK_ICON =
  '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

export async function renderMarkdown(md: string): Promise<{ html: string; toc: TocEntry[] }> {
  const highlighter = await getHighlighter();
  const loaded = new Set(highlighter.getLoadedLanguages());
  const toc: TocEntry[] = [];
  const used = new Map<string, number>();

  const uniqueId = (base: string) => {
    const id = base || 'section';
    const n = used.get(id) ?? 0;
    used.set(id, n + 1);
    return n === 0 ? id : `${id}-${n}`;
  };

  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const plain = inner
          .replace(/<[^>]+>/g, '')
          .replace(/&#39;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&');
        const id = uniqueId(slugify(plain));
        const level = Math.min(Math.max(depth, 2), 4);
        if (level <= 3) toc.push({ id, text: plain, depth: level });
        return `<h${level} id="${id}" class="h${level} heading-anchor"><a href="#${id}" aria-label="Link to this heading" class="anchor">${LINK_ICON}</a>${inner}</h${level}>\n`;
      },
      code({ text, lang }: Tokens.Code) {
        const raw = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
        const name = LANG_ALIASES[raw] ?? raw;
        if (name && loaded.has(name)) {
          return highlighter.codeToHtml(text, {
            lang: name,
            themes: { light: 'light-plus', dark: 'one-dark-pro' },
            defaultColor: false,
          });
        }
        return `<pre class="shiki"><code>${escapeHtml(text)}</code></pre>`;
      },
      image({ href, title, text }: Tokens.Image) {
        const caption = title || text;
        const img = `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}" loading="lazy" decoding="async">`;
        return `<figure class="figure">${img}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`;
      },
      paragraph({ tokens }: Tokens.Paragraph) {
        // A paragraph that only contains an image renders as a bare <figure> (block-level).
        if (tokens.length === 1 && tokens[0].type === 'image') return this.parser.parseInline(tokens);
        return `<p>${this.parser.parseInline(tokens)}</p>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const external = /^https?:\/\//.test(href);
        const t = title ? ` title="${escapeHtml(title)}"` : '';
        const ext = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escapeHtml(href)}"${t}${ext}>${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });

  const html = await marked.parse(md);
  return { html, toc };
}
