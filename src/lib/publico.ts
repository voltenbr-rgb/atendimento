/** Carrega os dados públicos de uma loja pelo slug (páginas /p/[slug] e /c/[slug]). */
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { coroas, funerarias, lojas, paginaPublica, urnas } from "@/db/schema";
import { statusEfetivo } from "@/lib/auth";

export async function carregarLojaPublica(slug: string) {
  const [loja] = await db.select().from(lojas).where(eq(lojas.slug, slug)).limit(1);
  if (!loja) return null;
  const [f] = await db.select().from(funerarias).where(eq(funerarias.id, loja.funerariaId)).limit(1);
  const st = f ? statusEfetivo(f) : "bloqueado";
  const ativo = st === "ativo" || st === "teste";
  const [pagina] = await db.select().from(paginaPublica).where(eq(paginaPublica.lojaId, loja.id)).limit(1);
  const listaCoroas = await db.select().from(coroas).where(eq(coroas.lojaId, loja.id)).orderBy(asc(coroas.valor));
  const listaUrnas = await db.select().from(urnas).where(eq(urnas.lojaId, loja.id)).orderBy(asc(urnas.valor));
  return {
    ativo,
    loja: {
      nome: loja.nomeFantasia || loja.nome,
      logoUrl: loja.logoUrl,
      telefone: loja.telefone,
      endereco: loja.endereco,
      cidade: loja.cidade,
    },
    pagina,
    coroas: listaCoroas,
    urnas: listaUrnas,
  };
}
