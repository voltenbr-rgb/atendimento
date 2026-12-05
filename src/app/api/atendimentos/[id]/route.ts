import { eq } from "drizzle-orm";
import { db } from "@/db";
import { atendimento } from "@/db/schema";
import { HttpError, handle, readJson, requireLoja, requireUser } from "@/lib/auth";
import { sanitizarDados } from "@/lib/sanitize";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };

async function carregar(req: Request, id: string) {
  const ctx = await requireUser(req);
  const [row] = await db.select().from(atendimento).where(eq(atendimento.id, Number(id))).limit(1);
  if (!row) throw new HttpError(404, "Atendimento não encontrado (pode ter sido removido pela retenção).");
  await requireLoja(ctx, row.lojaId);
  return row;
}

export const GET = handle(async (req: Request, { params }: P) => {
  const row = await carregar(req, (await params).id);
  return Response.json({ atendimento: row });
});

export const PUT = handle(async (req: Request, { params }: P) => {
  const row = await carregar(req, (await params).id);
  const b = await readJson(req);
  const dados = sanitizarDados(b.dados);
  await db
    .update(atendimento)
    .set({
      dados,
      titularNome: (dados.campos.titular_nome ?? "").slice(0, 120),
      falecidoNome: (dados.campos.falecido_nome ?? "").slice(0, 120),
      updatedAt: new Date(),
    })
    .where(eq(atendimento.id, row.id));
  return Response.json({ ok: true });
});

export const DELETE = handle(async (req: Request, { params }: P) => {
  const row = await carregar(req, (await params).id);
  await db.delete(atendimento).where(eq(atendimento.id, row.id));
  return Response.json({ ok: true });
});
