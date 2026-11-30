import { defineMiddleware } from 'astro:middleware';
import { SESSION_COOKIE, verifySessionToken } from './lib/auth';

const PUBLIC_API = new Set(['/api/auth/login']);

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  ctx.locals.isAdmin = await verifySessionToken(ctx.cookies.get(SESSION_COOKIE)?.value);

  const isAdminPage = pathname.startsWith('/admin') && pathname !== '/admin/login';
  const isApi = pathname.startsWith('/api/') && !PUBLIC_API.has(pathname);

  // CSRF defence in depth (cookie is also SameSite=Strict): mutating API calls must be same-origin.
  if (isApi || pathname === '/api/auth/login') {
    if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
      const origin = ctx.request.headers.get('origin');
      if (origin !== ctx.url.origin) return Response.json({ error: 'Bad origin' }, { status: 403 });
    }
  }

  if (!ctx.locals.isAdmin) {
    if (isAdminPage) return ctx.redirect('/admin/login');
    if (isApi) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const res = await next();
  if (isAdminPage || isApi) res.headers.set('Cache-Control', 'no-store');
  return res;
});
