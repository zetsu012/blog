// Write-side helpers shared by the post API routes.
import { env } from './env';
import { renderMarkdown, slugify } from './markdown';

export interface PostInput {
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  cover_image: string | null;
  category_id: number | null;
  featured: boolean;
  status: 'draft' | 'published';
  published_at: string | null;
}

export function parsePostInput(body: Record<string, unknown>): PostInput | { error: string } {
  const title = String(body.title ?? '').trim();
  if (!title) return { error: 'Title is required' };
  const slug = slugify(String(body.slug ?? '') || title);
  if (!slug) return { error: 'Slug is invalid' };
  const status = body.status === 'published' ? 'published' : 'draft';
  const cat = Number(body.category_id);
  const cover = String(body.cover_image ?? '').trim();
  const pub = String(body.published_at ?? '').trim();
  let published_at: string | null = null;
  if (pub) {
    const d = new Date(pub);
    if (Number.isNaN(d.getTime())) return { error: 'Invalid publish date' };
    published_at = d.toISOString();
  }
  return {
    title: title.slice(0, 300),
    slug,
    excerpt: String(body.excerpt ?? '').trim().slice(0, 500),
    content_md: String(body.content_md ?? ''),
    cover_image: cover || null,
    category_id: Number.isInteger(cat) && cat > 0 ? cat : null,
    featured: Boolean(body.featured),
    status,
    published_at,
  };
}

export async function savePost(input: PostInput, id?: number): Promise<{ id: number } | { error: string; status: number }> {
  const { html, toc } = await renderMarkdown(input.content_md);
  const now = new Date().toISOString();
  // First publish stamps the date unless one was given explicitly.
  const publishedAt = input.status === 'published' ? (input.published_at ?? now) : input.published_at;

  const clash = await env.DB.prepare('SELECT id FROM posts WHERE slug = ? AND id IS NOT ?')
    .bind(input.slug, id ?? null)
    .first<{ id: number }>();
  if (clash) return { error: `Slug "${input.slug}" is already used by another post`, status: 409 };

  const vals = [
    input.slug, input.title, input.excerpt, input.content_md, html, JSON.stringify(toc),
    input.cover_image, input.category_id, input.featured ? 1 : 0, input.status, publishedAt, now,
  ];
  if (id === undefined) {
    const row = await env.DB.prepare(
      `INSERT INTO posts (slug, title, excerpt, content_md, content_html, toc_json, cover_image, category_id, featured, status, published_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
      .bind(...vals)
      .first<{ id: number }>();
    return { id: row!.id };
  }
  const res = await env.DB.prepare(
    `UPDATE posts SET slug = ?, title = ?, excerpt = ?, content_md = ?, content_html = ?, toc_json = ?, cover_image = ?,
       category_id = ?, featured = ?, status = ?, published_at = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(...vals, id)
    .run();
  if (!res.meta.changes) return { error: 'Post not found', status: 404 };
  return { id };
}
