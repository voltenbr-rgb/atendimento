"use client";
/**
 * PWA: registra o service worker, captura o convite de instalação do navegador
 * e oferece botão/cartão "Instalar app" com instruções para iPhone e outros navegadores.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Btn, Icon, Modal } from "@/components/ui";

type ConviteInstalacao = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let convite: ConviteInstalacao | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Montado no layout raiz: registra o service worker e guarda o convite de instalação. */
export function PwaRegistrar() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const onConvite = (e: Event) => {
      e.preventDefault();
      convite = e as ConviteInstalacao;
      avisar();
    };
    const onInstalado = () => {
      convite = null;
      try {
        localStorage.setItem("arca_app_instalado", "1");
      } catch {
        /* sem armazenamento */
      }
      avisar();
    };
    window.addEventListener("beforeinstallprompt", onConvite);
    window.addEventListener("appinstalled", onInstalado);
    return () => {
      window.removeEventListener("beforeinstallprompt", onConvite);
      window.removeEventListener("appinstalled", onInstalado);
    };
  }, []);
  return null;
}

export function usePwa() {
  const [, render] = useState(0);
  const [instalado, setInstalado] = useState(true);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const f = () => {
      render((n) => n + 1);
      setInstalado(estaInstalado());
    };
    ouvintes.add(f);
    setInstalado(estaInstalado());
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    return () => {
      ouvintes.delete(f);
    };
  }, []);

  async function instalar(): Promise<boolean> {
    if (!convite) return false;
    await convite.prompt();
    const r = await convite.userChoice;
    convite = null;
    render((n) => n + 1);
    return r.outcome === "accepted";
  }

  return { instalado, podeInstalar: !!convite, ios, instalar };
}

function estaInstalado(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

/** Instruções quando o navegador não oferece o botão automático (iPhone, Safari, Firefox…). */
function ComoInstalar({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} size="sm" title="Instalar o Arca Gestão" footer={<Btn variant="primary" onClick={onClose}>Entendi</Btn>}>
      <div className="grid gap-4 text-sm">
        {ios ? (
          <ol className="grid gap-3">
            <Passo n={1}>Abra este endereço no <b>Safari</b>.</Passo>
            <Passo n={2}>Toque no botão <b>Compartilhar</b> (quadrado com seta para cima), na barra de baixo.</Passo>
            <Passo n={3}>Role e toque em <b>Adicionar à Tela de Início</b>.</Passo>
            <Passo n={4}>Confirme em <b>Adicionar</b>. O ícone do Arca Gestão aparece junto aos seus apps.</Passo>
          </ol>
        ) : (
          <>
            <div>
              <p className="mb-2 font-semibold">No celular Android (Chrome)</p>
              <ol className="grid gap-3">
                <Passo n={1}>Toque nos <b>três pontinhos</b> no canto de cima.</Passo>
                <Passo n={2}>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</Passo>
              </ol>
            </div>
            <div>
              <p className="mb-2 font-semibold">No computador (Chrome ou Edge)</p>
              <ol className="grid gap-3">
                <Passo n={1}>Clique no ícone de <b>instalar</b> no lado direito da barra de endereço.</Passo>
                <Passo n={2}>Confirme em <b>Instalar</b>. O app abre em janela própria, como um programa.</Passo>
              </ol>
            </div>
          </>
        )}
        <p className="rounded-2xl bg-soft p-3 text-xs text-muted">Instalado, o painel abre direto da tela inicial, em tela cheia, sem precisar digitar o endereço.</p>
      </div>
    </Modal>
  );
}

function Passo({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

/** Botão compacto para a barra do painel. Some quando o app já está instalado. */
export function BotaoInstalar({ className = "" }: { className?: string }) {
  const { instalado, podeInstalar, ios, instalar } = usePwa();
  const [ajuda, setAjuda] = useState(false);
  if (instalado) return null;
  return (
    <>
      <button
        onClick={async () => {
          if (podeInstalar) await instalar();
          else setAjuda(true);
        }}
        title="Instalar o app neste aparelho"
        className={`flex h-9 items-center gap-2 rounded-full bg-white/10 px-3 text-sm hover:bg-white/20 ${className}`}
      >
        <Icon name="download" className="h-4 w-4" />
        <span className="hidden lg:inline">Instalar app</span>
      </button>
      {ajuda && <ComoInstalar ios={ios} onClose={() => setAjuda(false)} />}
    </>
  );
}

/** Cartão de boas-vindas convidando a instalar (pode ser dispensado). */
export function CartaoInstalar() {
  const { instalado, podeInstalar, ios, instalar } = usePwa();
  const [fechado, setFechado] = useState(true);
  const [ajuda, setAjuda] = useState(false);

  useEffect(() => {
    try {
      setFechado(localStorage.getItem("arca_cartao_instalar") === "fechado");
    } catch {
      setFechado(false);
    }
  }, []);

  if (instalado || fechado) return null;
  const fechar = () => {
    setFechado(true);
    try {
      localStorage.setItem("arca_cartao_instalar", "fechado");
    } catch {
      /* sem armazenamento */
    }
  };

  return (
    <div className="anim-in mt-3 flex flex-wrap items-center gap-4 rounded-[28px] bg-nav p-4 text-nav-ink sm:flex-nowrap sm:p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" className="h-12 w-12 flex-none rounded-2xl" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Instale o Arca Gestão no seu aparelho</p>
        <p className="text-xs opacity-70">Abra o painel direto da tela inicial do celular ou como programa no computador, em tela cheia.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={fechar} className="h-10 rounded-full px-4 text-sm opacity-70 hover:bg-white/10 hover:opacity-100">Agora não</button>
        <button
          onClick={async () => {
            if (podeInstalar) {
              if (await instalar()) fechar();
            } else setAjuda(true);
          }}
          className="flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink hover:brightness-95"
        >
          <Icon name="download" className="h-4 w-4" /> Instalar app
        </button>
      </div>
      {ajuda && <ComoInstalar ios={ios} onClose={() => setAjuda(false)} />}
    </div>
  );
}
