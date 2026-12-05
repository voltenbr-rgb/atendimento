"use client";
/**
 * Experiência pública:
 *  - PublicaCliente (/p/[slug]): coroa, mensagem, falecido, pagamento → WhatsApp; planos.
 *  - ConsultaAtendente (/c/[slug]): consulta rápida de urnas e coroas no celular.
 */
import { useMemo, useState } from "react";
import { Badge, Icon, Modal, ThemeToggle } from "@/components/ui";
import { brl, comDesconto, waLink } from "@/lib/client";

type Plano = { nome: string; descricao: string; preco: string; itens: string[] };
type Coroa = { id: number; tamanho: string; valor: number; quantidade: number; descontoPct: number; ativo: boolean };
type Urna = { id: number; nome: string; valor: number; descricao: string; fotoUrl: string; quantidade: number; descontoPct: number };
type Loja = { nome: string; logoUrl: string; telefone: string; endereco: string; cidade: string };
type Pagina = { titulo: string; subtitulo: string; whatsappCoroas: string; whatsappPlanos: string; planos: Plano[]; mensagens: string[]; pagamentos: string[] };

function Topo({ loja, titulo, subtitulo }: { loja: Loja; titulo?: string; subtitulo?: string }) {
  return (
    <header className="relative rounded-[32px] bg-nav p-6 text-center text-nav-ink">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      {loja.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={loja.logoUrl} alt={loja.nome} className="mx-auto h-20 w-20 rounded-full bg-white object-cover" />
      ) : (
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-accent text-3xl font-bold text-accent-ink">{loja.nome.slice(0, 1).toUpperCase()}</span>
      )}
      <h1 className="mt-3 text-xl font-semibold">{titulo || loja.nome}</h1>
      {subtitulo && <p className="mx-auto mt-1 max-w-sm text-sm opacity-75">{subtitulo}</p>}
    </header>
  );
}

