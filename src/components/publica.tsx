"use client";
/**
 * Experiência pública:
 *  - PublicaCliente (/p/[slug]): coroa, mensagem, falecido, pagamento → WhatsApp; planos.
 *  - ConsultaAtendente (/c/[slug]): consulta rápida de urnas e coroas no celular.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Badge, Icon, Modal, ThemeToggle } from "@/components/ui";
import { brl, comDesconto, fmtTel, waLink } from "@/lib/client";

type Plano = { nome: string; descricao: string; preco: string; itens: string[] };
type Coroa = { id: number; tamanho: string; valor: number; quantidade: number; descontoPct: number; ativo: boolean; fotoUrl?: string; tipo?: string };
type Urna = { id: number; nome: string; valor: number; descricao: string; fotoUrl: string; quantidade: number; descontoPct: number };
type Loja = { nome: string; logoUrl: string; telefone: string; endereco: string; cidade: string };
type Pagina = { titulo: string; subtitulo: string; whatsappCoroas: string; whatsappPlanos: string; planos: Plano[]; mensagens: string[]; pagamentos: string[]; capaUrl?: string; topoEstilo?: string };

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

/** Aparece suavemente quando entra na tela. */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setVis(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVis(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`transition duration-700 ease-out ${vis ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} ${className}`}>
      {children}
    </div>
  );
}

