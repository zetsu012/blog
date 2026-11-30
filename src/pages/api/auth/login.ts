import type { APIRoute } from 'astro';
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  checkRateLimit,
  clearFailedLogins,
  createSessionToken,
  recordFailedLogin,
  verifyPassword,
} from '../../../lib/auth';
import { env } from '../../../lib/env';

export const POST: APIRoute = async ({ request, cookies, redirect, url }) => {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  if (!(await checkRateLimit(ip))) return redirect('/admin/login?error=locked', 303);

  const form = await request.formData();
  const password = String(form.get('password') ?? '');
  const ok = password.length > 0 && (await verifyPassword(password, env.ADMIN_PASSWORD_HASH));
  if (!ok) {
    await recordFailedLogin(ip);
    return redirect('/admin/login?error=invalid', 303);
  }
  await clearFailedLogins(ip);
  cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return redirect('/admin', 303);
};
