"use client";
/** Shell do painel: autenticação, navegação por pílula, troca de unidade e bloqueio por status. */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AtendimentosView } from "@/components/app/atendimentos";
import { EquipeView } from "@/components/app/equipe";
import { EstoqueView } from "@/components/app/estoque";
import { PaginaModal } from "@/components/app/pagina-modal";
import { PerfilView } from "@/components/app/perfil";
import { Tutorial, useTutorial } from "@/components/app/tutorial";
import { ModelosView } from "@/components/app/modelos";
import { BotaoInstalar, CartaoInstalar } from "@/components/pwa";
import type { Me } from "@/components/app/types";
import { Badge, Icon, Spinner, ThemeToggle } from "@/components/ui";
import { ApiError, api, tokens } from "@/lib/client";

type Tab = "atendimentos" | "documentos" | "estoque" | "equipe" | "perfil";

export default function PainelPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("atendimentos");
  const [lojaId, setLojaId] = useState<number | null>(null);
  const [paginaOpen, setPaginaOpen] = useState(false);
  const [erro, setErro] = useState("");
  const tutorial = useTutorial();
  const [avisoTesteFechado, setAvisoTesteFechado] = useState(false);
  useEffect(() => {
    try {
      setAvisoTesteFechado(sessionStorage.getItem("arca_aviso_teste") === "fechado");
    } catch {
      /* sem armazenamento */
    }
  }, []);

  const sair = useCallback(() => {
    tokens.clear();
    router.push("/entrar");
  }, [router]);

  const refreshMe = useCallback(async () => {
    try {
      const r = await api<Me>("/api/auth/me");
      setMe(r);
      setLojaId((cur) => {
        const salvo = Number(localStorage.getItem("vg_loja"));
        const alvo = cur ?? salvo;
        return r.lojas.some((l) => l.id === alvo) ? alvo : (r.lojas[0]?.id ?? null);
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) sair();
      else setErro((e as Error).message);
    }
  }, [sair]);

  useEffect(() => {
    if (!tokens.get()) {
      router.replace("/entrar");
      return;
    }
    refreshMe();
  }, [refreshMe, router]);

  if (erro) return <div className="grid min-h-screen place-items-center p-6 text-danger">{erro}</div>;
  if (!me) return <div className="grid min-h-screen place-items-center text-muted"><Spinner className="h-7 w-7" /></div>;

  /* Acesso bloqueado ou vencido */
  if (me.funeraria.status === "bloqueado" || me.funeraria.status === "vencido") {
    return (
      <main className="mx-auto grid min-h-screen max-w-md content-center gap-4 px-4 text-center">
        <div className="rounded-[32px] bg-card p-8">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-danger/10 text-danger"><Icon name="lock" className="h-6 w-6" /></span>
          <h1 className="mt-4 text-xl font-semibold">{me.funeraria.status === "bloqueado" ? "Acesso bloqueado" : "Período vencido"}</h1>
          <p className="mt-2 text-sm text-muted">
            O acesso de <b>{me.funeraria.nome}</b> está {me.funeraria.status === "bloqueado" ? "bloqueado" : "com o prazo vencido"}. Entre em contato com o administrador do sistema para ativar ou renovar o plano.
          </p>
          <button onClick={sair} className="mt-6 h-11 rounded-full bg-nav px-6 text-sm text-nav-ink">Sair</button>
        </div>
      </main>
    );
  }

  const loja = me.lojas.find((l) => l.id === lojaId);
  const p = me.usuario.permissoes;
  const sup = me.usuario.role === "supervisor";
  const tabs: [Tab, string, string][] = [
    ["atendimentos", "Atendimentos", "doc"],
    ...(sup || p.perfil ? ([["documentos", "Documentos", "edit"]] as [Tab, string, string][]) : []),
    ["estoque", "Estoque", "box"],
    ...(sup ? ([["equipe", "Equipe", "users"]] as [Tab, string, string][]) : []),
    ...(p.perfil ? ([["perfil", "Perfil", "building"]] as [Tab, string, string][]) : []),
  ];

  if (!loja) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm rounded-[28px] bg-card p-8">
          <p className="text-sm text-muted">Seu usuário ainda não foi vinculado a nenhuma unidade. Peça ao supervisor para liberar o acesso.</p>
          <button onClick={sair} className="mt-4 h-10 rounded-full bg-nav px-5 text-sm text-nav-ink">Sair</button>
        </div>
      </main>
    );
  }

  const nomeLoja = loja.nomeFantasia || loja.nome;

  return (
    <div className={`mx-auto px-3 pb-10 pt-3 sm:px-4 ${tab === "atendimentos" ? "max-w-[1680px]" : "max-w-7xl"}`}>
      {/* Barra superior em pílula */}
      <header className="flex flex-wrap items-center gap-2 rounded-[32px] bg-nav p-2 text-nav-ink sm:flex-nowrap sm:rounded-full">
        <div className="flex items-center gap-2 pl-1">
          {loja.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={loja.logoUrl} alt="" className="h-9 w-9 rounded-full bg-white object-cover" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-bold text-accent-ink">{nomeLoja.slice(0, 1).toUpperCase()}</span>
          )}
          <div className="hidden leading-tight sm:block">
            <p className="max-w-40 truncate text-sm font-semibold">{nomeLoja}</p>
            <p className="text-[11px] opacity-60">Arca Gestão</p>
          </div>
        </div>

        <nav className="scroll-thin order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto sm:flex-1 sm:justify-center">
          {tabs.map(([k, t, ic]) => (
            <button key={k} onClick={() => setTab(k)} className={`flex flex-none items-center gap-2 rounded-full px-4 py-2 text-sm transition ${tab === k ? "bg-accent font-semibold text-accent-ink" : "opacity-80 hover:bg-white/10 hover:opacity-100"}`}>
              <Icon name={ic} className="h-4 w-4" /> {t}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {me.lojas.length > 1 && (
            <select
              value={loja.id}
              onChange={(e) => { setLojaId(Number(e.target.value)); localStorage.setItem("vg_loja", e.target.value); }}
              className="h-9 max-w-36 rounded-full border-0 bg-white/10 px-3 text-xs text-nav-ink outline-none"
              aria-label="Unidade"
            >
              {me.lojas.map((l) => <option key={l.id} value={l.id} className="text-black">{l.nomeFantasia || l.nome}</option>)}
            </select>
          )}
          {p.pagina && (
            <button onClick={() => setPaginaOpen(true)} className="flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink hover:brightness-95">
              <Icon name="link" className="h-4 w-4" /> <span className="hidden sm:inline">Link da Página</span>
            </button>
          )}
          <BotaoInstalar />
          <button onClick={tutorial.abrir} title="Como usar" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <Icon name="help" className="h-4 w-4" />
          </button>
          <ThemeToggle />
          <button onClick={sair} title={`Sair (${me.usuario.nome})`} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <Icon name="out" className="h-4 w-4" />
          </button>
        </div>
      </header>

      {me.funeraria.status === "teste" && !avisoTesteFechado && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-full bg-accent/40 py-1.5 pl-5 pr-1.5 text-xs">
          <span>Período de teste gratuito — {me.funeraria.diasRestantes ?? 0} dia(s) restante(s).</span>
          <span className="flex items-center gap-2">
            <Badge tone="warn">Teste</Badge>
            <button
              onClick={() => {
                setAvisoTesteFechado(true);
                try {
                  sessionStorage.setItem("arca_aviso_teste", "fechado");
                } catch {
                  /* sem armazenamento */
                }
              }}
              aria-label="Fechar aviso"
              title="Fechar"
              className="grid h-7 w-7 place-items-center rounded-full hover:bg-black/10"
            >
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      )}

      <CartaoInstalar />

      <main className="mt-4">
        {tab === "atendimentos" && <AtendimentosView key={loja.id} loja={loja} me={me} refreshMe={refreshMe} />}
        {tab === "documentos" && (sup || p.perfil) && <ModelosView key={loja.id} loja={loja} me={me} refreshMe={refreshMe} />}
        {tab === "estoque" && <EstoqueView key={loja.id} loja={loja} me={me} refreshMe={refreshMe} />}
        {tab === "equipe" && sup && <EquipeView me={me} refreshMe={refreshMe} />}
        {tab === "perfil" && p.perfil && <PerfilView key={loja.id} loja={loja} me={me} refreshMe={refreshMe} />}
      </main>

      {paginaOpen && <PaginaModal loja={loja} onClose={() => setPaginaOpen(false)} />}
      {tutorial.aberto && <Tutorial onClose={tutorial.fechar} />}
    </div>
  );
}
