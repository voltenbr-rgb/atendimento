"use client";
/** Atendimentos: lista (fila circular 15/60 dias) e editor com documentos em cascata. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Btn, Card, Field, Icon, Input, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { DocModal, DocOutput, type Job } from "@/components/docs-ui";
import { toEmpresa, type Loja, type Urna, type ViewProps } from "@/components/app/types";
import { DOCS, GRUPOS, novoAtendimento, totalItens, type AtendimentoDados, type DocKey, type FieldDef } from "@/lib/fields";
import { api, brl, comDesconto, tempoRelativo } from "@/lib/client";

type Item = { id: number; numero: number; titularNome: string; falecidoNome: string; createdAt: string; updatedAt: string };

export function AtendimentosView({ loja, me }: ViewProps) {
  const toast = useToast();
  const [lista, setLista] = useState<Item[] | null>(null);
  const [limite, setLimite] = useState(15);
  const [dias, setDias] = useState(60);
  const [editando, setEditando] = useState<{ id: number | null } | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await api<{ atendimentos: Item[]; limite: number; dias: number }>(`/api/atendimentos?lojaId=${loja.id}`);
      setLista(r.atendimentos);
      setLimite(r.limite);
      setDias(r.dias);
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }, [loja.id, toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function excluir(i: Item) {
    if (!confirm(`Excluir o atendimento Nº ${i.numero}?`)) return;
    try {
      await api(`/api/atendimentos/${i.id}`, { method: "DELETE" });
      toast("Atendimento excluído");
      carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }

  if (editando)
    return (
      <AtendimentoEditor
        loja={loja}
        id={editando.id}
        onBack={() => {
          setEditando(null);
          carregar();
        }}
      />
    );

  const usados = lista?.length ?? 0;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Card className="anim-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Atendimentos</h1>
            <p className="text-sm text-muted">Olá, {me.usuario.nome.split(" ")[0]}. Histórico recente da unidade.</p>
          </div>
          <Btn variant="primary" onClick={() => setEditando({ id: null })}>
            <Icon name="plus" className="h-4 w-4" /> Novo atendimento
          </Btn>
        </div>

        {!lista ? (
          <div className="grid place-items-center py-16 text-muted"><Spinner className="h-6 w-6" /></div>
        ) : lista.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-line py-14 text-center">
            <p className="text-sm text-muted">Nenhum atendimento ainda.</p>
            <Btn className="mt-4" variant="dark" onClick={() => setEditando({ id: null })}>Iniciar primeiro atendimento</Btn>
          </div>
        ) : (
          <ul className="mt-5 grid gap-2.5">
            {lista.map((i) => (
              <li key={i.id} className="group flex items-center gap-3 rounded-3xl bg-bg/60 p-3 pr-4 transition hover:bg-soft">
                <button onClick={() => setEditando({ id: i.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-accent text-sm font-bold text-accent-ink">{String(i.numero).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <b className="block truncate text-sm">{i.falecidoNome || "Falecido(a) não informado"}</b>
                    <span className="block truncate text-xs text-muted">Titular: {i.titularNome || "—"}</span>
                  </span>
                </button>
                <span className="hidden text-xs text-muted sm:block">{tempoRelativo(i.createdAt)}</span>
                <button onClick={() => excluir(i)} title="Excluir" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid content-start gap-4">
        <Card className="anim-in bg-nav text-nav-ink">
          <p className="text-xs uppercase tracking-widest opacity-60">Retenção automática</p>
          <p className="mt-2 text-4xl font-semibold">
            {usados}<span className="text-lg opacity-60">/{limite}</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.min(100, (usados / limite) * 100)}%` }} />
          </div>
          <p className="mt-3 text-xs opacity-70">
            Mantemos os últimos {limite} atendimentos por unidade, por até {dias} dias. Ao salvar um novo, os mais antigos são removidos automaticamente.
          </p>
        </Card>
        <Card className="anim-in">
          <p className="text-sm font-semibold">Documentos disponíveis</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {DOCS.map((d) => <Badge key={d.key}>{d.titulo}</Badge>)}
          </div>
          <p className="mt-3 text-xs text-muted">Preencha uma vez; os dados se propagam para todos os documentos.</p>
        </Card>
      </div>
    </div>
  );
}

/* ====================== Editor ====================== */

function Campo({ f, value, onChange }: { f: FieldDef; value: string; onChange: (v: string) => void }) {
  const props = { value, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <Field label={f.label} className={f.span === 2 ? "sm:col-span-2" : ""}>
      {f.type === "textarea" ? (
        <Textarea {...props} />
      ) : f.type === "select" ? (
        <Select {...props}>
          <option value="">Selecione…</option>
          {f.options?.map((o) => <option key={o}>{o}</option>)}
        </Select>
      ) : (
        <Input type={f.type === "tel" ? "tel" : (f.type ?? "text")} {...props} />
      )}
    </Field>
  );
}

