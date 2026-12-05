import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { usuarios } from "@/db/schema";
import { HttpError, checkSenha, handle, readJson, signToken, somenteDigitos, str } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Login simples: Nome OU Telefone + senha. */
export const POST = handle(async (req: Request) => {
  const b = await readJson(req);
  const login = str(b.login, 120);
  const senha = String(b.senha ?? "");
  if (!login || !senha) throw new HttpError(400, "Informe nome ou telefone e a senha.");

  const digitos = somenteDigitos(login);
  const ehTelefone = digitos.length >= 8 && digitos.length >= login.replace(/[\s()+-]/g, "").length;
  const candidatos = await db
    .select()
    .from(usuarios)
    .where(ehTelefone ? eq(usuarios.telefone, digitos) : sql`lower(${usuarios.nome}) = lower(${login})`);

  const ok = candidatos.find((u) => u.ativo && checkSenha(senha, u.senhaHash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400)); // atraso simples contra tentativa em massa
    throw new HttpError(401, "Nome/telefone ou senha incorretos.");
  }
  return Response.json({ token: signToken({ t: "user", uid: ok.id }, 30 * 86400) });
});
