import { and, asc, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { coroas } from "@/db/schema";
import { handle, num, readJson, requireLoja, requireUser, str } from "@/lib/auth";
import { removerArquivo } from "@/lib/files";

export const dynamic = "force-dynamic";

type CoroaIn = { id?: number; tamanho?: string; valor?: number; quantidade?: number; ativo?: boolean; descontoPct?: number; fotoUrl?: string };

/** Só aceita referências de arquivos enviados pelo próprio sistema. */
const foto = (u: unknown) => {
  const s = str(u, 120);
  return s.startsWith("/api/files/") ? s : "";
};

/** Sincroniza (upsert + remove ausentes) a lista de coroas/tamanhos da unidade. */
export const PUT = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId, "estoque");
  const lista = (Array.isArray(b.coroas) ? (b.coroas as CoroaIn[]) : []).slice(0, 20);
  // Cada tipo (artificial / natural) é salvo separadamente, sem mexer no outro.
  const tipo = b.tipo === "natural" ? "natural" : "artificial";
  const doTipo = and(eq(coroas.lojaId, lojaId), eq(coroas.tipo, tipo));

  const existentes = await db.select({ id: coroas.id, fotoUrl: coroas.fotoUrl }).from(coroas).where(doTipo);
  const idsValidos = new Set(existentes.map((e) => e.id));
  const fotoAntiga = new Map(existentes.map((e) => [e.id, e.fotoUrl]));
  const mantidos: number[] = [];

  for (const c of lista) {
    const tamanho = str(c.tamanho, 60);
    if (!tamanho) continue;
    const dados = {
      tamanho,
      valor: Math.max(0, num(c.valor)),
      quantidade: Math.max(0, Math.floor(num(c.quantidade))),
      ativo: c.ativo !== false,
      descontoPct: Math.min(100, Math.max(0, num(c.descontoPct))),
      fotoUrl: foto(c.fotoUrl),
      tipo,
    };
    if (c.id && idsValidos.has(c.id)) {
      const antiga = fotoAntiga.get(c.id);
      if (antiga && antiga !== dados.fotoUrl) await removerArquivo(antiga);
      await db.update(coroas).set(dados).where(and(eq(coroas.id, c.id), eq(coroas.lojaId, lojaId)));
      mantidos.push(c.id);
    } else {
      const [novo] = await db.insert(coroas).values({ ...dados, lojaId }).returning({ id: coroas.id });
      mantidos.push(novo.id);
    }
  }
  for (const e of existentes) if (!mantidos.includes(e.id)) await removerArquivo(e.fotoUrl);
  await db
    .delete(coroas)
    .where(mantidos.length ? and(doTipo, notInArray(coroas.id, mantidos)) : doTipo);
  const rows = await db.select().from(coroas).where(eq(coroas.lojaId, lojaId)).orderBy(asc(coroas.valor));
  return Response.json({ coroas: rows });
});
