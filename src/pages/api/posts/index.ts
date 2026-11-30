import type { APIRoute } from 'astro';
import { parsePostInput, savePost } from '../../../lib/posts';

export const POST: APIRoute = async ({ request }) => {
  const input = parsePostInput(await request.json());
  if ('error' in input) return Response.json(input, { status: 400 });
  const res = await savePost(input);
  if ('error' in res) return Response.json({ error: res.error }, { status: res.status });
  return Response.json(res, { status: 201 });
};
