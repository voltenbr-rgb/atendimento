"use client";
/** Modal "Link da Página": configura a página pública (coroas, WhatsApp, planos, mensagens). */
import { useEffect, useState } from "react";
import { Btn, Field, Icon, Input, Modal, Spinner, Switch, Textarea, useToast } from "@/components/ui";
import { CoroasEditor, copiar } from "@/components/app/estoque";
import type { Coroa, Loja } from "@/components/app/types";
import { api } from "@/lib/client";

type Plano = { nome: string; descricao: string; preco: string; itens: string[] };
type Pagina = {
  titulo: string;
  subtitulo: string;
  whatsappCoroas: string;
  whatsappPlanos: string;
  planos: Plano[];
  mensagens: string[];
  pagamentos: string[];
  ativa: boolean;
};

const TABS = [
  ["coroas", "Coroas"],
  ["planos", "Planos"],
  ["mensagens", "Mensagens"],
  ["geral", "Geral"],
] as const;

export function PaginaModal({ loja, onClose }: { loja: Loja; onClose: () => void }) {
  const toast = useToast();
  const [p, setP] = useState<Pagina | null>(null);
  const [coroas, setCoroas] = useState<Coroa[]>([]);
  const [slug, setSlug] = useState(loja.slug);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("coroas");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ pagina: Pagina; coroas: Coroa[]; slug: string }>(`/api/pagina?lojaId=${loja.id}`)
      .then((r) => {
        const planos = [...r.pagina.planos];
        while (planos.length < 3) planos.push({ nome: "", descricao: "", preco: "", itens: [] });
        const mensagens = [...r.pagina.mensagens];
        while (mensagens.length < 10) mensagens.push("");
        setP({ ...r.pagina, planos, mensagens });
        setCoroas(r.coroas);
        setSlug(r.slug);
      })
      .catch((e) => {
        toast((e as Error).message, "erro");
        onClose();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loja.id]);

  const url = typeof window !== "undefined" ? `${location.origin}/p/${slug}` : `/p/${slug}`;

  async function salvar() {
    if (!p) return;
    setSaving(true);
    try {
      await api("/api/pagina", { method: "PUT", body: { lojaId: loja.id, ...p } });
      toast("Página pública atualizada");
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSaving(false);
    }
  }

  const upd = (patch: Partial<Pagina>) => setP((s) => (s ? { ...s, ...patch } : s));
  const setPlano = (i: number, patch: Partial<Plano>) => p && upd({ planos: p.planos.map((x, idx) => (idx === i ? { ...x, ...patch } : x)) });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Link da Página pública"
      footer={
        <>
          <Btn onClick={onClose}>Fechar</Btn>
          <Btn variant="primary" loading={saving} onClick={salvar} disabled={!p}>Salvar página</Btn>
        </>
      }
    >
      {!p ? (
        <div className="grid place-items-center py-16 text-muted"><Spinner className="h-6 w-6" /></div>
      ) : (
        <div className="grid gap-5">
          {/* Link */}
          <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-soft p-3">
            <Icon name="link" className="ml-2 h-4 w-4 text-muted" />
            <input readOnly value={url} className="min-w-0 flex-1 bg-transparent text-sm outline-none" onFocus={(e) => e.target.select()} />
            <Btn size="sm" variant="primary" onClick={async () => toast((await copiar(url)) ? "Link copiado — cole na bio do Instagram" : url)}>Copiar</Btn>
            <a href={`/p/${slug}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-full border border-line bg-card px-3 text-xs hover:bg-soft">Abrir</a>
          </div>

          <div className="flex gap-1 rounded-full bg-soft p-1 text-sm">
            {TABS.map(([k, t]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full px-3 py-2 ${tab === k ? "bg-nav font-medium text-nav-ink" : "text-muted"}`}>{t}</button>
            ))}
          </div>

          {tab === "coroas" && (
            <div className="grid gap-4">
              <Field label="WhatsApp para atendimento de coroas (com DDD)">
                <Input value={p.whatsappCoroas} onChange={(e) => upd({ whatsappCoroas: e.target.value })} placeholder="(11) 99999-0000" />
              </Field>
              <div>
                <p className="mb-2 text-sm font-semibold">Tamanhos, preços e disponibilidade</p>
                <CoroasEditor lojaId={loja.id} inicial={coroas} onSaved={setCoroas} />
              </div>
            </div>
          )}

          {tab === "planos" && (
            <div className="grid gap-4">
              <Field label="WhatsApp para atendimento de planos (com DDD)">
                <Input value={p.whatsappPlanos} onChange={(e) => upd({ whatsappPlanos: e.target.value })} placeholder="(11) 98888-0000" />
              </Field>
              <div className="grid gap-3 md:grid-cols-3">
                {p.planos.map((pl, i) => (
                  <div key={i} className="grid content-start gap-2 rounded-3xl border border-line p-3">
                    <p className="text-xs font-semibold text-muted">Plano {i + 1}</p>
                    <Input placeholder="Nome" value={pl.nome} onChange={(e) => setPlano(i, { nome: e.target.value })} />
                    <Input placeholder="Preço (ex.: R$ 49/mês)" value={pl.preco} onChange={(e) => setPlano(i, { preco: e.target.value })} />
                    <Textarea rows={2} placeholder="Descrição curta" value={pl.descricao} onChange={(e) => setPlano(i, { descricao: e.target.value })} />
                    <Textarea rows={4} placeholder={"Itens (um por linha)"} value={pl.itens.join("\n")} onChange={(e) => setPlano(i, { itens: e.target.value.split("\n") })} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "mensagens" && (
            <div className="grid gap-2">
              <p className="text-xs text-muted">Até 10 mensagens prontas que o cliente escolhe com um clique (ele também pode digitar a própria).</p>
              {p.mensagens.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-soft text-xs font-bold">{i + 1}</span>
                  <Input value={m} onChange={(e) => upd({ mensagens: p.mensagens.map((x, idx) => (idx === i ? e.target.value : x)) })} />
                </div>
              ))}
            </div>
          )}

          {tab === "geral" && (
            <div className="grid gap-3">
              <Field label="Título da página"><Input value={p.titulo} onChange={(e) => upd({ titulo: e.target.value })} /></Field>
              <Field label="Subtítulo"><Textarea rows={2} value={p.subtitulo} onChange={(e) => upd({ subtitulo: e.target.value })} /></Field>
              <Field label="Formas de pagamento oferecidas (separe por vírgula)">
                <Input value={p.pagamentos.join(", ")} onChange={(e) => upd({ pagamentos: e.target.value.split(",").map((s) => s.trimStart()) })} />
              </Field>
              <Switch checked={p.ativa} onChange={(v) => upd({ ativa: v })} label="Página pública ativa" />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
