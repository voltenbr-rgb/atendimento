import { eq, sql } from "drizzle-orm";
import { db, getDb } from "@/db";
import { lojas } from "@/db/schema";
import { HttpError, handle, readJson, requireSupervisor, requireUser, str } from "@/lib/auth";
import { criarLojaPadrao } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Cria uma nova unidade respeitando o limite definido pelo Master. */
export const POST = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const b = await readJson(req);
  const nome = str(b.nome, 120);
  if (nome.length < 2) throw new HttpError(400, "Informe o nome da unidade.");
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(lojas)
    .where(eq(lojas.funerariaId, ctx.funeraria.id));
  if (n >= ctx.funeraria.maxLojas) {
    throw new HttpError(403, `Limite de ${ctx.funeraria.maxLojas} unidade(s) atingido. Solicite ampliação ao administrador.`);
  }
  const loja = await criarLojaPadrao(getDb(), ctx.funeraria.id, nome, { telefone: ctx.funeraria.telefone });
  return Response.json({ loja });
});
