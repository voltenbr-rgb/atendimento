import Link from "next/link";
import { MasterTrigger, SignupForm } from "@/components/landing";
import { Icon, Marca, ThemeToggle } from "@/components/ui";

const TEM = [
  ["doc", "9 documentos em cascata", "Preencha uma vez: Atendimento, SVO, Thanato, Capela, Residência, Orçamento, Ordem de Serviço, Placa e Nota de Falecimento."],
  ["print", "A4 impecável", "Pré-visualização fiel, impressão e PDF em lote, com margens corretas. A placa sai em paisagem."],
  ["box", "Estoque de urnas e coroas", "Fotos comprimidas, valores, descrição do que acompanha, quantidades e descontos flexíveis."],
  ["link", "Link para atendentes", "Consulta rápida no celular com fotos, preços e disponibilidade — sem precisar de login."],
  ["wa", "Página pública para Instagram", "Seu cliente escolhe a coroa, a mensagem e envia o pedido direto no seu WhatsApp."],
  ["building", "Multiunidade e equipe", "Várias lojas por assinante, usuários com permissões por unidade e login simples por nome ou telefone."],
] as const;

const NAO_TEM = [
  "Emissão fiscal (NF-e/NFS-e) ou integração com contabilidade.",
  "Controle financeiro completo (contas a pagar/receber, boletos e conciliação).",
  "Pagamento online dentro da página pública — o pedido é finalizado pelo WhatsApp.",
  "Aplicativo nativo: funciona no navegador, no computador e no celular.",
  "Armazenamento ilimitado de histórico: guardamos os últimos 15 atendimentos por unidade, por até 60 dias.",
];

const POR_QUE = [
  ["Agilidade no plantão", "Em um momento delicado, a família não espera. Digite os dados uma única vez e gere todos os documentos em segundos."],
  ["Menos erros e retrabalho", "Nome, datas e locais se propagam sozinhos para cada documento, com ajuste pontual quando necessário."],
  ["Imagem profissional", "Documentos padronizados com a sua marca, e uma página pública que transmite cuidado e confiança."],
  ["Leve e rápido", "Banco enxuto com rotação automática e imagens otimizadas: ótimo até em celulares simples."],
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-4">
        {/* Barra superior (estilo pílula escura) */}
        <header className="flex items-center justify-between gap-3 rounded-full bg-nav px-3 py-2 pl-4 text-nav-ink">
          <Marca />
          <nav className="hidden items-center gap-1 text-sm md:flex">
            {[["#tem", "O que tem"], ["#nao-tem", "O que não tem"], ["#porque", "Por que ter"], ["#teste", "Teste grátis"]].map(([h, t]) => (
              <a key={h} href={h} className="rounded-full px-3 py-1.5 opacity-80 transition hover:bg-white/10 hover:opacity-100">
                {t}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/entrar" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:brightness-95">
              Entrar
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-[32px] bg-card p-8 sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full bg-soft px-3 py-1 text-xs font-medium text-muted">
              <Icon name="shield" className="h-3.5 w-3.5" /> Teste gratuito por 30 dias
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              Gestão funerária <span className="rounded-2xl bg-accent px-2 text-accent-ink">simples</span>, sóbria e rápida.
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted">
              Do primeiro atendimento à impressão dos documentos, com controle de estoque e uma página pública para o seu Instagram. Tudo em um único sistema, para uma ou várias unidades.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#teste" className="inline-flex h-12 items-center rounded-full bg-nav px-6 text-sm font-semibold text-nav-ink hover:brightness-110">
                Quero testar grátis
              </a>
              <Link href="/entrar" className="inline-flex h-12 items-center rounded-full border border-line px-6 text-sm font-medium hover:bg-soft">
                Já sou cliente
              </Link>
            </div>
          </div>
          {/* Painel ilustrativo */}
          <div className="grid gap-4">
            <div className="rounded-[32px] bg-nav p-6 text-nav-ink">
              <p className="text-xs uppercase tracking-widest opacity-60">Fluxo em cascata</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {["Atendimento", "SVO", "Thanato", "Capela", "Residência", "Orçamento", "Ordem de Serviço", "Placa (paisagem)", "Nota de Falecimento"].map((d, i) => (
                  <li key={d} className="flex items-center gap-3">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-ink">{i + 1}</span>
                    {d}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-[28px] bg-accent p-5 text-accent-ink">
                <p className="text-3xl font-semibold">15</p>
                <p className="text-xs">atendimentos por unidade, rotação automática</p>
              </div>
              <div className="rounded-[28px] bg-card p-5">
                <p className="text-3xl font-semibold">A4</p>
                <p className="text-xs text-muted">impressão e PDF sem cortes</p>
              </div>
            </div>
          </div>
        </section>

        {/* O que tem */}
        <section id="tem" className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-semibold">O que o sistema tem</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEM.map(([icon, t, d]) => (
              <div key={t} className="rounded-[28px] bg-card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-soft text-accent-strong">
                  <Icon name={icon} />
                </span>
                <h3 className="mt-4 font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* O que não tem */}
        <section id="nao-tem" className="mt-12 scroll-mt-6 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="rounded-[32px] bg-nav p-8 text-nav-ink">
            <h2 className="text-2xl font-semibold">O que não tem</h2>
            <p className="mt-3 text-sm opacity-75">Transparência desde o início: preferimos alinhar expectativas a prometer o que não entregamos.</p>
          </div>
          <ul className="grid gap-3 rounded-[32px] bg-card p-6">
            {NAO_TEM.map((t) => (
              <li key={t} className="flex gap-3 text-sm">
                <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-soft text-muted">
                  <Icon name="x" className="h-3 w-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </section>

        {/* Por que ter */}
        <section id="porque" className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-semibold">Por que ter no dia a dia da funerária</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {POR_QUE.map(([t, d]) => (
              <div key={t} className="flex gap-4 rounded-[28px] bg-card p-6">
                <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full bg-accent-strong" />
                <div>
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cadastro */}
        <section id="teste" className="mt-12 scroll-mt-6 grid gap-4 lg:grid-cols-[1fr_1.3fr]">
          <div className="rounded-[32px] bg-accent p-8 text-accent-ink">
            <h2 className="text-2xl font-semibold">Teste grátis por 30 dias</h2>
            <p className="mt-3 text-sm">Crie sua conta em menos de um minuto. Você será o supervisor da sua funerária e poderá cadastrar sua equipe.</p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Todos os documentos liberados", "Estoque, link de atendentes e página pública", "Login simples por nome ou telefone"].map((i) => (
                <li key={i} className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4" /> {i}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[32px] bg-card p-6 sm:p-8">
            <SignupForm />
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs text-muted">
          <span>© {new Date().getFullYear()} Arca Gestão. Todos os direitos reservados.</span>
          <MasterTrigger />
        </footer>
      </div>
    </div>
  );
}
