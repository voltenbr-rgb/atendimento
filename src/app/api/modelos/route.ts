import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { modelosDocumento } from "@/db/schema";
import { HttpError, handle, num, readJson, requireLoja, requireUser, str } from "@/lib/auth";
import { sanitizarModelo, type Modelo } from "@/lib/modelos";

export const dynamic = "force-dynamic";

const MAX_NOVOS = 20;

/** Lista os modelos personalizados da unidade. */
export const GET = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const lojaId = num(new URL(req.url).searchParams.get("lojaId"));
  await requireLoja(ctx, lojaId);
  const rows = await db
    .select()
    .from(modelosDocumento)
    .where(eq(modelosDocumento.lojaId, lojaId))
    .orderBy(asc(modelosDocumento.ordem), asc(modelosDocumento.id));
  return Response.json({ modelos: rows.map((r) => r.dados as Modelo) });
});

/** Cria ou atualiza um modelo (documento existente personalizado ou documento novo). */
export const PUT = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId, "perfil");
  const modelo = sanitizarModelo(b.modelo);
  if (!modelo) throw new HttpError(400, "Modelo inválido.");
  if (!modelo.blocos.length) throw new HttpError(400, "O documento precisa de ao menos um bloco.");

  const [existe] = await db
    .select({ id: modelosDocumento.id })
    .from(modelosDocumento)
    .where(and(eq(modelosDocumento.lojaId, lojaId), eq(modelosDocumento.chave, modelo.chave)))
    .limit(1);

  if (existe) {
    await db
      .update(modelosDocumento)
      .set({ titulo: modelo.titulo, dados: modelo, updatedAt: new Date() })
      .where(eq(modelosDocumento.id, existe.id));
  } else {
    const todos = await db.select({ chave: modelosDocumento.chave }).from(modelosDocumento).where(eq(modelosDocumento.lojaId, lojaId));
    if (modelo.chave.startsWith("doc_") && todos.filter((t) => t.chave.startsWith("doc_")).length >= MAX_NOVOS)
      throw new HttpError(400, `Limite de ${MAX_NOVOS} documentos novos por unidade.`);
    await db.insert(modelosDocumento).values({ lojaId, chave: modelo.chave, titulo: modelo.titulo, dados: modelo, ordem: todos.length });
  }
  return Response.json({ modelo });
});

/** Remove o modelo: documento novo é excluído; documento existente volta ao padrão. */
export const DELETE = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const u = new URL(req.url);
  const lojaId = num(u.searchParams.get("lojaId"));
  await requireLoja(ctx, lojaId, "perfil");
  const chave = str(u.searchParams.get("chave"), 40);
  await db.delete(modelosDocumento).where(and(eq(modelosDocumento.lojaId, lojaId), eq(modelosDocumento.chave, chave)));
  return Response.json({ ok: true });
});
