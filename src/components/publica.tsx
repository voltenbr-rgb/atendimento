"use client";
/**
 * Experiência pública:
 *  - PublicaCliente (/p/[slug]): coroa, mensagem, falecido, pagamento → WhatsApp; planos.
 *  - ConsultaAtendente (/c/[slug]): consulta rápida de urnas e coroas no celular.
 */
import { useMemo, useState } from "react";
import { Badge, Icon, Modal, ThemeToggle } from "@/components/ui";
import { brl, comDesconto, fmtTel, waLink } from "@/lib/client";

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

/* ====================== Página do cliente (landing) ====================== */

/** Ilustração original de coroa de flores (folhas em anel + flores + faixa). */
export function CoroaArte({ size = 160, tom = 0 }: { size?: number; tom?: number }) {
  const folhas = Array.from({ length: 26 }, (_, i) => (i / 26) * 360);
  const flores = Array.from({ length: 9 }, (_, i) => (i / 9) * 360 + tom * 13);
  const coresFlor = ["#ffffff", "#f6d6e0", "#fbe7c6", "#e6eefb"];
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden>
      <circle cx="100" cy="96" r="62" fill="none" stroke="#2f5d3a" strokeWidth="18" opacity="0.18" />
      {folhas.map((a, i) => (
        <ellipse key={`f${i}`} cx="100" cy="34" rx="9" ry="20" fill={i % 2 ? "#4c8a5a" : "#3a7049"} transform={`rotate(${a} 100 96) rotate(${i % 2 ? 28 : -28} 100 34)`} />
      ))}
      {flores.map((a, i) => (
        <g key={`p${i}`} transform={`rotate(${a} 100 96)`}>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="100" cy="27" rx="6.5" ry="11" fill={coresFlor[(i + tom) % coresFlor.length]} stroke="#d9c7cf" strokeWidth="0.6" transform={`rotate(${r} 100 36)`} />
          ))}
          <circle cx="100" cy="36" r="4.5" fill="#e9b949" />
        </g>
      ))}
      <path d="M64 140 L92 118 L108 118 L136 140 L128 176 L112 150 L88 150 L72 176 Z" fill="#7aa7d6" opacity="0.95" />
      <path d="M92 118 L108 118 L112 150 L88 150 Z" fill="#5b8fc4" />
    </svg>
  );
}

