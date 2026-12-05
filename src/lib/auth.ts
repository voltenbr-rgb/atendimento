/**
 * Autenticação e autorização (servidor).
 *
 * - Tokens assinados com HMAC (stateless), enviados no header Authorization: Bearer.
 * - Senhas com scrypt + salt.
 * - Guardas: requireUser / requireLoja / requireSupervisor / requireMaster.
 */
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { funerarias, lojas, masterConfig, usuarios } from "@/db/schema";

const SECRET = process.env.SESSION_SECRET || "vitagestao-segredo-local-troque-em-producao";
export const SENHA_MASTER_PADRAO = "1989";

/* ---------- Erros e wrapper de rotas ---------- */

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Converte exceções em respostas JSON padronizadas. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Erro interno do servidor" }, { status: 500 });
    }
  };
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Corpo da requisição inválido");
  }
}

/* ---------- Senhas ---------- */

export function hashSenha(senha: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(senha, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function checkSenha(senha: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(senha, salt, 32);
  const orig = Buffer.from(hash, "hex");
  return orig.length === calc.length && crypto.timingSafeEqual(calc, orig);
}

/* ---------- Tokens ---------- */

type Payload = { t: "user"; uid: number; exp: number } | { t: "master"; exp: number };

function b64(s: string) {
  return Buffer.from(s).toString("base64url");
}
function sig(data: string) {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

export function signToken(p: { t: "user"; uid: number } | { t: "master" }, ttlSec: number): string {
  const body = b64(JSON.stringify({ ...p, exp: Math.floor(Date.now() / 1000) + ttlSec }));
  return `${body}.${sig(body)}`;
}

function readToken(req: Request): Payload | null {
  const h = req.headers.get("authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [body, s] = token.split(".");
  if (!body || !s) return null;
  const expected = sig(body);
  if (s.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

/* ---------- Status da assinatura ---------- */

export type StatusEfetivo = "teste" | "ativo" | "bloqueado" | "vencido";

export function statusEfetivo(f: { status: string; trialEndsAt: Date | null; validoAte: Date | null }): StatusEfetivo {
  const agora = new Date();
  if (f.status === "bloqueado") return "bloqueado";
  if (f.status === "ativo") return f.validoAte && f.validoAte < agora ? "vencido" : "ativo";
  return f.trialEndsAt && f.trialEndsAt < agora ? "vencido" : "teste";
}

export function diasRestantes(f: { status: string; trialEndsAt: Date | null; validoAte: Date | null }): number | null {
  const alvo = f.status === "ativo" ? f.validoAte : f.trialEndsAt;
  if (!alvo) return null;
  return Math.ceil((alvo.getTime() - Date.now()) / 86400000);
}

/* ---------- Guardas ---------- */

export type Ctx = {
  usuario: typeof usuarios.$inferSelect;
  funeraria: typeof funerarias.$inferSelect;
  status: StatusEfetivo;
};

/** Carrega usuário + assinante. Por padrão rejeita contas bloqueadas/vencidas (402). */
export async function requireUser(req: Request, opts: { allowBlocked?: boolean } = {}): Promise<Ctx> {
  const p = readToken(req);
  if (!p || p.t !== "user") throw new HttpError(401, "Sessão expirada. Entre novamente.");
  const [usuario] = await db.select().from(usuarios).where(eq(usuarios.id, p.uid)).limit(1);
  if (!usuario || !usuario.ativo) throw new HttpError(401, "Usuário inativo ou inexistente.");
  const [funeraria] = await db.select().from(funerarias).where(eq(funerarias.id, usuario.funerariaId)).limit(1);
  if (!funeraria) throw new HttpError(401, "Empresa não encontrada.");
  const status = statusEfetivo(funeraria);
  if (!opts.allowBlocked && (status === "bloqueado" || status === "vencido")) {
    throw new HttpError(402, "Acesso bloqueado ou vencido. Entre em contato com o administrador.");
  }
  return { usuario, funeraria, status };
}

export function requireSupervisor(ctx: Ctx) {
  if (ctx.usuario.role !== "supervisor") throw new HttpError(403, "Apenas o supervisor pode realizar esta ação.");
}

/** Verifica acesso à loja (mesmo assinante + permissão da unidade/função). */
export async function requireLoja(ctx: Ctx, lojaId: number, perm?: "estoque" | "pagina" | "perfil") {
  if (!Number.isInteger(lojaId)) throw new HttpError(400, "Unidade inválida");
  const [loja] = await db
    .select()
    .from(lojas)
    .where(and(eq(lojas.id, lojaId), eq(lojas.funerariaId, ctx.funeraria.id)))
    .limit(1);
  if (!loja) throw new HttpError(404, "Unidade não encontrada");
  if (ctx.usuario.role !== "supervisor") {
    if (!ctx.usuario.lojaIds.includes(lojaId)) throw new HttpError(403, "Sem acesso a esta unidade.");
    if (perm && !ctx.usuario.permissoes?.[perm]) throw new HttpError(403, "Sem permissão para esta função.");
  }
  return loja;
}

export function requireMaster(req: Request) {
  const p = readToken(req);
  if (!p || p.t !== "master") throw new HttpError(401, "Acesso Master necessário.");
}

/* ---------- Senha Master ---------- */

export async function checkMasterSenha(senha: string): Promise<boolean> {
  const [row] = await db.select().from(masterConfig).where(eq(masterConfig.chave, "senha_hash")).limit(1);
  if (!row) return senha === SENHA_MASTER_PADRAO;
  return checkSenha(senha, row.valor);
}

export async function setMasterSenha(nova: string) {
  const valor = hashSenha(nova);
  await db
    .insert(masterConfig)
    .values({ chave: "senha_hash", valor })
    .onConflictDoUpdate({ target: masterConfig.chave, set: { valor } });
}

/* ---------- Utilidades ---------- */

export function somenteDigitos(s: unknown): string {
  return String(s ?? "").replace(/\D/g, "");
}

export function str(v: unknown, max = 500): string {
  return String(v ?? "").trim().slice(0, max);
}

export function num(v: unknown, def = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

export function novoSlug(): string {
  return crypto.randomBytes(6).toString("hex");
}
