/** Bindings do Worker (ver wrangler.jsonc). */
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    ARQUIVOS: R2Bucket;
  }
}

export {};
