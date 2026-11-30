import type { APIRoute } from 'astro';
import { listPublishedPosts } from '../lib/db';
import { env } from '../lib/env';
import { escapeHtml } from '../lib/markdown';

export const GET: APIRoute = async ({ url }) => {
  const posts = await listPublishedPosts();
  const origin = url.origin;
  const items = posts
    .slice(0, 50)
    .map(
      (p) => `<item>
  <title>${escapeHtml(p.title)}</title>
  <link>${origin}/blog/${p.slug}</link>
  <guid>${origin}/blog/${p.slug}</guid>
  <pubDate>${new Date(p.published_at ?? p.created_at).toUTCString()}</pubDate>
  <description>${escapeHtml(p.excerpt)}</description>
</item>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${escapeHtml(env.SITE_TITLE || 'Blog')}</title>
<link>${origin}/blog</link>
<description>${escapeHtml(env.SITE_TITLE || 'Blog')}</description>
${items}
</channel></rss>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
};
