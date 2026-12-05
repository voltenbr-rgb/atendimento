import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { coroas, urnas } from "@/db/schema";
import { HttpError, handle, num, readJson, requireLoja, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Aplica desconto (%) em todos os itens (urnas + coroas) ou em uma urna específica.
 * Percentual 0 remove o desconto.
 */
export const POST = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId, "estoque");
  const pct = num(b.pct, NaN);
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) throw new HttpError(400, "Informe um desconto entre 0 e 100%.");

  if (b.alvo === "urna") {
    const r = await db
      .update(urnas)
      .set({ descontoPct: pct })
      .where(and(eq(urnas.id, num(b.urnaId)), eq(urnas.lojaId, lojaId)))
      .returning({ id: urnas.id });
    if (!r.length) throw new HttpError(404, "Urna não encontrada.");
    return Response.json({ afetados: 1 });
  }
  const a = await db.update(urnas).set({ descontoPct: pct }).where(eq(urnas.lojaId, lojaId)).returning({ id: urnas.id });
  const c = await db.update(coroas).set({ descontoPct: pct }).where(eq(coroas.lojaId, lojaId)).returning({ id: coroas.id });
  return Response.json({ afetados: a.length + c.length });
});
