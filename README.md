# blog

A personal blog styled after [zed.dev/blog](https://zed.dev/blog), with a private admin for writing posts. Everything runs on Cloudflare's free tier.

| Layer | Choice |
|---|---|
| Framework (frontend + backend) | Astro 7, server output, `@astrojs/cloudflare` (one Worker serves pages, API and static assets) |
| Styling | Tailwind CSS v4 with Zed's design tokens (`src/styles/global.css`) |
| Database | Cloudflare D1 (SQLite) |
| Images | Cloudflare R2, served from `/media/*` |
| Auth | Single admin: PBKDF2 password hash (secret) + HMAC-signed HttpOnly cookie |
| Markdown | `marked` + Shiki (dual light/dark themes), rendered on save |

Fonts (all SIL OFL, self-hosted in `public/fonts`): iA Writer Quattro S (body), IBM Plex Serif (headings), Lilex (mono labels), IBM Plex Sans (nav).

## Routes

- Public: `/blog`, `/blog/featured`, `/blog/category/:slug`, `/blog/:slug`, `/rss.xml`, `/media/*`
- Admin (login required): `/admin/login`, `/admin`, `/admin/posts/new`, `/admin/posts/:id`
- The editor has a live preview. Paste or drag-drop images to upload them to R2. Press `Ctrl/Cmd+S` to save. Press `T` anywhere to toggle the theme.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars
npm run hash-password -- "choose-a-password"   # paste output into ADMIN_PASSWORD_HASH in .dev.vars
# and set SESSION_SECRET in .dev.vars to 32+ random chars, e.g. `openssl rand -hex 32`
npm run db:migrate:local
npm run dev                                    # http://localhost:4321/admin/login
```

## Deploy (free)

1. Create the resources (R2 needs a payment method on file; usage within the free tier is $0):
   ```bash
   npx wrangler login
   npx wrangler d1 create blog-db          # copy database_id into wrangler.jsonc
   npx wrangler r2 bucket create blog-media
   npm run db:migrate:remote
   ```
2. Set the secrets:
   ```bash
   npx wrangler secret put ADMIN_PASSWORD_HASH   # value from npm run hash-password
   npx wrangler secret put SESSION_SECRET        # openssl rand -hex 32
   ```
3. Deploy: `npm run build && npx wrangler deploy --config dist/server/wrangler.json`.
   Or connect this GitHub repo in **Cloudflare dashboard → Workers & Pages → Create → Import a repository**, with build command `npm run build` and deploy command `npx wrangler deploy --config dist/server/wrangler.json`. Every push to `main` then redeploys.
4. Edit `vars` in `wrangler.jsonc` (author name, avatar, URLs) and `site` in `astro.config.mjs`.

Note: the current Astro Cloudflare adapter targets **Workers with static assets**, Cloudflare's successor to Pages. It is free and works the same way: git-connected builds and a `*.workers.dev` URL or a custom domain.
