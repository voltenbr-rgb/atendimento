import { NOME_ARQUIVO, bucket } from "@/lib/files";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Serve imagens do R2 com cache longo (nomes únicos, imutáveis). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!NOME_ARQUIVO.test(name)) return new Response("Not found", { status: 404 });
  const obj = await bucket().get(name);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(await obj.arrayBuffer(), {
    headers: {
      "Content-Type": MIME[name.split(".")[1]] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
