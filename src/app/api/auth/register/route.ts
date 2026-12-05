import { eq } from "drizzle-orm";
import { db, getDb } from "@/db";
import { funerarias, usuarios } from "@/db/schema";
import { HttpError, handle, hashSenha, readJson, signToken, somenteDigitos, str } from "@/lib/auth";
import { criarLojaPadrao } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Cadastro de teste gratuito (30 dias): cria assinante + primeira unidade + supervisor. */
export const POST = handle(async (req: Request) => {
  const b = await readJson(req);
  const empresa = str(b.empresa, 120);
  const responsavel = str(b.responsavel, 120);
  const telefone = somenteDigitos(b.telefone);
  const email = str(b.email, 120);
  const senha = String(b.senha ?? "");
  if (empresa.length < 2) throw new HttpError(400, "Informe o nome da funerária.");
  if (responsavel.length < 2) throw new HttpError(400, "Informe o nome do responsável.");
  if (telefone.length < 10) throw new HttpError(400, "Informe um telefone válido com DDD.");
  if (senha.length < 4) throw new HttpError(400, "A senha deve ter pelo menos 4 caracteres.");

  const [existe] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefone, telefone)).limit(1);
  if (existe) throw new HttpError(409, "Este telefone já está cadastrado. Faça login.");

  // O D1 não tem transações interativas: se algo falhar após criar o assinante,
  // apagamos o assinante (lojas, usuários e demais dados saem em cascata).
  const [f] = await db
    .insert(funerarias)
    .values({
      nome: empresa,
      responsavel,
      telefone,
      email,
      status: "teste",
      trialEndsAt: new Date(Date.now() + 30 * 86400000),
      maxLojas: 1,
    })
    .returning();
  let usuarioId: number;
  try {
    const loja = await criarLojaPadrao(getDb(), f.id, empresa, { telefone });
    const [u] = await db
      .insert(usuarios)
      .values({
        funerariaId: f.id,
        nome: responsavel,
        telefone,
        senhaHash: hashSenha(senha),
        role: "supervisor",
        lojaIds: [loja.id],
        permissoes: { estoque: true, pagina: true, perfil: true },
      })
      .returning();
    usuarioId = u.id;
  } catch (e) {
    await db.delete(funerarias).where(eq(funerarias.id, f.id)).catch(() => undefined);
    throw e;
  }

  return Response.json({ token: signToken({ t: "user", uid: usuarioId }, 30 * 86400) });
});
