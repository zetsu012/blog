import type { APIRoute } from 'astro';
import { env } from '../../lib/env';

const ALLOWED: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};
const MAX_BYTES = 10 * 1024 * 1024;

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'No file' }, { status: 400 });
  const ext = ALLOWED[file.type];
  if (!ext) return Response.json({ error: `Unsupported type ${file.type}` }, { status: 415 });
  if (file.size > MAX_BYTES) return Response.json({ error: 'File larger than 10 MB' }, { status: 413 });

  const d = new Date();
  const key = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
  });
  await env.DB.prepare('INSERT INTO media (r2_key, filename, mime, size) VALUES (?, ?, ?, ?)')
    .bind(key, file.name.slice(0, 200), file.type, file.size)
    .run();
  return Response.json({ url: `/media/${key}`, key, filename: file.name }, { status: 201 });
};
