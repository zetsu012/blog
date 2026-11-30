import type { APIRoute } from 'astro';
import { env } from '../../../lib/env';
import { parsePostInput, savePost } from '../../../lib/posts';

function parseId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export const PUT: APIRoute = async ({ params, request }) => {
  const id = parseId(params.id);
  if (!id) return Response.json({ error: 'Bad id' }, { status: 400 });
  const input = parsePostInput(await request.json());
  if ('error' in input) return Response.json(input, { status: 400 });
  const res = await savePost(input, id);
  if ('error' in res) return Response.json({ error: res.error }, { status: res.status });
  return Response.json(res);
};

export const DELETE: APIRoute = async ({ params }) => {
  const id = parseId(params.id);
  if (!id) return Response.json({ error: 'Bad id' }, { status: 400 });
  await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
};
