import { eq } from "drizzle-orm";
import { db } from "@/db";
import { coroas, paginaPublica } from "@/db/schema";
import type { Plano } from "@/db/schema";
import { HttpError, handle, num, readJson, requireLoja, requireUser, str } from "@/lib/auth";
import { MENSAGENS_PADRAO, PAGAMENTOS_PADRAO, PLANOS_PADRAO } from "@/lib/defaults";
import { removerArquivo } from "@/lib/files";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function garantir(lojaId: number) {
  const [p] = await db.select().from(paginaPublica).where(eq(paginaPublica.lojaId, lojaId)).limit(1);
  if (p) return p;
  const [nova] = await db
    .insert(paginaPublica)
    .values({ lojaId, planos: PLANOS_PADRAO, mensagens: MENSAGENS_PADRAO, pagamentos: PAGAMENTOS_PADRAO })
    .returning();
  return nova;
}

export const GET = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const lojaId = num(new URL(req.url).searchParams.get("lojaId"));
  const loja = await requireLoja(ctx, lojaId, "pagina");
  const pagina = await garantir(lojaId);
  const c = await db.select().from(coroas).where(eq(coroas.lojaId, lojaId)).orderBy(asc(coroas.valor));
  return Response.json({ pagina, coroas: c, slug: loja.slug });
});

export const PUT = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const b = await readJson(req);
  const lojaId = num(b.lojaId);
  await requireLoja(ctx, lojaId, "pagina");
  await garantir(lojaId);

  const planos: Plano[] = (Array.isArray(b.planos) ? b.planos : []).slice(0, 3).map((p: Partial<Plano>) => ({
    nome: str(p?.nome, 60),
    descricao: str(p?.descricao, 200),
    preco: str(p?.preco, 40),
    itens: (Array.isArray(p?.itens) ? p.itens : []).slice(0, 8).map((i) => str(i, 80)).filter(Boolean),
  }));
  const mensagens = (Array.isArray(b.mensagens) ? b.mensagens : []).slice(0, 10).map((m: unknown) => str(m, 300)).filter(Boolean);
  if (mensagens.length < 1) throw new HttpError(400, "Mantenha ao menos uma mensagem pronta.");
  const pagamentos = (Array.isArray(b.pagamentos) ? b.pagamentos : []).slice(0, 10).map((m: unknown) => str(m, 40)).filter(Boolean);

  const [atual] = await db.select({ capaUrl: paginaPublica.capaUrl }).from(paginaPublica).where(eq(paginaPublica.lojaId, lojaId)).limit(1);
  const capaIn = str(b.capaUrl, 120);
  const capaUrl = capaIn.startsWith("/api/files/") ? capaIn : "";
  if (atual?.capaUrl && atual.capaUrl !== capaUrl) await removerArquivo(atual.capaUrl);

  await db
    .update(paginaPublica)
    .set({
      titulo: str(b.titulo, 120),
      subtitulo: str(b.subtitulo, 240),
      whatsappCoroas: str(b.whatsappCoroas, 30),
      whatsappPlanos: str(b.whatsappPlanos, 30),
      ativa: b.ativa !== false,
      capaUrl: capaUrl,
      topoEstilo: b.topoEstilo === "capa" && capaUrl ? "capa" : "logo",
      planos,
      mensagens,
      pagamentos: pagamentos.length ? pagamentos : PAGAMENTOS_PADRAO,
    })
    .where(eq(paginaPublica.lojaId, lojaId));
  return Response.json({ ok: true });
});
