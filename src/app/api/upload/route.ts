import { HttpError, handle, requireUser } from "@/lib/auth";
import { bucket } from "@/lib/files";

export const dynamic = "force-dynamic";

const MAX_BYTES = 700 * 1024; // imagens já chegam comprimidas (~800px WebP/JPEG)
const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

/** Recebe imagem comprimida no navegador, grava no R2 e devolve apenas a referência (URL). */
export const POST = handle(async (req: Request) => {
  await requireUser(req);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Arquivo não enviado.");
  const ext = EXT[file.type];
  if (!ext) throw new HttpError(400, "Formato inválido. Use WebP, JPEG ou PNG.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "Imagem muito pesada. Reduza o tamanho e tente novamente.");
  const nome = `${crypto.randomUUID()}.${ext}`;
  await bucket().put(nome, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return Response.json({ url: `/api/files/${nome}` });
});
