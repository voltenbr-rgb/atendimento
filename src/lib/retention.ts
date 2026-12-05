/**
 * Política de retenção — fila circular de atendimentos.
 * Mantém no máximo 15 registros por loja e descarta qualquer registro com mais de 60 dias.
 * Executada a cada novo atendimento salvo, mantendo o banco sempre enxuto.
 */
import { and, desc, eq, lt, notInArray, or } from "drizzle-orm";
import { db } from "@/db";
import { atendimento } from "@/db/schema";

export const MAX_ATENDIMENTOS = 15;
export const MAX_DIAS = 60;

/** Retorna a quantidade de registros removidos. */
export async function aplicarRetencao(lojaId: number): Promise<number> {
  const limite = new Date(Date.now() - MAX_DIAS * 86400000);
  const manter = await db
    .select({ id: atendimento.id })
    .from(atendimento)
    .where(and(eq(atendimento.lojaId, lojaId)))
    .orderBy(desc(atendimento.createdAt), desc(atendimento.id))
    .limit(MAX_ATENDIMENTOS);
  const ids = manter.map((m) => m.id);
  const removidos = await db
    .delete(atendimento)
    .where(
      and(
        eq(atendimento.lojaId, lojaId),
        or(lt(atendimento.createdAt, limite), ids.length ? notInArray(atendimento.id, ids) : undefined),
      ),
    )
    .returning({ id: atendimento.id });
  return removidos.length;
}
