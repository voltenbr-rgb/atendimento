import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { atendimento, funerarias, lojas, usuarios } from "@/db/schema";
import { HttpError, diasRestantes, handle, num, readJson, requireMaster, statusEfetivo } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Lista todos os assinantes com status efetivo e contagens. */
export const GET = handle(async (req: Request) => {
  requireMaster(req);
  const rows = await db.select().from(funerarias).orderBy(sql`${funerarias.createdAt} desc`);
  const qtdLojas = await db
    .select({ id: lojas.funerariaId, n: sql<number>`count(*)::int` })
    .from(lojas)
    .groupBy(lojas.funerariaId);
  const qtdUsers = await db
    .select({ id: usuarios.funerariaId, n: sql<number>`count(*)::int` })
    .from(usuarios)
    .groupBy(usuarios.funerariaId);
  const qtdAtend = await db
    .select({ id: lojas.funerariaId, n: sql<number>`count(${atendimento.id})::int` })
    .from(atendimento)
    .innerJoin(lojas, eq(lojas.id, atendimento.lojaId))
    .groupBy(lojas.funerariaId);
  const mapa = (arr: { id: number; n: number }[]) => new Map(arr.map((a) => [a.id, a.n]));
  const ml = mapa(qtdLojas);
  const mu = mapa(qtdUsers);
  const ma = mapa(qtdAtend);
  return Response.json({
    funerarias: rows.map((f) => ({
      ...f,
      statusEfetivo: statusEfetivo(f),
      diasRestantes: diasRestantes(f),
      lojasCriadas: ml.get(f.id) ?? 0,
      usuarios: mu.get(f.id) ?? 0,
      atendimentos: ma.get(f.id) ?? 0,
    })),
  });
});

/** Ações manuais: ativar, renovar, bloquear, desbloquear, teste, limite de lojas. */
export const PATCH = handle(async (req: Request) => {
  requireMaster(req);
  const b = await readJson(req);
  const id = num(b.id);
  const [f] = await db.select().from(funerarias).where(eq(funerarias.id, id)).limit(1);
  if (!f) throw new HttpError(404, "Assinante não encontrado.");
  const dias = Math.max(1, Math.min(3650, num(b.dias, 30)));
  const acao = String(b.acao ?? "");
  const DIA = 86400000;

  const set: Partial<typeof funerarias.$inferInsert> = {};
  if (acao === "ativar" || acao === "renovar") {
    const base = f.validoAte && f.validoAte > new Date() ? f.validoAte.getTime() : Date.now();
    set.status = "ativo";
    set.validoAte = new Date(base + dias * DIA);
  } else if (acao === "bloquear") {
    set.status = "bloqueado";
  } else if (acao === "desbloquear") {
    set.status = f.validoAte ? "ativo" : "teste";
  } else if (acao === "teste") {
    set.status = "teste";
    set.trialEndsAt = new Date(Date.now() + dias * DIA);
  } else if (acao === "limite") {
    set.maxLojas = Math.max(1, Math.min(500, Math.floor(num(b.maxLojas, 1))));
  } else {
    throw new HttpError(400, "Ação inválida.");
  }
  await db.update(funerarias).set(set).where(eq(funerarias.id, id));
  return Response.json({ ok: true });
});

export const DELETE = handle(async (req: Request) => {
  requireMaster(req);
  const id = num(new URL(req.url).searchParams.get("id"));
  await db.delete(funerarias).where(eq(funerarias.id, id));
  return Response.json({ ok: true });
});
