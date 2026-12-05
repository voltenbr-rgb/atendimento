import { defineConfig } from "drizzle-kit";

/** Usado só para gerar novas migrações a partir do schema: `npx drizzle-kit generate`. */
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./migrations",
});
