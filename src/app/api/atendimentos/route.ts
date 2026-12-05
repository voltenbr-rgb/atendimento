import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { atendimento, lojas } from "@/db/schema";
import { HttpError, handle, num, readJson, requireLoja, requireUser } from "@/lib/auth";
import { sanitizarDados } from "@/lib/sanitize";
import { MAX_ATENDIMENTOS, MAX_DIAS, aplicarRetencao } from "@/lib/retention";

export const dynamic = "force-dynamic";

/** Lista os atendimentos retidos da unidade (máx. 15 / 60 dias). */
export const GET = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const lojaId = num(new URL(req.url).searchParams.get("lojaId"));
  await requireLoja(ctx, lojaId);
  const rows = await db
    .select({
      id: atendimento.id,
      numero: atendimento.numero,
      titularNome: atendimento.titularNome,
      falecidoNome: atendimento.falecidoNome,
      createdAt: atendimento.createdAt,
      updatedAt: atendimento.updatedAt,
    })
    .from(atendimento)
    .where(eq(atendimento.lojaId, lojaId))
    .orderBy(desc(atendimento.createdAt), desc(atendimento.id))
    .limit(MAX_ATENDIMENTOS);
  return Response.json({ atendimentos: rows, limite: MAX_ATENDIMENTOS, dias: MAX_DIAS });
});

/** Salva novo atendimento e roda a rotação automática (fila circular). */
export const POST = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId);
  const dados = sanitizarDados(b.dados);
  if (!dados.campos.data) throw new HttpError(400, "Informe a data do atendimento.");

  const [seq] = await db
    .update(lojas)
    .set({ atendimentoSeq: sql`${lojas.atendimentoSeq} + 1` })
    .where(eq(lojas.id, lojaId))
    .returning({ n: lojas.atendimentoSeq });

  const [novo] = await db
    .insert(atendimento)
    .values({
      lojaId,
      numero: seq.n,
      titularNome: (dados.campos.titular_nome ?? "").slice(0, 120),
      falecidoNome: (dados.campos.falecido_nome ?? "").slice(0, 120),
      dados,
    })
    .returning({ id: atendimento.id, numero: atendimento.numero });

  const removidos = await aplicarRetencao(lojaId);
  return Response.json({ id: novo.id, numero: novo.numero, removidos });
});