export function PublicaCliente({ loja, pagina, coroas }: { loja: Loja; pagina: Pagina; coroas: Coroa[] }) {
  const lista = coroas.filter((c) => c.ativo);
  const planos = pagina.planos.filter((p) => p.nome.trim());
  const [pedido, setPedido] = useState<Coroa | null>(null);
  const zap = pagina.whatsappCoroas || loja.telefone;
  const zapPlanos = pagina.whatsappPlanos || loja.telefone;
  const endereco = [loja.endereco, loja.cidade].filter(Boolean).join(" — ");
  const contato = zap ? waLink(zap, `Olá! Vim pela página da ${loja.nome} e gostaria de atendimento.`) : "";

  return (
    <div className="min-h-screen scroll-smooth">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-nav/95 text-nav-ink backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          {loja.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={loja.logoUrl} alt="" className="h-9 w-9 rounded-full bg-white object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent font-bold text-accent-ink">{loja.nome.slice(0, 1).toUpperCase()}</span>
          )}
          <b className="mr-auto truncate text-sm">{loja.nome}</b>
          <nav className="hidden items-center gap-1 text-sm md:flex">
            <a href="#coroas" className="rounded-full px-3 py-1.5 opacity-80 hover:bg-white/10 hover:opacity-100">Coroas</a>
            {planos.length > 0 && <a href="#planos" className="rounded-full px-3 py-1.5 opacity-80 hover:bg-white/10 hover:opacity-100">Planos</a>}
            <a href="#contato" className="rounded-full px-3 py-1.5 opacity-80 hover:bg-white/10 hover:opacity-100">Contato</a>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-nav text-nav-ink">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-accent-strong/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-16 pt-10 md:grid-cols-[1.2fr_1fr] md:pb-24 md:pt-16">
          <div className="anim-in">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#25d366]" /> Pedidos pelo WhatsApp
            </span>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{pagina.titulo || loja.nome}</h1>
            {pagina.subtitulo && <p className="mt-4 max-w-lg text-base opacity-75 sm:text-lg">{pagina.subtitulo}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#coroas" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink shadow-lg hover:brightness-95">
                Enviar uma coroa de flores
              </a>
              {contato && (
                <a href={contato} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-semibold hover:bg-white/20">
                  <Icon name="wa" className="h-4 w-4" /> Falar com a equipe
                </a>
              )}
            </div>
            <ul className="mt-8 grid max-w-lg gap-3 text-sm sm:grid-cols-3">
              {["Atendimento acolhedor", "Pedido em poucos passos", "Confirmação pelo WhatsApp"].map((t) => (
                <li key={t} className="flex items-center gap-2 opacity-85">
                  <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-white/10"><Icon name="check" className="h-3.5 w-3.5" /></span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="anim-in relative mx-auto hidden md:block">
            <div className="absolute inset-6 rounded-full bg-white/10 blur-2xl" />
            <div className="relative rounded-[40px] bg-white/[0.06] p-8 ring-1 ring-white/10">
              <CoroaArte size={300} />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4">
        {/* Coroas */}
        <section id="coroas" className="-mt-10 scroll-mt-20 rounded-[32px] bg-card p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Homenagens</p>
              <h2 className="mt-1 text-2xl font-semibold">Coroas de flores</h2>
              <p className="mt-1 text-sm text-muted">Escolha o tamanho. Na próxima etapa você escreve a mensagem da faixa.</p>
            </div>
          </div>
          {lista.length === 0 ? (
            <p className="mt-8 rounded-3xl bg-soft p-8 text-center text-sm text-muted">Nenhuma coroa disponível no momento. Fale com a equipe pelo WhatsApp.</p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((c, i) => {
                const ok = c.quantidade > 0;
                return (
                  <article key={c.id} className="group flex flex-col overflow-hidden rounded-[28px] border border-line bg-bg/50 transition hover:-translate-y-0.5 hover:shadow-lg">
                    <div className="relative grid place-items-center bg-gradient-to-b from-soft to-transparent py-6">
                      <CoroaArte size={110 + Math.min(i, 3) * 22} tom={i} />
                      {c.descontoPct > 0 && (
                        <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">−{c.descontoPct}%</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-semibold">Coroa {c.tamanho}</h3>
                        <span className={`mt-1 text-xs ${ok ? "text-ok" : "text-muted"}`}>{ok ? "● Disponível" : "Sob consulta"}</span>
                      </div>
                      <p className="mt-2 text-2xl font-semibold">
                        {brl(comDesconto(c.valor, c.descontoPct))}
                        {c.descontoPct > 0 && <span className="ml-2 text-sm font-normal text-muted line-through">{brl(c.valor)}</span>}
                      </p>
                      <p className="mt-1 text-xs text-muted">Com faixa personalizada e entrega combinada com a equipe.</p>
                      <button
                        onClick={() => setPedido(c)}
                        className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-nav text-sm font-semibold text-nav-ink transition group-hover:brightness-110"
                      >
                        Pedir esta coroa
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Como funciona */}
        <section className="mt-12">
          <h2 className="text-center text-2xl font-semibold">Como funciona</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["1", "Escolha a coroa", "Veja os tamanhos e valores e toque em “Pedir esta coroa”."],
              ["2", "Escreva a homenagem", "Use uma das sugestões de mensagem ou escreva a sua."],
              ["3", "Confirme pelo WhatsApp", "O pedido chega pronto para a nossa equipe confirmar."],
            ].map(([n, t, d]) => (
              <div key={n} className="rounded-[28px] bg-card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-sm font-bold text-accent-ink">{n}</span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Planos */}
        {planos.length > 0 && (
          <section id="planos" className="mt-12 scroll-mt-20">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Planos</p>
              <h2 className="mt-1 text-2xl font-semibold">Tranquilidade para você e sua família</h2>
            </div>
            <div className={`mt-6 grid gap-4 ${planos.length >= 3 ? "md:grid-cols-3" : planos.length === 2 ? "md:grid-cols-2" : ""}`}>
              {planos.map((p, i) => {
                const destaque = planos.length >= 2 && i === 1;
                return (
                  <article key={i} className={`relative flex flex-col rounded-[28px] p-6 ${destaque ? "bg-nav text-nav-ink shadow-xl md:-translate-y-2" : "bg-card"}`}>
                    {destaque && <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">Mais escolhido</span>}
                    <h3 className="text-lg font-semibold">{p.nome}</h3>
                    {p.preco && <p className="mt-2 text-3xl font-semibold">{p.preco}</p>}
                    {p.descricao && <p className={`mt-2 text-sm ${destaque ? "opacity-75" : "text-muted"}`}>{p.descricao}</p>}
                    <ul className="mt-4 grid gap-2 text-sm">
                      {p.itens.filter(Boolean).map((it) => (
                        <li key={it} className="flex items-start gap-2">
                          <Icon name="check" className="mt-0.5 h-4 w-4 flex-none text-accent-strong" /> {it}
                        </li>
                      ))}
                    </ul>
                    <a
                      href={waLink(zapPlanos, `Olá! Tenho interesse no ${p.nome}. Gostaria de mais informações.`)}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-6 flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold ${destaque ? "bg-accent text-accent-ink" : "bg-nav text-nav-ink"}`}
                    >
                      <Icon name="wa" className="h-4 w-4" /> Quero saber mais
                    </a>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Contato */}
        <section id="contato" className="mt-12 scroll-mt-20 rounded-[32px] bg-card p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-center">
            <div>
              <h2 className="text-2xl font-semibold">Estamos aqui para ajudar</h2>
              <p className="mt-2 text-sm text-muted">Fale com a nossa equipe para dúvidas, pedidos especiais ou informações sobre velório e planos.</p>
              <div className="mt-5 grid gap-2 text-sm">
                {endereco && (
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
                    <Icon name="building" className="h-4 w-4 text-accent-strong" /> {endereco}
                  </a>
                )}
                {loja.telefone && (
                  <a href={`tel:${loja.telefone.replace(/\D/g, "")}`} className="flex items-center gap-2 hover:underline">
                    <Icon name="link" className="h-4 w-4 text-accent-strong" /> {fmtTel(loja.telefone)}
                  </a>
                )}
              </div>
            </div>
            {contato && (
              <a href={contato} target="_blank" rel="noreferrer" className="flex h-14 items-center justify-center gap-2 rounded-full bg-[#25d366] text-base font-semibold text-[#06361a] shadow-lg hover:brightness-95">
                <Icon name="wa" /> Chamar no WhatsApp
              </a>
            )}
          </div>
        </section>

        <footer className="py-10 text-center text-xs text-muted">
          <p className="font-medium">{loja.nome}</p>
          {endereco && <p>{endereco}</p>}
        </footer>
      </main>

      {/* Botão flutuante do WhatsApp */}
      {contato && (
        <a
          href={contato}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar pelo WhatsApp"
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-[#06361a] shadow-xl transition hover:scale-105"
        >
          <Icon name="wa" className="h-6 w-6" />
        </a>
      )}

      {pedido && <PedidoCoroa coroa={pedido} pagina={pagina} zap={zap} onClose={() => setPedido(null)} />}
    </div>
  );
}

/** Pedido em 3 passos: homenageado → mensagem (com sugestões) → pagamento e envio. */
function PedidoCoroa({ coroa, pagina, zap, onClose }: { coroa: Coroa; pagina: Pagina; zap: string; onClose: () => void }) {
  const [passo, setPasso] = useState(0);
  const [falecido, setFalecido] = useState("");
  const [assinatura, setAssinatura] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [pagamento, setPagamento] = useState(pagina.pagamentos[0] ?? "PIX");
  const [tentou, setTentou] = useState(false);
  const sugestoes = pagina.mensagens.filter((m) => m.trim());
  const preco = brl(comDesconto(coroa.valor, coroa.descontoPct));

  const link = useMemo(() => {
    const texto = [
      "Olá! Gostaria de encomendar uma coroa de flores.",
      "",
      `🌸 Coroa: ${coroa.tamanho} — ${preco}`,
      `🕊️ Em homenagem a: ${falecido.trim()}`,
      mensagem.trim() ? `✉️ Mensagem da faixa: "${mensagem.trim()}"` : "",
      assinatura.trim() ? `✍️ Assinado por: ${assinatura.trim()}` : "",
      `💳 Forma de pagamento: ${pagamento}`,
      "",
      "Poderiam confirmar a disponibilidade e a entrega?",
    ]
      .filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""))
      .join("\n");
    return waLink(zap, texto);
  }, [coroa.tamanho, preco, falecido, mensagem, assinatura, pagamento, zap]);

  const passos = ["Homenagem", "Mensagem", "Enviar"];
  const podeAvancar = passo !== 0 || falecido.trim().length >= 2;

  function avancar() {
    setTentou(true);
    if (!podeAvancar) return;
    setTentou(false);
    setPasso((p) => Math.min(2, p + 1));
  }

  const campo =
    "w-full rounded-2xl border border-line bg-soft/60 px-4 py-3 text-sm outline-none focus:border-accent-strong focus:bg-card focus:ring-2 focus:ring-accent/50";

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={<span>Coroa {coroa.tamanho} <span className="ml-1 font-normal text-muted">· {preco}</span></span>}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button onClick={() => (passo === 0 ? onClose() : setPasso(passo - 1))} className="h-10 rounded-full px-4 text-sm text-muted hover:bg-soft">
            {passo === 0 ? "Cancelar" : "Voltar"}
          </button>
          {passo < 2 ? (
            <button onClick={avancar} className="h-11 rounded-full bg-nav px-6 text-sm font-semibold text-nav-ink hover:brightness-110">Continuar</button>
          ) : (
            <a
              href={zap ? link : undefined}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => { if (!zap) e.preventDefault(); }}
              className={`flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold ${zap ? "bg-[#25d366] text-[#06361a] hover:brightness-95" : "cursor-not-allowed bg-soft text-muted"}`}
            >
              <Icon name="wa" className="h-4 w-4" /> Enviar pelo WhatsApp
            </a>
          )}
        </div>
      }
    >
      {/* Progresso */}
      <ol className="mb-5 grid grid-cols-3 gap-2">
        {passos.map((t, i) => (
          <li key={t} className="grid gap-1.5">
            <span className={`h-1.5 rounded-full ${i <= passo ? "bg-accent-strong" : "bg-soft"}`} />
            <span className={`text-[11px] ${i === passo ? "font-semibold" : "text-muted"}`}>{i + 1}. {t}</span>
          </li>
        ))}
      </ol>

      {passo === 0 && (
        <div className="grid gap-4">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Nome do(a) falecido(a)</span>
            <input autoFocus value={falecido} onChange={(e) => setFalecido(e.target.value)} placeholder="Ex.: Maria Aparecida da Silva" className={campo} />
            {tentou && falecido.trim().length < 2 && <span className="text-xs text-danger">Informe o nome para continuar.</span>}
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Quem envia <span className="font-normal text-muted">(opcional)</span></span>
            <input value={assinatura} onChange={(e) => setAssinatura(e.target.value)} placeholder="Ex.: Família Souza, Amigos do trabalho…" className={campo} />
          </label>
        </div>
      )}

      {passo === 1 && (
        <div className="grid gap-4">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Mensagem da faixa</span>
            <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={3} maxLength={200} placeholder="Escreva com suas palavras ou escolha uma sugestão abaixo" className={`${campo} resize-none`} />
            <span className="text-right text-[11px] text-muted">{mensagem.length}/200</span>
          </label>
          {sugestoes.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted">Sugestões de dizeres — toque para usar</p>
              <div className="scroll-thin grid max-h-64 gap-2 overflow-y-auto pr-1">
                {sugestoes.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMensagem(m)}
                    className={`rounded-2xl border px-4 py-2.5 text-left text-sm transition ${mensagem === m ? "border-accent-strong bg-accent/30" : "border-line hover:bg-soft"}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {passo === 2 && (
        <div className="grid gap-4">
          <div>
            <p className="mb-2 text-sm font-medium">Forma de pagamento</p>
            <div className="flex flex-wrap gap-2">
              {pagina.pagamentos.map((p) => (
                <button key={p} type="button" onClick={() => setPagamento(p)} className={`rounded-full px-4 py-2 text-sm ${pagamento === p ? "bg-nav text-nav-ink" : "bg-soft text-muted"}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-soft/70 p-4 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Resumo do pedido</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
              <dt className="text-muted">Coroa</dt><dd className="font-medium">{coroa.tamanho} — {preco}</dd>
              <dt className="text-muted">Homenagem</dt><dd className="font-medium">{falecido}</dd>
              {mensagem.trim() && (<><dt className="text-muted">Faixa</dt><dd className="italic">“{mensagem.trim()}”</dd></>)}
              {assinatura.trim() && (<><dt className="text-muted">De</dt><dd>{assinatura}</dd></>)}
              <dt className="text-muted">Pagamento</dt><dd>{pagamento}</dd>
            </dl>
          </div>
          {!zap && <p className="text-xs text-danger">WhatsApp de atendimento ainda não configurado.</p>}
          <p className="text-xs text-muted">Você será levado ao WhatsApp com a mensagem pronta. A disponibilidade e a entrega são confirmadas pela equipe.</p>
        </div>
      )}
    </Modal>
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
