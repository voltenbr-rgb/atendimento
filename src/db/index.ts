/**
 * Conexão com o Cloudflare D1 (binding "DB" definido no wrangler.jsonc).
 * O binding só existe dentro de uma requisição, então o `db` é resolvido sob demanda.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "./schema";

export type DB = DrizzleD1Database<typeof schema>;

const cache = new WeakMap<object, DB>();

export function getDb(): DB {
  const { env } = getCloudflareContext();
  let db = cache.get(env.DB);
  if (!db) {
    db = drizzle(env.DB, { schema });
    cache.set(env.DB, db);
  }
  return db;
}

/** Atalho usado pelas rotas: `db.select()...` sempre aponta para o D1 da requisição atual. */
export const db: DB = new Proxy({} as DB, {
  get(_alvo, prop) {
    const real = getDb();
    const valor = Reflect.get(real, prop, real);
    return typeof valor === "function" ? valor.bind(real) : valor;
  },
});
