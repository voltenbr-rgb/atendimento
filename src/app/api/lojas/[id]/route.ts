import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { lojas } from "@/db/schema";
import { HttpError, handle, readJson, requireLoja, requireSupervisor, requireUser, str } from "@/lib/auth";
import { removerArquivo } from "@/lib/files";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ id: string }> };

/** Atualiza o perfil/dados institucionais da unidade. */
export const PATCH = handle(async (req: Request, { params }: P) => {
  const { id } = await params;
  const ctx = await requireUser(req);
  const loja = await requireLoja(ctx, Number(id), "perfil");
  const b = await readJson(req);
  const set: Partial<typeof lojas.$inferInsert> = {};
  const campos = ["nome", "nomeFantasia", "razaoSocial", "cnpj", "telefone", "whatsapp", "endereco", "cidade"] as const;
  for (const c of campos) if (b[c] !== undefined) set[c] = str(b[c], 200);
  if (b.logoUrl !== undefined) {
    const nova = str(b.logoUrl, 300);
    if (nova !== loja.logoUrl) await removerArquivo(loja.logoUrl);
    set.logoUrl = nova;
  }
  if (set.nome !== undefined && set.nome.length < 2) throw new HttpError(400, "Nome da unidade inválido.");
  const [atualizada] = await db.update(lojas).set(set).where(eq(lojas.id, loja.id)).returning();
  return Response.json({ loja: atualizada });
});

export const DELETE = handle(async (req: Request, { params }: P) => {
  const { id } = await params;
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const loja = await requireLoja(ctx, Number(id));
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(lojas)
    .where(eq(lojas.funerariaId, ctx.funeraria.id));
  if (n <= 1) throw new HttpError(400, "A empresa precisa ter ao menos uma unidade.");
  await db.delete(lojas).where(eq(lojas.id, loja.id));
  return Response.json({ ok: true });
});
