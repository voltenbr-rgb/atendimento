import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { lojas, usuarios } from "@/db/schema";
import type { Permissoes } from "@/db/schema";
import { HttpError, handle, hashSenha, num, readJson, requireSupervisor, requireUser, somenteDigitos, str } from "@/lib/auth";

export const dynamic = "force-dynamic";

function limpar(u: typeof usuarios.$inferSelect) {
  const { senhaHash: _omit, ...resto } = u;
  void _omit;
  return resto;
}

/** Normaliza lojaIds garantindo que pertencem ao assinante. */
async function lojasValidas(funerariaId: number, ids: unknown): Promise<number[]> {
  const lista = Array.isArray(ids) ? ids.map((i) => Math.floor(num(i))).filter(Boolean) : [];
  if (!lista.length) return [];
  const rows = await db
    .select({ id: lojas.id })
    .from(lojas)
    .where(and(eq(lojas.funerariaId, funerariaId), inArray(lojas.id, lista)));
  return rows.map((r) => r.id);
}

function permissoes(p: unknown): Permissoes {
  const o = (p ?? {}) as Partial<Permissoes>;
  return { estoque: !!o.estoque, pagina: !!o.pagina, perfil: !!o.perfil };
}

export const GET = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const rows = await db.select().from(usuarios).where(eq(usuarios.funerariaId, ctx.funeraria.id)).orderBy(asc(usuarios.id));
  return Response.json({ usuarios: rows.map(limpar) });
});

export const POST = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const b = await readJson(req);
  const nome = str(b.nome, 100);
  const telefone = somenteDigitos(b.telefone);
  const senha = String(b.senha ?? "");
  if (nome.length < 2) throw new HttpError(400, "Informe o nome do usuário.");
  if (telefone.length < 10) throw new HttpError(400, "Informe um telefone válido com DDD.");
  if (senha.length < 4) throw new HttpError(400, "Senha com no mínimo 4 caracteres.");
  const [existe] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefone, telefone)).limit(1);
  if (existe) throw new HttpError(409, "Já existe um usuário com este telefone.");
  const [u] = await db
    .insert(usuarios)
    .values({
      funerariaId: ctx.funeraria.id,
      nome,
      telefone,
      senhaHash: hashSenha(senha),
      role: b.role === "supervisor" ? "supervisor" : "atendente",
      lojaIds: await lojasValidas(ctx.funeraria.id, b.lojaIds),
      permissoes: permissoes(b.permissoes),
    })
    .returning();
  return Response.json({ usuario: limpar(u) });
});

export const PATCH = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const b = await readJson(req);
  const id = num(b.id);
  const [alvo] = await db
    .select()
    .from(usuarios)
    .where(and(eq(usuarios.id, id), eq(usuarios.funerariaId, ctx.funeraria.id)))
    .limit(1);
  if (!alvo) throw new HttpError(404, "Usuário não encontrado.");

  const set: Partial<typeof usuarios.$inferInsert> = {};
  if (b.nome !== undefined) set.nome = str(b.nome, 100);
  if (b.telefone !== undefined) {
    const tel = somenteDigitos(b.telefone);
    if (tel.length < 10) throw new HttpError(400, "Telefone inválido.");
    if (tel !== alvo.telefone) {
      const [dup] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefone, tel)).limit(1);
      if (dup) throw new HttpError(409, "Telefone já em uso.");
    }
    set.telefone = tel;
  }
  if (b.senha) {
    if (String(b.senha).length < 4) throw new HttpError(400, "Senha com no mínimo 4 caracteres.");
    set.senhaHash = hashSenha(String(b.senha));
  }
  if (b.role !== undefined) set.role = b.role === "supervisor" ? "supervisor" : "atendente";
  if (b.lojaIds !== undefined) set.lojaIds = await lojasValidas(ctx.funeraria.id, b.lojaIds);
  if (b.permissoes !== undefined) set.permissoes = permissoes(b.permissoes);
  if (b.ativo !== undefined) set.ativo = !!b.ativo;
  if (alvo.id === ctx.usuario.id && (set.role === "atendente" || set.ativo === false)) {
    throw new HttpError(400, "Você não pode remover seu próprio acesso de supervisor.");
  }
  const [u] = await db.update(usuarios).set(set).where(eq(usuarios.id, alvo.id)).returning();
  return Response.json({ usuario: limpar(u) });
});

export const DELETE = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  requireSupervisor(ctx);
  const id = num(new URL(req.url).searchParams.get("id"));
  if (id === ctx.usuario.id) throw new HttpError(400, "Você não pode excluir seu próprio usuário.");
  await db.delete(usuarios).where(and(eq(usuarios.id, id), eq(usuarios.funerariaId, ctx.funeraria.id)));
  return Response.json({ ok: true });
});
