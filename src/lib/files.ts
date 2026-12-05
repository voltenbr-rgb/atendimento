/**
 * Armazenamento leve de imagens já comprimidas no navegador.
 * O banco guarda apenas a referência (/api/files/<nome>); o arquivo fica em disco.
 */
import fs from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
export const NOME_ARQUIVO = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;

/** Remove um arquivo de upload a partir da URL de referência (ignora falhas). */
export async function removerArquivo(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/files/")) return;
  const nome = url.slice("/api/files/".length);
  if (!NOME_ARQUIVO.test(nome)) return;
  await fs.unlink(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, nome)).catch(() => undefined);
}
