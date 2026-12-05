import fs from "node:fs/promises";
import path from "node:path";
import { NOME_ARQUIVO, UPLOAD_DIR } from "@/lib/files";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Serve imagens otimizadas com cache longo (nomes únicos, imutáveis). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!NOME_ARQUIVO.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": MIME[name.split(".")[1]] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