function AtendimentoEditor({ loja, id: idInicial, onBack }: { loja: Loja; id: number | null; onBack: () => void }) {
  const toast = useToast();
  const [id, setId] = useState<number | null>(idInicial);
  const [numero, setNumero] = useState<number | undefined>();
  const [dados, setDados] = useState<AtendimentoDados | null>(idInicial ? null : novoAtendimento());
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [sel, setSel] = useState<Set<DocKey>>(new Set());
  const [modal, setModal] = useState<DocKey | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [urnas, setUrnas] = useState<Urna[]>([]);
  const [aberto, setAberto] = useState<string>("titular");

  useEffect(() => {
    if (idInicial) {
      api<{ atendimento: { numero: number; dados: AtendimentoDados } }>(`/api/atendimentos/${idInicial}`)
        .then((r) => {
          setNumero(r.atendimento.numero);
          setDados({ ...novoAtendimento(), ...r.atendimento.dados });
        })
        .catch((e) => {
          toast((e as Error).message, "erro");
          onBack();
        });
    }
    api<{ urnas: Urna[] }>(`/api/estoque?lojaId=${loja.id}`).then((r) => setUrnas(r.urnas)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const empresa = useMemo(() => toEmpresa(loja), [loja]);

  if (!dados) return <div className="grid place-items-center py-24 text-muted"><Spinner className="h-7 w-7" /></div>;

  const mudar = (d: AtendimentoDados) => {
    setDados(d);
    setDirty(true);
  };
  const setCampo = (k: string, v: string) => mudar({ ...dados, campos: { ...dados.campos, [k]: v } });

  async function salvar() {
    if (!dados) return;
    setSaving(true);
    try {
      if (id) {
        await api(`/api/atendimentos/${id}`, { method: "PUT", body: { dados } });
        toast("Atendimento salvo");
      } else {
        const r = await api<{ id: number; numero: number; removidos: number }>("/api/atendimentos", { body: { lojaId: loja.id, dados } });
        setId(r.id);
        setNumero(r.numero);
        toast(r.removidos ? `Salvo. ${r.removidos} registro(s) antigo(s) removido(s) pela retenção.` : `Atendimento Nº ${r.numero} salvo`);
      }
      setDirty(false);
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSaving(false);
    }
  }

  function escolherUrna(uid: string) {
    const u = urnas.find((x) => String(x.id) === uid);
    if (!dados) return;
    if (!u) return setCampo("urna_nome", "");
    const item = { descricao: `Urna ${u.nome}`, qtd: 1, valor: comDesconto(u.valor, u.descontoPct) };
    const resto = dados.itens.filter((i) => !i.descricao.startsWith("Urna "));
    mudar({ ...dados, campos: { ...dados.campos, urna_nome: u.nome }, itens: [item, ...resto] });
  }

  const setItem = (idx: number, patch: Partial<AtendimentoDados["itens"][number]>) =>
    mudar({ ...dados, itens: dados.itens.map((it, i) => (i === idx ? { ...it, ...patch } : it)) });

  const ordem = DOCS.filter((d) => sel.has(d.key)).map((d) => d.key);
  const iniciar = (mode: "print" | "pdf", keys: DocKey[]) => {
    if (!keys.length) return toast("Selecione ao menos um documento", "erro");
    setJob({ mode, keys, id: Date.now() });
  };
  const nomeArquivo = `Atendimento-${String(numero ?? 0).padStart(4, "0")}-${(dados.campos.falecido_nome || "documentos").replace(/[^\p{L}\d]+/gu, "_")}.pdf`;
  const toggle = (k: DocKey) => setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <div className="anim-in grid gap-4 lg:grid-cols-[1.35fr_1fr]">
      {/* Formulário */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => { if (!dirty || confirm("Existem alterações não salvas. Sair mesmo assim?")) onBack(); }} className="grid h-9 w-9 place-items-center rounded-full bg-soft text-muted hover:text-ink" title="Voltar">
              <Icon name="chev" className="h-4 w-4 rotate-90" />
            </button>
            <div>
              <h1 className="text-lg font-semibold">{id ? `Atendimento Nº ${String(numero ?? "").padStart(4, "0")}` : "Novo atendimento"}</h1>
              <p className="text-xs text-muted">{dirty ? "Alterações não salvas" : id ? "Tudo salvo" : "Preencha uma vez — propaga para os 9 documentos"}</p>
            </div>
          </div>
          <Btn variant="dark" onClick={salvar} loading={saving}><Icon name="check" className="h-4 w-4" /> Salvar</Btn>
        </div>

        <div className="mt-4 grid gap-2.5">
          {GRUPOS.map((g) => (
            <div key={g.id} className="overflow-hidden rounded-3xl border border-line">
              <button onClick={() => setAberto(aberto === g.id ? "" : g.id)} className="flex w-full items-center justify-between bg-soft/60 px-4 py-3 text-left text-sm font-semibold">
                {g.titulo}
                <Icon name="chev" className={`h-4 w-4 transition ${aberto === g.id ? "rotate-180" : ""}`} />
              </button>
              {aberto === g.id && (
                <div className="grid gap-3 p-4 sm:grid-cols-2">
                  {g.fields.map((f) => <Campo key={f.key} f={f} value={dados.campos[f.key] ?? ""} onChange={(v) => setCampo(f.key, v)} />)}
                  {g.id === "comercial" && (
                    <>
                      <Field label="Escolher urna do estoque (preenche item do orçamento)" className="sm:col-span-2">
                        <Select value="" onChange={(e) => escolherUrna(e.target.value)}>
                          <option value="">{urnas.length ? "Selecione uma urna…" : "Nenhuma urna cadastrada"}</option>
                          {urnas.map((u) => <option key={u.id} value={u.id}>{u.nome} — {brl(comDesconto(u.valor, u.descontoPct))}{u.quantidade <= 0 ? " (sem estoque)" : ""}</option>)}
                        </Select>
                      </Field>
                      <div className="sm:col-span-2">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-xs font-medium text-muted">Itens do orçamento / ordem de serviço</span>
                          <Btn size="sm" onClick={() => mudar({ ...dados, itens: [...dados.itens, { descricao: "", qtd: 1, valor: 0 }] })}><Icon name="plus" className="h-3.5 w-3.5" /> Item</Btn>
                        </div>
                        <div className="grid gap-2">
                          {dados.itens.map((it, idx) => (
                            <div key={idx} className="grid grid-cols-[1fr_64px_96px_36px] gap-2">
                              <Input placeholder="Descrição" value={it.descricao} onChange={(e) => setItem(idx, { descricao: e.target.value })} />
                              <Input type="number" min={1} value={it.qtd} onChange={(e) => setItem(idx, { qtd: Number(e.target.value) })} />
                              <Input type="number" min={0} step="0.01" value={it.valor} onChange={(e) => setItem(idx, { valor: Number(e.target.value) })} />
                              <button onClick={() => mudar({ ...dados, itens: dados.itens.filter((_, i) => i !== idx) })} className="grid place-items-center rounded-full text-muted hover:text-danger"><Icon name="x" className="h-4 w-4" /></button>
                            </div>
                          ))}
                        </div>
                        {dados.itens.length > 0 && <p className="mt-2 text-right text-sm font-semibold">Total: {brl(totalItens(dados.itens))}</p>}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Documentos */}
      <div className="grid content-start gap-4 lg:sticky lg:top-4">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Documentos</h2>
            <button className="text-xs text-accent-strong" onClick={() => setSel(sel.size === DOCS.length ? new Set() : new Set(DOCS.map((d) => d.key)))}>
              {sel.size === DOCS.length ? "Limpar seleção" : "Selecionar todos"}
            </button>
          </div>
          <ul className="mt-3 grid gap-2">
            {DOCS.map((d, i) => (
              <li key={d.key} className="rounded-2xl bg-bg/60 p-2.5">
                <div className="flex items-center gap-3">
                  <input type="checkbox" checked={sel.has(d.key)} onChange={() => toggle(d.key)} className="h-4 w-4 flex-none accent-[var(--accent-strong)]" aria-label={`Selecionar ${d.titulo}`} />
                  <button onClick={() => setModal(d.key)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-soft text-xs font-bold">{i + 1}</span>
                    <span className="min-w-0">
                      <b className="block truncate text-sm">{d.titulo}</b>
                      <span className="block truncate text-xs text-muted">{d.descricao}</span>
                    </span>
                  </button>
                  <button onClick={() => setModal(d.key)} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-soft text-muted hover:text-ink" title="Visualizar"><Icon name="eye" className="h-4 w-4" /></button>
                </div>
                {d.key === "nota" && (
                  <div className="mt-2 flex gap-1.5 pl-7">
                    {["1", "2", "3"].map((v) => (
                      <button key={v} onClick={() => setCampo("nota_variante", v)} className={`rounded-full px-3 py-1 text-xs ${(dados.campos.nota_variante || "1") === v ? "bg-accent font-semibold text-accent-ink" : "bg-soft text-muted"}`}>
                        Layout {v}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Btn onClick={() => iniciar("pdf", ordem)} loading={job?.mode === "pdf"}><Icon name="download" className="h-4 w-4" /> Baixar PDF ({sel.size})</Btn>
            <Btn variant="primary" onClick={() => iniciar("print", ordem)} loading={job?.mode === "print"}><Icon name="print" className="h-4 w-4" /> Imprimir ({sel.size})</Btn>
          </div>
          <p className="mt-3 text-xs text-muted">Formato A4 com margens seguras. A Placa sai em paisagem.</p>
        </Card>
      </div>

      <DocModal
        doc={modal}
        dados={dados}
        empresa={empresa}
        numero={numero}
        onChange={mudar}
        onClose={() => setModal(null)}
        onPrint={(k) => iniciar("print", [k])}
        onPdf={(k) => iniciar("pdf", [k])}
      />
      <DocOutput job={job} dados={dados} empresa={empresa} numero={numero} filename={nomeArquivo} onDone={() => setJob(null)} onError={(m) => toast(m, "erro")} />
    </div>
  );
}
