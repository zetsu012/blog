import type { APIRoute } from 'astro';
import { env } from '../../lib/env';
import { slugify } from '../../lib/markdown';

export const POST: APIRoute = async ({ request }) => {
  const body = (await request.json()) as { name?: string; sort_order?: number };
  const name = String(body.name ?? '').trim().slice(0, 80);
  const slug = slugify(name);
  if (!name || !slug) return Response.json({ error: 'Name is required' }, { status: 400 });
  try {
    const row = await env.DB.prepare('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?) RETURNING id')
      .bind(name, slug, Number(body.sort_order) || 0)
      .first<{ id: number }>();
    return Response.json({ id: row!.id, name, slug }, { status: 201 });
  } catch {
    return Response.json({ error: 'A category with that name already exists' }, { status: 409 });
  }
};

export const DELETE: APIRoute = async ({ url }) => {
  const id = Number(url.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'Bad id' }, { status: 400 });
  await env.DB.prepare('UPDATE posts SET category_id = NULL WHERE category_id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
