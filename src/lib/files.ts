/**
 * Armazenamento leve de imagens já comprimidas no navegador.
 * O banco guarda apenas a referência (/api/files/<nome>); o arquivo fica no R2 (binding "ARQUIVOS").
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const NOME_ARQUIVO = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;

export function bucket() {
  return getCloudflareContext().env.ARQUIVOS;
}

/** Remove um arquivo de upload a partir da URL de referência (ignora falhas). */
export async function removerArquivo(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/files/")) return;
  const nome = url.slice("/api/files/".length);
  if (!NOME_ARQUIVO.test(nome)) return;
  await bucket().delete(nome).catch(() => undefined);
}
