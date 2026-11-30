import { env } from './env';
import type { TocEntry } from './markdown';

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

export interface PostRow {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content_md: string;
  content_html: string;
  toc_json: string;
  cover_image: string | null;
  category_id: number | null;
  featured: number;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category_name?: string | null;
  category_slug?: string | null;
}

export type PostSummary = Omit<PostRow, 'content_md' | 'content_html' | 'toc_json'>;

const SUMMARY_COLS = `p.id, p.slug, p.title, p.excerpt, p.cover_image, p.category_id, p.featured, p.status,
  p.published_at, p.created_at, p.updated_at, c.name AS category_name, c.slug AS category_slug`;

export async function listCategories(): Promise<Category[]> {
  const { results } = await env.DB.prepare('SELECT * FROM categories ORDER BY sort_order, name').all<Category>();
  return results;
}

export async function listPublishedPosts(opts: { categorySlug?: string; featured?: boolean } = {}): Promise<PostSummary[]> {
  const where = ["p.status = 'published'"];
  const binds: unknown[] = [];
  if (opts.categorySlug) {
    where.push('c.slug = ?');
    binds.push(opts.categorySlug);
  }
  if (opts.featured) where.push('p.featured = 1');
  const { results } = await env.DB.prepare(
    `SELECT ${SUMMARY_COLS} FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where.join(' AND ')} ORDER BY p.published_at DESC`,
  )
    .bind(...binds)
    .all<PostSummary>();
  return results;
}

export async function listAllPosts(): Promise<PostSummary[]> {
  const { results } = await env.DB.prepare(
    `SELECT ${SUMMARY_COLS} FROM posts p LEFT JOIN categories c ON c.id = p.category_id
     ORDER BY COALESCE(p.published_at, p.updated_at) DESC`,
  ).all<PostSummary>();
  return results;
}

export async function getPublishedPostBySlug(slug: string): Promise<PostRow | null> {
  return env.DB.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM posts p
     LEFT JOIN categories c ON c.id = p.category_id WHERE p.slug = ? AND p.status = 'published'`,
  )
    .bind(slug)
    .first<PostRow>();
}

export async function getPostById(id: number): Promise<PostRow | null> {
  return env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first<PostRow>();
}

export function parseToc(json: string): TocEntry[] {
  try {
    return JSON.parse(json) as TocEntry[];
  } catch {
    return [];
  }
}

export function author() {
  return {
    name: env.AUTHOR_NAME || 'Author',
    avatar: env.AUTHOR_AVATAR || '',
    url: env.AUTHOR_URL || '#',
  };
}
