import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { HttpError, handle, requireUser } from "@/lib/auth";
import { UPLOAD_DIR } from "@/lib/files";

export const dynamic = "force-dynamic";

const MAX_BYTES = 700 * 1024; // imagens já chegam comprimidas (~800px WebP/JPEG)
const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

/** Recebe imagem comprimida no navegador e devolve apenas a referência (URL). */
export const POST = handle(async (req: Request) => {
  await requireUser(req);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Arquivo não enviado.");
  const ext = EXT[file.type];
  if (!ext) throw new HttpError(400, "Formato inválido. Use WebP, JPEG ou PNG.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "Imagem muito pesada. Reduza o tamanho e tente novamente.");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const nome = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, nome), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/api/files/${nome}` });
});
