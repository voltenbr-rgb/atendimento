/**
 * Armazenamento leve de imagens já comprimidas no navegador.
 * Ficam na tabela `arquivos` do próprio D1 (BLOB); as outras tabelas guardam só a referência /api/files/<nome>.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const NOME_ARQUIVO = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;

function d1() {
  return getCloudflareContext().env.DB;
}

export async function salvarArquivo(nome: string, tipo: string, dados: ArrayBuffer) {
  await d1().prepare("INSERT INTO arquivos (nome, tipo, dados) VALUES (?, ?, ?)").bind(nome, tipo, dados).run();
}

export async function lerArquivo(nome: string): Promise<{ tipo: string; dados: ArrayBuffer } | null> {
  const row = await d1()
    .prepare("SELECT tipo, dados FROM arquivos WHERE nome = ?")
    .bind(nome)
    .first<{ tipo: string; dados: ArrayBuffer | number[] }>();
  if (!row) return null;
  // O D1 pode devolver o BLOB como ArrayBuffer ou como lista de bytes.
  const dados: ArrayBuffer = Array.isArray(row.dados)
    ? (Uint8Array.from(row.dados).buffer as ArrayBuffer)
    : (row.dados as ArrayBuffer);
  return { tipo: row.tipo, dados };
}

/** Remove um arquivo a partir da URL de referência (ignora falhas). */
export async function removerArquivo(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/files/")) return;
  const nome = url.slice("/api/files/".length);
  if (!NOME_ARQUIVO.test(nome)) return;
  await d1().prepare("DELETE FROM arquivos WHERE nome = ?").bind(nome).run().catch(() => undefined);
}
