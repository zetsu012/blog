import type { APIRoute } from 'astro';
import { renderMarkdown } from '../../lib/markdown';

export const POST: APIRoute = async ({ request }) => {
  const { content_md } = (await request.json()) as { content_md?: string };
  return Response.json(await renderMarkdown(String(content_md ?? '')));
};
