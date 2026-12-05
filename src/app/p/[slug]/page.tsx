import { PublicaCliente } from "@/components/publica";
import { carregarLojaPublica } from "@/lib/publico";

export const dynamic = "force-dynamic";

/** Página pública do cliente (link da bio do Instagram). */
export default async function PaginaPublica({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await carregarLojaPublica(slug);
  if (!d || !d.ativo || !d.pagina || !d.pagina.ativa) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm rounded-[28px] bg-card p-8">
          <h1 className="text-lg font-semibold">Página indisponível</h1>
          <p className="mt-2 text-sm text-muted">Esta página não está ativa no momento.</p>
        </div>
      </main>
    );
  }
  const { pagina } = d;
  return (
    <PublicaCliente
      loja={d.loja}
      pagina={{
        titulo: pagina.titulo,
        subtitulo: pagina.subtitulo,
        whatsappCoroas: pagina.whatsappCoroas,
        whatsappPlanos: pagina.whatsappPlanos,
        planos: pagina.planos,
        mensagens: pagina.mensagens,
        pagamentos: pagina.pagamentos,
        capaUrl: pagina.capaUrl,
        topoEstilo: pagina.topoEstilo,
      }}
      coroas={d.coroas.map((c) => ({ id: c.id, tamanho: c.tamanho, valor: c.valor, quantidade: c.quantidade, descontoPct: c.descontoPct, ativo: c.ativo, fotoUrl: c.fotoUrl, tipo: c.tipo }))}
    />
  );
}
