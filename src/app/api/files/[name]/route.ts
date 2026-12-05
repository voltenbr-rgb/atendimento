import { NOME_ARQUIVO, lerArquivo } from "@/lib/files";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Serve imagens do D1 com cache longo (nomes únicos, imutáveis). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!NOME_ARQUIVO.test(name)) return new Response("Not found", { status: 404 });
  const arq = await lerArquivo(name);
  if (!arq) return new Response("Not found", { status: 404 });
  return new Response(arq.dados, {
    headers: {
      "Content-Type": arq.tipo || MIME[name.split(".")[1]] || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
