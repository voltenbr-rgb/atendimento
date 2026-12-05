"use client";
/** Painel Master (Super ADM): gestão de assinantes, limites de unidades e acessos. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge, Btn, Card, Field, Icon, Input, Marca, Modal, Spinner, ThemeToggle, useToast } from "@/components/ui";
import { ApiError, api, fmtData, fmtTel, tokens } from "@/lib/client";

type F = {
  id: number;
  nome: string;
  responsavel: string;
  telefone: string;
  email: string;
  status: string;
  statusEfetivo: "teste" | "ativo" | "bloqueado" | "vencido";
  diasRestantes: number | null;
  trialEndsAt: string | null;
  validoAte: string | null;
  maxLojas: number;
  lojasCriadas: number;
  usuarios: number;
  atendimentos: number;
  createdAt: string;
};

const TONE = { teste: "warn", ativo: "ok", bloqueado: "danger", vencido: "danger" } as const;
const LABEL = { teste: "Teste 30 dias", ativo: "Ativo", bloqueado: "Bloqueado", vencido: "Vencido" } as const;

export default function MasterPage() {
  const router = useRouter();
  const toast = useToast();
  const [lista, setLista] = useState<F[] | null>(null);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [busy, setBusy] = useState<number | null>(null);
  const [senhaOpen, setSenhaOpen] = useState(false);
  const [limiteDe, setLimiteDe] = useState<F | null>(null);

  const sair = useCallback(() => {
    tokens.clear(true);
    router.push("/");
  }, [router]);

  const carregar = useCallback(async () => {
    try {
      const r = await api<{ funerarias: F[] }>("/api/master/funerarias", { master: true });
      setLista(r.funerarias);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) sair();
      else toast((e as Error).message, "erro");
    }
  }, [sair, toast]);

  useEffect(() => {
    if (!tokens.get(true)) {
      router.replace("/");
      return;
    }
    carregar();
  }, [carregar, router]);

  async function acao(f: F, acao: string, extra: Record<string, unknown> = {}, msg = "Atualizado") {
    setBusy(f.id);
    try {
      await api("/api/master/funerarias", { method: "PATCH", body: { id: f.id, acao, ...extra }, master: true });
      toast(msg);
      await carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setBusy(null);
    }
  }

  async function excluir(f: F) {
    if (!confirm(`Excluir "${f.nome}" e TODOS os dados? Esta ação não pode ser desfeita.`)) return;
    setBusy(f.id);
    try {
      await api(`/api/master/funerarias?id=${f.id}`, { method: "DELETE", master: true });
      toast("Assinante excluído");
      await carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setBusy(null);
    }
  }

  const visiveis = (lista ?? []).filter(
    (f) =>
      (filtro === "todos" || f.statusEfetivo === filtro) &&
      `${f.nome} ${f.responsavel} ${f.telefone}`.toLowerCase().includes(busca.toLowerCase()),
  );
  const cont = (s: string) => (lista ?? []).filter((f) => f.statusEfetivo === s).length;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-4">
      <header className="flex items-center justify-between gap-3 rounded-full bg-nav px-3 py-2 pl-4 text-nav-ink">
        <div className="flex items-center gap-3">
          <Marca />
          <span className="hidden rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-ink sm:inline">Super ADM</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setSenhaOpen(true)} className="rounded-full bg-white/10 px-3 py-2 text-xs hover:bg-white/20">
            Alterar senha
          </button>
          <Link href="/" className="hidden rounded-full bg-white/10 px-3 py-2 text-xs hover:bg-white/20 sm:block">
            Site
          </Link>
          <button onClick={sair} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="Sair">
            <Icon name="out" className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total de assinantes", lista?.length ?? 0, "bg-card"],
          ["Em teste", cont("teste"), "bg-card"],
          ["Ativos", cont("ativo"), "bg-accent text-accent-ink"],
          ["Bloqueados / vencidos", cont("bloqueado") + cont("vencido"), "bg-nav text-nav-ink"],
        ].map(([t, n, c]) => (
          <div key={t as string} className={`rounded-[28px] p-5 ${c}`}>
            <p className="text-3xl font-semibold">{n}</p>
            <p className="text-xs opacity-70">{t}</p>
          </div>
        ))}
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-lg font-semibold">Funerárias / assinantes</h1>
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nome ou telefone…" className="!w-56" />
          <div className="flex gap-1 rounded-full bg-soft p-1 text-xs">
            {["todos", "teste", "ativo", "bloqueado", "vencido"].map((s) => (
              <button key={s} onClick={() => setFiltro(s)} className={`rounded-full px-3 py-1.5 capitalize ${filtro === s ? "bg-nav text-nav-ink" : "text-muted"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {!lista ? (
          <div className="grid place-items-center py-16 text-muted"><Spinner className="h-6 w-6" /></div>
        ) : visiveis.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">Nenhum assinante encontrado.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {visiveis.map((f) => (
              <li key={f.id} className="anim-in rounded-3xl border border-line bg-bg/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{f.nome}</h3>
                      <Badge tone={TONE[f.statusEfetivo]}>{LABEL[f.statusEfetivo]}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {f.responsavel} · {fmtTel(f.telefone)} {f.email && `· ${f.email}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-center text-xs text-muted">
                    <div><b className="block text-base text-ink">{f.lojasCriadas}/{f.maxLojas}</b>unidades</div>
                    <div><b className="block text-base text-ink">{f.usuarios}</b>usuários</div>
                    <div><b className="block text-base text-ink">{f.atendimentos}</b>atend.</div>
                    <div>
                      <b className="block text-base text-ink">{f.diasRestantes === null ? "—" : f.diasRestantes < 0 ? "vencido" : `${f.diasRestantes}d`}</b>
                      {f.status === "ativo" ? `até ${fmtData(f.validoAte?.slice(0, 10))}` : `teste até ${fmtData(f.trialEndsAt?.slice(0, 10))}`}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {busy === f.id && <Spinner />}
                  <Btn size="sm" variant="primary" onClick={() => acao(f, f.status === "ativo" ? "renovar" : "ativar", { dias: 30 }, "Plano ativo por +30 dias")}>
                    {f.status === "ativo" ? "Renovar +30d" : "Ativar 30d"}
                  </Btn>
                  <Btn size="sm" variant="soft" onClick={() => acao(f, "ativar", { dias: 365 }, "Plano ativo por +1 ano")}>+1 ano</Btn>
                  <Btn size="sm" variant="soft" onClick={() => acao(f, "teste", { dias: 30 }, "Novo teste de 30 dias")}>Reiniciar teste</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => setLimiteDe(f)}>Limite de unidades</Btn>
                  {f.status === "bloqueado" ? (
                    <Btn size="sm" variant="ghost" onClick={() => acao(f, "desbloquear", {}, "Acesso liberado")}>Desbloquear</Btn>
                  ) : (
                    <Btn size="sm" variant="danger" onClick={() => acao(f, "bloquear", {}, "Acesso bloqueado")}>Bloquear</Btn>
                  )}
                  <Btn size="sm" variant="danger" onClick={() => excluir(f)} className="ml-auto"><Icon name="trash" className="h-3.5 w-3.5" /></Btn>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <LimiteModal f={limiteDe} onClose={() => setLimiteDe(null)} onSave={(n) => { const f = limiteDe!; setLimiteDe(null); acao(f, "limite", { maxLojas: n }, "Limite atualizado"); }} />
      <SenhaModal open={senhaOpen} onClose={() => setSenhaOpen(false)} />
    </div>
  );
}

function LimiteModal({ f, onClose, onSave }: { f: F | null; onClose: () => void; onSave: (n: number) => void }) {
  const [n, setN] = useState(1);
  useEffect(() => { if (f) setN(f.maxLojas); }, [f]);
  return (
    <Modal open={!!f} onClose={onClose} title={`Unidades permitidas — ${f?.nome ?? ""}`} size="sm"
      footer={<><Btn onClick={onClose}>Cancelar</Btn><Btn variant="primary" onClick={() => onSave(n)}>Salvar</Btn></>}>
      <Field label="Quantidade máxima de lojas/unidades">
        <Input type="number" min={1} max={500} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </Field>
      <p className="mt-2 text-xs text-muted">Atualmente criadas: {f?.lojasCriadas}. Reduzir o limite não remove unidades existentes.</p>
    </Modal>
  );
}

function SenhaModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [loading, setLoading] = useState(false);
  async function salvar(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api("/api/master/auth", { method: "PUT", body: { atual, nova }, master: true });
      toast("Senha Master alterada");
      setAtual(""); setNova(""); onClose();
    } catch (err) {
      toast((err as Error).message, "erro");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Alterar senha Master" size="sm">
      <form onSubmit={salvar} className="grid gap-3">
        <Field label="Senha atual"><Input required type="password" value={atual} onChange={(e) => setAtual(e.target.value)} /></Field>
        <Field label="Nova senha"><Input required type="password" minLength={4} value={nova} onChange={(e) => setNova(e.target.value)} /></Field>
        <Btn type="submit" variant="primary" loading={loading}>Salvar nova senha</Btn>
      </form>
    </Modal>
  );
}