/* ====================== Página do cliente ====================== */
export function PublicaCliente({ loja, pagina, coroas }: { loja: Loja; pagina: Pagina; coroas: Coroa[] }) {
  const lista = coroas.filter((c) => c.ativo);
  const [coroaId, setCoroaId] = useState<number | null>(null);
  const [msgIdx, setMsgIdx] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [falecido, setFalecido] = useState("");
  const [pagamento, setPagamento] = useState(pagina.pagamentos[0] ?? "PIX");
  const [tentou, setTentou] = useState(false);

  const coroa = lista.find((c) => c.id === coroaId);
  const mensagem = custom.trim() || (msgIdx !== null ? pagina.mensagens[msgIdx] : "");
  const planos = pagina.planos.filter((p) => p.nome.trim());

  const link = useMemo(() => {
    if (!coroa) return "";
    const preco = brl(comDesconto(coroa.valor, coroa.descontoPct));
    const texto = [
      `Olá! Gostaria de encomendar uma coroa de flores.`,
      ``,
      `🌸 Coroa: ${coroa.tamanho} — ${preco}`,
      `❓ Poderiam confirmar a disponibilidade?`,
      `🕊️ Em homenagem a: ${falecido.trim()}`,
      `💳 Forma de pagamento: ${pagamento}`,
      mensagem ? `✉️ Mensagem: "${mensagem}"` : ``,
    ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
    return waLink(pagina.whatsappCoroas || loja.telefone, texto);
  }, [coroa, falecido, pagamento, mensagem, pagina.whatsappCoroas, loja.telefone]);

  const pronto = !!coroa && falecido.trim().length >= 2;
  const semZap = !(pagina.whatsappCoroas || loja.telefone);

  function enviar() {
    setTentou(true);
    if (!pronto || semZap) return;
    window.open(link, "_blank", "noopener");
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-4">
      <Topo loja={loja} titulo={pagina.titulo} subtitulo={pagina.subtitulo} />

      <section className="mt-4 rounded-[32px] bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Enviar uma coroa de flores</h2>
        <p className="text-sm text-muted">Escolha o tamanho, a mensagem e envie o pedido direto pelo WhatsApp.</p>

        <p className="mb-2 mt-5 text-sm font-medium">1. Tamanho da coroa</p>
        <div className="grid gap-2">
          {lista.length === 0 && <p className="text-sm text-muted">Nenhum tamanho disponível no momento.</p>}
          {lista.map((c) => {
            const ok = c.quantidade > 0;
            const ativo = coroaId === c.id;
            return (
              <button key={c.id} onClick={() => setCoroaId(c.id)} className={`flex items-center justify-between gap-3 rounded-3xl border p-4 text-left transition ${ativo ? "border-accent-strong bg-accent/30" : "border-line bg-bg/50 hover:bg-soft"}`}>
                <span>
                  <b className="block">{c.tamanho}</b>
                  <span className={`text-xs ${ok ? "text-ok" : "text-muted"}`}>{ok ? "● Disponível" : "Sob consulta de disponibilidade"}</span>
                </span>
                <span className="text-right">
                  <b className="block text-lg">{brl(comDesconto(c.valor, c.descontoPct))}</b>
                  {c.descontoPct > 0 && <span className="text-xs text-muted line-through">{brl(c.valor)}</span>}
                </span>
              </button>
            );
          })}
        </div>
        {tentou && !coroa && <p className="mt-2 text-xs text-danger">Escolha o tamanho da coroa.</p>}

        <p className="mb-2 mt-6 text-sm font-medium">2. Mensagem para a faixa</p>
        <div className="grid gap-2">
          {pagina.mensagens.map((m, i) => (
            <button key={i} onClick={() => { setMsgIdx(i); setCustom(""); }} className={`rounded-2xl border px-4 py-2.5 text-left text-sm transition ${msgIdx === i && !custom.trim() ? "border-accent-strong bg-accent/30" : "border-line hover:bg-soft"}`}>
              {m}
            </button>
          ))}
        </div>
        <textarea
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          rows={2}
          maxLength={200}
          placeholder="Ou escreva sua própria mensagem…"
          className="mt-3 w-full resize-none rounded-2xl border border-line bg-soft/60 px-4 py-3 text-sm outline-none focus:border-accent-strong focus:ring-2 focus:ring-accent/50"
        />

        <p className="mb-2 mt-6 text-sm font-medium">3. Dados do pedido</p>
        <input
          value={falecido}
          onChange={(e) => setFalecido(e.target.value)}
          placeholder="Nome do(a) falecido(a)"
          className="w-full rounded-2xl border border-line bg-soft/60 px-4 py-3 text-sm outline-none focus:border-accent-strong focus:ring-2 focus:ring-accent/50"
        />
        {tentou && falecido.trim().length < 2 && <p className="mt-1 text-xs text-danger">Informe o nome do(a) falecido(a).</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {pagina.pagamentos.map((p) => (
            <button key={p} onClick={() => setPagamento(p)} className={`rounded-full px-4 py-2 text-sm ${pagamento === p ? "bg-nav text-nav-ink" : "bg-soft text-muted"}`}>
              {p}
            </button>
          ))}
        </div>

        <button onClick={enviar} className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#25d366] text-base font-semibold text-[#06361a] shadow-lg transition hover:brightness-95">
          <Icon name="wa" /> Enviar pedido pelo WhatsApp
        </button>
        {semZap && <p className="mt-2 text-center text-xs text-danger">WhatsApp de atendimento ainda não configurado.</p>}
        <p className="mt-2 text-center text-xs text-muted">Você será direcionado ao WhatsApp com a mensagem pronta. A disponibilidade será confirmada pela equipe.</p>
      </section>

      {planos.length > 0 && (
        <section className="mt-4">
          <h2 className="px-2 text-lg font-semibold">Nossos planos</h2>
          <p className="px-2 text-sm text-muted">Tranquilidade para você e sua família.</p>
          <div className="mt-3 grid gap-3">
            {planos.map((p, i) => (
              <article key={i} className={`rounded-[28px] p-5 ${i === 1 ? "bg-nav text-nav-ink" : "bg-card"}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">{p.nome}</h3>
                  {p.preco && <span className={`rounded-full px-3 py-1 text-sm font-semibold ${i === 1 ? "bg-accent text-accent-ink" : "bg-soft"}`}>{p.preco}</span>}
                </div>
                {p.descricao && <p className={`mt-1 text-sm ${i === 1 ? "opacity-75" : "text-muted"}`}>{p.descricao}</p>}
                <ul className="mt-3 grid gap-1.5 text-sm">
                  {p.itens.filter(Boolean).map((it) => (
                    <li key={it} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-accent-strong" /> {it}</li>
                  ))}
                </ul>
                <a
                  href={waLink(pagina.whatsappPlanos || loja.telefone, `Olá! Tenho interesse no ${p.nome}. Gostaria de mais informações.`)}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-4 flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold ${i === 1 ? "bg-accent text-accent-ink" : "bg-nav text-nav-ink"}`}
                >
                  <Icon name="wa" className="h-4 w-4" /> Quero saber mais
                </a>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="mt-8 text-center text-xs text-muted">
        <p className="font-medium">{loja.nome}</p>
        {(loja.endereco || loja.cidade) && <p>{[loja.endereco, loja.cidade].filter(Boolean).join(" — ")}</p>}
      </footer>
    </div>
  );
}

/* ====================== Consulta de atendentes ====================== */
export function ConsultaAtendente({ loja, urnas, coroas }: { loja: Loja; urnas: Urna[]; coroas: Coroa[] }) {
  const [q, setQ] = useState("");
  const [aberta, setAberta] = useState<Urna | null>(null);
  const filtradas = urnas.filter((u) => `${u.nome} ${u.descricao}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-4">
      <Topo loja={loja} titulo={`Consulta rápida — ${loja.nome}`} subtitulo="Valores, fotos e disponibilidade (uso interno dos atendentes)" />

      <section className="mt-4 rounded-[28px] bg-card p-4">
        <h2 className="mb-3 px-1 font-semibold">Coroas artificiais</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {coroas.filter((c) => c.ativo).map((c) => (
            <div key={c.id} className="rounded-2xl bg-bg/60 p-3">
              <b className="block text-sm">{c.tamanho}</b>
              <span className="block text-sm">{brl(comDesconto(c.valor, c.descontoPct))}</span>
              <Badge tone={c.quantidade > 0 ? "ok" : "danger"}>{c.quantidade > 0 ? `${c.quantidade} disponível(is)` : "Esgotada"}</Badge>
            </div>
          ))}
          {coroas.filter((c) => c.ativo).length === 0 && <p className="text-sm text-muted">Sem coroas cadastradas.</p>}
        </div>
      </section>

      <div className="sticky top-0 z-10 -mx-4 mt-4 bg-bg/90 px-4 py-2 backdrop-blur">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar urna por nome ou descrição…" className="h-12 w-full rounded-full border border-line bg-card px-5 text-sm outline-none focus:border-accent-strong focus:ring-2 focus:ring-accent/50" />
      </div>

      <h2 className="mb-3 mt-2 px-2 font-semibold">Urnas ({filtradas.length})</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {filtradas.map((u) => (
          <button key={u.id} onClick={() => setAberta(u)} className="overflow-hidden rounded-[28px] bg-card text-left transition active:scale-[0.99]">
            <div className="relative aspect-[4/3] bg-soft">
              {u.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.fotoUrl} alt={u.nome} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <div className="grid h-full place-items-center text-muted"><Icon name="box" className="h-10 w-10" /></div>
              )}
              {u.descontoPct > 0 && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">−{u.descontoPct}%</span>}
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <b>{u.nome}</b>
                <Badge tone={u.quantidade > 0 ? "ok" : "danger"}>{u.quantidade > 0 ? `${u.quantidade} un.` : "Esgotada"}</Badge>
              </div>
              <p className="mt-1 text-lg font-semibold">
                {brl(comDesconto(u.valor, u.descontoPct))}
                {u.descontoPct > 0 && <span className="ml-2 text-sm font-normal text-muted line-through">{brl(u.valor)}</span>}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{u.descricao}</p>
            </div>
          </button>
        ))}
        {filtradas.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted">Nenhuma urna encontrada.</p>}
      </div>

      <Modal open={!!aberta} onClose={() => setAberta(null)} title={aberta?.nome}>
        {aberta && (
          <div className="grid gap-4">
            {aberta.fotoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={aberta.fotoUrl} alt={aberta.nome} className="w-full rounded-3xl object-cover" />
            )}
            <div className="flex items-center justify-between">
              <p className="text-2xl font-semibold">
                {brl(comDesconto(aberta.valor, aberta.descontoPct))}
                {aberta.descontoPct > 0 && <span className="ml-2 text-sm font-normal text-muted line-through">{brl(aberta.valor)}</span>}
              </p>
              <Badge tone={aberta.quantidade > 0 ? "ok" : "danger"}>{aberta.quantidade > 0 ? `${aberta.quantidade} em estoque` : "Esgotada"}</Badge>
            </div>
            <p className="whitespace-pre-line text-sm text-muted">{aberta.descricao || "Sem descrição."}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
