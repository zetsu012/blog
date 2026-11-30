/// <reference types="astro/client" />

interface BlogEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  AUTHOR_NAME: string;
  AUTHOR_AVATAR: string;
  AUTHOR_URL: string;
  SITE_TITLE: string;
}

declare namespace App {
  interface Locals {
    isAdmin: boolean;
  }
}
