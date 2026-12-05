/** Criação padronizada de unidades (loja + página pública + coroas iniciais). */
import { db } from "@/db";
import { coroas, lojas, paginaPublica } from "@/db/schema";
import { novoSlug } from "@/lib/auth";
import { COROAS_PADRAO, MENSAGENS_PADRAO, PAGAMENTOS_PADRAO, PLANOS_PADRAO } from "@/lib/defaults";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function criarLojaPadrao(
  tx: Tx | typeof db,
  funerariaId: number,
  nome: string,
  extra: { telefone?: string } = {},
) {
  const [loja] = await tx
    .insert(lojas)
    .values({
      funerariaId,
      nome,
      nomeFantasia: nome,
      telefone: extra.telefone ?? "",
      whatsapp: extra.telefone ?? "",
      slug: novoSlug(),
    })
    .returning();
  await tx.insert(paginaPublica).values({
    lojaId: loja.id,
    titulo: nome,
    subtitulo: "Homenagens e planos com todo o respeito e cuidado que sua família merece.",
    whatsappCoroas: extra.telefone ?? "",
    whatsappPlanos: extra.telefone ?? "",
    planos: PLANOS_PADRAO,
    mensagens: MENSAGENS_PADRAO,
    pagamentos: PAGAMENTOS_PADRAO,
  });
  await tx.insert(coroas).values(COROAS_PADRAO.map((c) => ({ ...c, lojaId: loja.id })));
  return loja;
}