export function PublicaCliente({ loja, pagina, coroas }: { loja: Loja; pagina: Pagina; coroas: Coroa[] }) {
  const lista = [...coroas].sort((a, b) => Number(b.ativo) - Number(a.ativo));
  const disponiveis = lista.filter((c) => c.ativo);
  const aPartir = disponiveis.length ? Math.min(...disponiveis.map((c) => comDesconto(c.valor, c.descontoPct))) : 0;
  const [abertas, setAbertas] = useState(false);
  const temNatural = lista.some((c) => c.tipo === "natural");
  const temArtificial = lista.some((c) => c.tipo !== "natural");
  const [filtro, setFiltro] = useState<"todas" | "natural" | "artificial">("todas");
  const visiveis = filtro === "todas" ? lista : lista.filter((c) => (c.tipo === "natural" ? "natural" : "artificial") === filtro);
  const capa = pagina.topoEstilo === "capa" && pagina.capaUrl ? pagina.capaUrl : "";
  const planos = pagina.planos.filter((p) => p.nome.trim());
  const sugestoes = pagina.mensagens.filter((m) => m.trim());
  const [pedido, setPedido] = useState<Coroa | null>(null);
  const [faixa, setFaixa] = useState("");
  const [dica, setDica] = useState(0);
  const [faq, setFaq] = useState<number | null>(0);
  const zap = pagina.whatsappCoroas || loja.telefone;
  const zapPlanos = pagina.whatsappPlanos || loja.telefone;
  const endereco = [loja.endereco, loja.cidade].filter(Boolean).join(" — ");
  const contato = zap ? waLink(zap, `Olá! Vim pela página da ${loja.nome} e gostaria de atendimento.`) : "";

  // Página pública abre clara, a menos que o visitante tenha escolhido o modo escuro.
  useEffect(() => {
    try {
      if (localStorage.getItem("vg_theme") !== "dark") document.documentElement.classList.remove("dark");
    } catch {
      /* sem armazenamento */
    }
  }, []);

  // Exemplos de mensagem trocando sozinhos na prévia da faixa
  useEffect(() => {
    if (sugestoes.length < 2) return;
    const t = setInterval(() => setDica((d) => (d + 1) % sugestoes.length), 3500);
    return () => clearInterval(t);
  }, [sugestoes.length]);

  const textoFaixa = faixa.trim() || sugestoes[dica] || "Saudades eternas";
  const irParaCoroas = () => {
    setAbertas(true);
    setTimeout(() => document.getElementById("coroas")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const perguntas: [string, string][] = [
    ["Como faço o pedido da coroa?", "Escolha o tamanho, escreva a homenagem da faixa e envie. O pedido chega pronto no WhatsApp da nossa equipe, que confirma tudo com você."],
    ["Posso escrever a minha própria mensagem?", "Sim. Você pode escrever com suas palavras ou usar uma das sugestões de mensagem que aparecem na hora do pedido."],
    ["Quais formas de pagamento vocês aceitam?", pagina.pagamentos.length ? `${pagina.pagamentos.join(", ")}. A forma escolhida vai junto no pedido.` : "Combinamos a forma de pagamento pelo WhatsApp."],
    ["Como sei se a coroa foi confirmada?", "Depois do envio, a equipe responde pelo WhatsApp confirmando a disponibilidade, o valor e a entrega no local da cerimônia."],
  ];

  return (
    <div className="min-h-screen bg-white text-ink dark:bg-bg">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 backdrop-blur dark:bg-bg/85">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          {loja.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={loja.logoUrl} alt="" className="h-9 w-9 rounded-full border border-line bg-white object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent font-bold text-accent-ink">{loja.nome.slice(0, 1).toUpperCase()}</span>
          )}
          <b className="mr-auto truncate text-sm">{loja.nome}</b>
          <nav className="hidden items-center gap-1 text-sm text-muted md:flex">
            <a href="#coroas" className="rounded-full px-3 py-1.5 hover:bg-soft hover:text-ink">Coroas</a>
            {planos.length > 0 && <a href="#planos" className="rounded-full px-3 py-1.5 hover:bg-soft hover:text-ink">Planos</a>}
            <a href="#duvidas" className="rounded-full px-3 py-1.5 hover:bg-soft hover:text-ink">Dúvidas</a>
            <a href="#contato" className="rounded-full px-3 py-1.5 hover:bg-soft hover:text-ink">Contato</a>
          </nav>
          {contato && (
            <a href={contato} target="_blank" rel="noreferrer" className="hidden h-9 items-center gap-2 rounded-full bg-[#25d366] px-4 text-sm font-semibold text-[#06361a] hover:brightness-95 sm:flex">
              <Icon name="wa" className="h-4 w-4" /> WhatsApp
            </a>
          )}
        </div>
      </header>

      {/* Hero claro com prévia interativa da faixa */}
      <section className="relative overflow-hidden bg-gradient-to-b from-soft/80 via-white to-white dark:from-soft/40 dark:via-bg dark:to-bg">
        {capa ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capa} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/85 to-white md:bg-gradient-to-r md:from-white md:via-white/85 md:to-white/25 dark:from-bg dark:via-bg/85 dark:to-bg/40" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-white dark:to-bg" />
          </>
        ) : (
          <>
            <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-accent/30 blur-3xl" />
            <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-accent-strong/10 blur-3xl" />
          </>
        )}
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 md:grid-cols-[1.1fr_1fr] md:pb-20 md:pt-16">
          <div className="anim-in">
            {capa && loja.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={loja.logoUrl} alt={loja.nome} className="mb-5 h-20 w-20 rounded-3xl bg-white object-cover shadow-lg ring-4 ring-white" />
            )}
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-xs text-muted dark:bg-card">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#25d366]" /> Pedidos pelo WhatsApp
            </span>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{pagina.titulo || loja.nome}</h1>
            {pagina.subtitulo && <p className="mt-4 max-w-lg text-base text-muted sm:text-lg">{pagina.subtitulo}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={irParaCoroas} className="inline-flex h-12 items-center gap-2 rounded-full bg-nav px-6 text-sm font-semibold text-nav-ink shadow-lg shadow-nav/20 transition hover:-translate-y-0.5">
                Enviar uma coroa de flores
              </button>
              {contato && (
                <a href={contato} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-semibold transition hover:-translate-y-0.5 hover:bg-soft dark:bg-card">
                  <Icon name="wa" className="h-4 w-4 text-[#1faa55]" /> Falar com a equipe
                </a>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-2 text-xs">
              {["Atendimento acolhedor", "Pedido em poucos passos", "Confirmação pelo WhatsApp"].map((t) => (
                <li key={t} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-line dark:bg-card">
                  <Icon name="check" className="h-3.5 w-3.5 text-accent-strong" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="anim-in mx-auto w-full max-w-sm">
            <div className="rounded-[36px] bg-white p-6 shadow-2xl shadow-nav/10 ring-1 ring-line dark:bg-card">
              <div className="grid place-items-center">
                <div className="transition-transform duration-700 hover:rotate-6">
                  <CoroaArte size={220} />
                </div>
                {/* Faixa */}
                <div className="relative -mt-4 w-full">
                  <div className="mx-auto max-w-[92%] rounded-xl bg-gradient-to-r from-[#7aa7d6] via-[#8db6e0] to-[#7aa7d6] px-4 py-2.5 text-center shadow-md">
                    <p key={textoFaixa} className="anim-in line-clamp-2 font-serif text-sm italic text-white">“{textoFaixa}”</p>
                  </div>
                </div>
              </div>
              <label className="mt-5 block">
                <span className="mb-1.5 block text-xs font-medium text-muted">Veja como fica a sua homenagem na faixa</span>
                <input
                  value={faixa}
                  onChange={(e) => setFaixa(e.target.value)}
                  maxLength={200}
                  placeholder="Digite aqui a mensagem…"
                  className="h-11 w-full rounded-full border border-line bg-soft/60 px-4 text-sm outline-none focus:border-accent-strong focus:bg-white focus:ring-2 focus:ring-accent/50 dark:focus:bg-card"
                />
              </label>
              <button onClick={irParaCoroas} className="mt-3 h-11 w-full rounded-full bg-accent text-sm font-semibold text-accent-ink hover:brightness-95">
                Escolher o tamanho da coroa
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4">
        {/* Coroas */}
        <section id="coroas" className="scroll-mt-20 pt-6">
          {/* Chamada: as opções só aparecem quando a pessoa clica */}
          <Reveal>
            <button
              onClick={() => (abertas ? setAbertas(false) : irParaCoroas())}
              aria-expanded={abertas}
              className="group flex w-full items-center gap-4 rounded-[32px] border border-line bg-white p-4 text-left shadow-sm transition hover:border-accent-strong/50 hover:shadow-lg sm:p-5 dark:bg-card"
            >
              <span className="grid h-20 w-20 flex-none place-items-center rounded-3xl bg-soft transition group-hover:rotate-6">
                <CoroaArte size={70} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold uppercase tracking-widest text-accent-strong">Homenagens</span>
                <span className="mt-0.5 block text-xl font-semibold sm:text-2xl">Coroas de flores</span>
                <span className="mt-0.5 block text-sm text-muted">
                  {lista.length === 0
                    ? "Fale com a equipe pelo WhatsApp"
                    : `${lista.length} ${lista.length === 1 ? "modelo" : "modelos"}${aPartir ? ` · a partir de ${brl(aPartir)}` : ""}`}
                </span>
              </span>
              <span className={`flex h-11 flex-none items-center gap-2 rounded-full px-4 text-sm font-semibold transition sm:px-5 ${abertas ? "bg-soft text-ink" : "bg-nav text-nav-ink"}`}>
                <span className="hidden sm:inline">{abertas ? "Fechar" : "Ver coroas"}</span>
                <Icon name="chev" className={`h-4 w-4 transition ${abertas ? "rotate-180" : ""}`} />
              </span>
            </button>
          </Reveal>

          <div className={`grid transition-all duration-500 ease-out ${abertas ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden" inert={!abertas}>
              {temNatural && temArtificial && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {([["todas", "Todas"], ["natural", "Flores naturais"], ["artificial", "Flores artificiais"]] as const).map(([k, t]) => (
                    <button
                      key={k}
                      onClick={() => setFiltro(k)}
                      className={`rounded-full px-4 py-2 text-sm transition ${filtro === k ? "bg-nav font-semibold text-nav-ink" : "border border-line bg-white text-muted hover:text-ink dark:bg-card"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {lista.length === 0 ? (
                <p className="mt-4 rounded-3xl bg-soft p-8 text-center text-sm text-muted">Nenhuma coroa cadastrada no momento. Fale com a equipe pelo WhatsApp.</p>
              ) : (
                <div className="grid gap-4 px-0.5 pb-2 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visiveis.map((c, i) => {
                    const natural = c.tipo === "natural";
                    const ativa = c.ativo;
                    const estoque = natural || c.quantidade > 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => ativa && setPedido(c)}
                        disabled={!ativa}
                        style={{ transitionDelay: abertas ? `${i * 60}ms` : "0ms" }}
                        className={`group flex h-full w-full flex-col overflow-hidden rounded-[28px] border border-line bg-white text-left shadow-sm transition duration-300 dark:bg-card ${
                          ativa ? "hover:-translate-y-1 hover:border-accent-strong/50 hover:shadow-xl" : "cursor-not-allowed"
                        } ${abertas ? "translate-y-0" : "translate-y-4"}`}
                      >
                        <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-soft/70 to-white dark:to-card ${ativa ? "" : "grayscale"}`}>
                          {c.fotoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.fotoUrl} alt={`Coroa ${c.tamanho}`} loading="lazy" className={`h-full w-full object-cover transition duration-700 ${ativa ? "group-hover:scale-105" : "opacity-60"}`} />
                          ) : (
                            <div className={`grid h-full place-items-center transition-transform duration-700 ${ativa ? "group-hover:rotate-12 group-hover:scale-105" : "opacity-50"}`}>
                              <CoroaArte size={110 + Math.min(i, 3) * 18} tom={i} />
                            </div>
                          )}
                          {ativa && c.descontoPct > 0 && (
                            <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">−{c.descontoPct}%</span>
                          )}
                          <span
                            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur ${
                              !ativa ? "bg-ink/70 text-white" : estoque ? "bg-white/90 text-ok" : "bg-white/90 text-muted"
                            }`}
                          >
                            {!ativa ? "Indisponível no momento" : natural ? "● Sob encomenda" : estoque ? "● Disponível" : "Sob consulta"}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <span className={`text-[11px] font-semibold uppercase tracking-wider ${natural ? "text-[#3a7049]" : "text-accent-strong"}`}>{natural ? "Flores naturais" : "Flores artificiais"}</span>
                          <h3 className={`text-lg font-semibold ${ativa ? "" : "text-muted"}`}>Coroa {c.tamanho}</h3>
                          <p className={`mt-1 text-2xl font-semibold ${ativa ? "" : "text-muted"}`}>
                            {brl(comDesconto(c.valor, c.descontoPct))}
                            {ativa && c.descontoPct > 0 && <span className="ml-2 text-sm font-normal text-muted line-through">{brl(c.valor)}</span>}
                          </p>
                          <p className="mt-1 text-xs text-muted">{ativa ? "Com faixa personalizada. Entrega combinada com a equipe." : "Este modelo voltará em breve. Veja as outras opções."}</p>
                          <span
                            className={`mt-5 flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${
                              ativa ? "bg-nav text-nav-ink group-hover:bg-accent-strong group-hover:text-white" : "bg-soft text-muted"
                            }`}
                          >
                            {ativa ? (
                              <>
                                Pedir esta coroa <span className="transition-transform group-hover:translate-x-1">→</span>
                              </>
                            ) : (
                              "Indisponível no momento"
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section className="mt-16">
          <Reveal>
            <h2 className="text-center text-2xl font-semibold">Como funciona</h2>
          </Reveal>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["1", "Escolha a coroa", "Veja os tamanhos e valores e toque em “Pedir esta coroa”.", "flower"],
              ["2", "Escreva a homenagem", "Use uma das sugestões de mensagem ou escreva a sua.", "pen"],
              ["3", "Confirme pelo WhatsApp", "O pedido chega pronto para a nossa equipe confirmar.", "wa"],
            ].map(([n, t, d, ic], i) => (
              <Reveal key={n} delay={i * 120}>
                <div className="group h-full rounded-[28px] border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg dark:bg-card">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-soft text-accent-strong transition group-hover:bg-accent group-hover:text-accent-ink">
                      <Icon name={ic} className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold text-muted">Passo {n}</span>
                  </div>
                  <h3 className="mt-4 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Planos */}
        {planos.length > 0 && (
          <section id="planos" className="mt-16 scroll-mt-20">
            <Reveal className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Planos</p>
              <h2 className="mt-1 text-2xl font-semibold sm:text-3xl">Tranquilidade para você e sua família</h2>
            </Reveal>
            <div className={`mt-8 grid gap-4 ${planos.length >= 3 ? "md:grid-cols-3" : planos.length === 2 ? "md:grid-cols-2" : ""}`}>
              {planos.map((p, i) => {
                const destaque = planos.length >= 2 && i === 1;
                return (
                  <Reveal key={i} delay={i * 120}>
                    <article className={`relative flex h-full flex-col rounded-[28px] border p-6 transition hover:-translate-y-1 hover:shadow-xl ${destaque ? "border-accent-strong bg-gradient-to-b from-accent/25 to-white shadow-lg dark:to-card" : "border-line bg-white dark:bg-card"}`}>
                      {destaque && <span className="absolute -top-3 left-6 rounded-full bg-accent-strong px-3 py-1 text-xs font-bold text-white">Mais escolhido</span>}
                      <h3 className="text-lg font-semibold">{p.nome}</h3>
                      {p.preco && <p className="mt-2 text-3xl font-semibold">{p.preco}</p>}
                      {p.descricao && <p className="mt-2 text-sm text-muted">{p.descricao}</p>}
                      <ul className="mt-4 grid flex-1 content-start gap-2 text-sm">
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
                        className={`mt-6 flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${destaque ? "bg-accent-strong text-white hover:brightness-95" : "border border-line hover:bg-soft"}`}
                      >
                        <Icon name="wa" className="h-4 w-4" /> Quero saber mais
                      </a>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}

        {/* Dúvidas */}
        <section id="duvidas" className="mx-auto mt-16 max-w-3xl scroll-mt-20">
          <Reveal>
            <h2 className="text-center text-2xl font-semibold">Dúvidas frequentes</h2>
          </Reveal>
          <div className="mt-6 grid gap-2">
            {perguntas.map(([q, r], i) => {
              const aberta = faq === i;
              return (
                <div key={q} className={`overflow-hidden rounded-3xl border transition ${aberta ? "border-accent-strong/50 bg-soft/50" : "border-line bg-white dark:bg-card"}`}>
                  <button onClick={() => setFaq(aberta ? null : i)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold">
                    {q}
                    <Icon name="chev" className={`h-4 w-4 flex-none transition ${aberta ? "rotate-180" : ""}`} />
                  </button>
                  <div className={`grid transition-all duration-300 ${aberta ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <p className="overflow-hidden px-5 text-sm text-muted">
                      <span className="block pb-4">{r}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Contato */}
        <section id="contato" className="mt-16 scroll-mt-20">
          <Reveal>
            <div className="grid gap-6 rounded-[32px] border border-line bg-gradient-to-br from-soft/70 to-white p-6 sm:p-8 md:grid-cols-[1.3fr_1fr] md:items-center dark:to-card">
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
                      <Icon name="phone" className="h-4 w-4 text-accent-strong" /> {fmtTel(loja.telefone)}
                    </a>
                  )}
                </div>
              </div>
              {contato && (
                <a href={contato} target="_blank" rel="noreferrer" className="flex h-14 items-center justify-center gap-2 rounded-full bg-[#25d366] text-base font-semibold text-[#06361a] shadow-lg transition hover:-translate-y-0.5 hover:brightness-95">
                  <Icon name="wa" /> Chamar no WhatsApp
                </a>
              )}
            </div>
          </Reveal>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 py-10 text-xs text-muted">
          <div>
            <p className="font-medium text-ink">{loja.nome}</p>
            {endereco && <p>{endereco}</p>}
          </div>
          <ThemeToggleClaro />
        </footer>
      </main>

      {/* Botão flutuante do WhatsApp */}
      {contato && (
        <a
          href={contato}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar pelo WhatsApp"
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-[#06361a] shadow-xl transition hover:scale-110"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-[#25d366] opacity-25" />
          <Icon name="wa" className="relative h-6 w-6" />
        </a>
      )}

      {pedido && <PedidoCoroa coroa={pedido} pagina={pagina} zap={zap} mensagemInicial={faixa.trim()} onClose={() => setPedido(null)} />}
    </div>
  );
}

/** Alternância de tema discreta para fundo claro (o padrão da página é claro). */
function ThemeToggleClaro() {
  return (
    <span className="[&_button]:bg-soft [&_button]:text-ink [&_button:hover]:bg-line">
      <ThemeToggle />
    </span>
  );
}

/** Pedido em 3 passos: homenageado → mensagem (com sugestões) → pagamento e envio. */
function PedidoCoroa({ coroa, pagina, zap, mensagemInicial = "", onClose }: { coroa: Coroa; pagina: Pagina; zap: string; mensagemInicial?: string; onClose: () => void }) {
  const [passo, setPasso] = useState(0);
  const [falecido, setFalecido] = useState("");
  const [assinatura, setAssinatura] = useState("");
  const [mensagem, setMensagem] = useState(mensagemInicial);
  const [pagamento, setPagamento] = useState(pagina.pagamentos[0] ?? "PIX");
  const [tentou, setTentou] = useState(false);
  const sugestoes = pagina.mensagens.filter((m) => m.trim());
  const preco = brl(comDesconto(coroa.valor, coroa.descontoPct));

  const link = useMemo(() => {
    const texto = [
      "Olá! Gostaria de encomendar uma coroa de flores.",
      "",
      `🌸 Coroa ${coroa.tipo === "natural" ? "de flores naturais" : "de flores artificiais"}: ${coroa.tamanho} — ${preco}`,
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
  }, [coroa.tamanho, coroa.tipo, preco, falecido, mensagem, assinatura, pagamento, zap]);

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
          <div className="flex items-center gap-3 rounded-3xl bg-soft/60 p-3">
            <span className="grid h-16 w-16 flex-none place-items-center overflow-hidden rounded-2xl bg-white">
              {coroa.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coroa.fotoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <CoroaArte size={56} />
              )}
            </span>
            <span className="text-sm">
              <b className="block">Coroa {coroa.tamanho}</b>
              <span className="text-muted">{coroa.tipo === "natural" ? "Flores naturais" : "Flores artificiais"} · {preco} · faixa personalizada</span>
            </span>
          </div>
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
              <dt className="text-muted">Coroa</dt><dd className="font-medium">{coroa.tamanho} ({coroa.tipo === "natural" ? "natural" : "artificial"}) — {preco}</dd>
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
        <h2 className="mb-3 px-1 font-semibold">Coroas de flores</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {coroas.filter((c) => c.ativo).map((c) => (
            <div key={c.id} className="rounded-2xl bg-bg/60 p-3">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">{c.tipo === "natural" ? "Natural" : "Artificial"}</span>
              <b className="block text-sm">{c.tamanho}</b>
              <span className="block text-sm">{brl(comDesconto(c.valor, c.descontoPct))}</span>
              {c.tipo === "natural" ? (
                <Badge tone="ok">Sob encomenda</Badge>
              ) : (
                <Badge tone={c.quantidade > 0 ? "ok" : "danger"}>{c.quantidade > 0 ? `${c.quantidade} disponível(is)` : "Esgotada"}</Badge>
              )}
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
            <div className="relative aspect-[4/5] bg-white">
              {u.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.fotoUrl} alt={u.nome} className="h-full w-full object-contain" loading="lazy" />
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
              <img src={aberta.fotoUrl} alt={aberta.nome} className="mx-auto max-h-[60vh] w-auto rounded-3xl object-contain" />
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
