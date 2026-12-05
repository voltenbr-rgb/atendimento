import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { urnas } from "@/db/schema";
import { HttpError, handle, num, readJson, requireLoja, requireUser, str } from "@/lib/auth";
import { removerArquivo } from "@/lib/files";

export const dynamic = "force-dynamic";

/** Cadastra urna. */
export const POST = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId, "estoque");
  const nome = str(b.nome, 120);
  if (!nome) throw new HttpError(400, "Informe o nome/modelo da urna.");
  const [u] = await db
    .insert(urnas)
    .values({
      lojaId,
      nome,
      valor: Math.max(0, num(b.valor)),
      descricao: str(b.descricao, 2000),
      fotoUrl: str(b.fotoUrl, 300),
      quantidade: Math.max(0, Math.floor(num(b.quantidade))),
    })
    .returning();
  return Response.json({ urna: u });
});

/** Edita urna (inclui ajuste rápido de quantidade). */
export const PATCH = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const [atual] = await db.select().from(urnas).where(eq(urnas.id, num(b.id))).limit(1);
  if (!atual) throw new HttpError(404, "Urna não encontrada.");
  await requireLoja(ctx, atual.lojaId, "estoque");
  const set: Partial<typeof urnas.$inferInsert> = {};
  if (b.nome !== undefined) set.nome = str(b.nome, 120);
  if (b.valor !== undefined) set.valor = Math.max(0, num(b.valor));
  if (b.descricao !== undefined) set.descricao = str(b.descricao, 2000);
  if (b.quantidade !== undefined) set.quantidade = Math.max(0, Math.floor(num(b.quantidade)));
  if (b.descontoPct !== undefined) set.descontoPct = Math.min(100, Math.max(0, num(b.descontoPct)));
  if (b.fotoUrl !== undefined) {
    const nova = str(b.fotoUrl, 300);
    if (nova !== atual.fotoUrl) await removerArquivo(atual.fotoUrl);
    set.fotoUrl = nova;
  }
  const [u] = await db.update(urnas).set(set).where(eq(urnas.id, atual.id)).returning();
  return Response.json({ urna: u });
});

export const DELETE = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const id = num(new URL(req.url).searchParams.get("id"));
  const [atual] = await db.select().from(urnas).where(eq(urnas.id, id)).limit(1);
  if (!atual) return Response.json({ ok: true });
  await requireLoja(ctx, atual.lojaId, "estoque");
  await removerArquivo(atual.fotoUrl);
  await db.delete(urnas).where(and(eq(urnas.id, id)));
  return Response.json({ ok: true });
});
