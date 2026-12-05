import { ConsultaAtendente } from "@/components/publica";
import { carregarLojaPublica } from "@/lib/publico";

export const dynamic = "force-dynamic";

/** Link de consulta rápida para atendentes (celular): urnas, valores, fotos e coroas. */
export default async function ConsultaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await carregarLojaPublica(slug);
  if (!d || !d.ativo) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm rounded-[28px] bg-card p-8">
          <h1 className="text-lg font-semibold">Consulta indisponível</h1>
          <p className="mt-2 text-sm text-muted">Este link não está ativo no momento.</p>
        </div>
      </main>
    );
  }
  return (
    <ConsultaAtendente
      loja={d.loja}
      urnas={d.urnas.map((u) => ({ id: u.id, nome: u.nome, valor: u.valor, descricao: u.descricao, fotoUrl: u.fotoUrl, quantidade: u.quantidade, descontoPct: u.descontoPct }))}
      coroas={d.coroas.map((c) => ({ id: c.id, tamanho: c.tamanho, valor: c.valor, quantidade: c.quantidade, descontoPct: c.descontoPct, ativo: c.ativo, tipo: c.tipo }))}
    />
  );
}
