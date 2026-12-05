"use client";
/**
 * Atendimentos em 3 colunas:
 *  - Esquerda: documentos (status de preenchimento + seleção para imprimir/PDF)
 *  - Centro: campos do documento ativo + folha A4 em tempo real
 *  - Direita: histórico (fila circular 15 / 60 dias)
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Btn, Field, Icon, Input, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { DocModal, DocOutput, FolhaPreview, type Job } from "@/components/docs-ui";
import { ItensTabela } from "@/components/app/orcamento";
import { NotaDesigner, SimboloPicker } from "@/components/app/nota-designer";
import { toEmpresa, type Coroa, type Urna, type ViewProps } from "@/components/app/types";
import { DOCS, GRUPOS, novoAtendimento, statusDoc, type AtendimentoDados, type DocKey, type FieldDef, type StatusDoc } from "@/lib/fields";
import { api, tempoRelativo } from "@/lib/client";

type Item = { id: number; numero: number; titularNome: string; falecidoNome: string; createdAt: string; updatedAt: string };
type Atual = { id: number | null; numero?: number; dados: AtendimentoDados };

/** Documentos que mostram a tabela de itens com valores. */
const COM_ITENS: DocKey[] = ["orcamento", "ordem"];

export function AtendimentosView({ loja, me }: ViewProps) {
  const toast = useToast();
  const [lista, setLista] = useState<Item[] | null>(null);
  const [limite, setLimite] = useState(15);
  const [dias, setDias] = useState(60);
  const [atual, setAtual] = useState<Atual | null>({ id: null, dados: novoAtendimento() });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [docAtivo, setDocAtivo] = useState<DocKey>("atendimento");
  const [sel, setSel] = useState<Set<DocKey>>(new Set());
  const [ampliar, setAmpliar] = useState<DocKey | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [urnas, setUrnas] = useState<Urna[]>([]);
  const [coroas, setCoroas] = useState<Coroa[]>([]);
  const [histAberto, setHistAberto] = useState(false);

  const empresa = useMemo(() => toEmpresa(loja), [loja]);

  const carregarLista = useCallback(async () => {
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
    carregarLista();
    api<{ urnas: Urna[]; coroas: Coroa[] }>(`/api/estoque?lojaId=${loja.id}`)
      .then((r) => {
        setUrnas(r.urnas);
        setCoroas(r.coroas);
      })
      .catch(() => undefined);
  }, [carregarLista, loja.id]);

  // Aviso ao fechar a aba com alterações não salvas
  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);

  const podeTrocar = () => !dirty || confirm("Existem alterações não salvas neste atendimento. Descartar e continuar?");

  function novo() {
    if (!podeTrocar()) return;
    setAtual({ id: null, dados: novoAtendimento() });
    setDirty(false);
    setDocAtivo("atendimento");
    setSel(new Set());
  }

  async function abrir(id: number) {
    if (atual?.id === id || !podeTrocar()) return;
    setAtual(null);
    try {
      const r = await api<{ atendimento: { numero: number; dados: AtendimentoDados } }>(`/api/atendimentos/${id}`);
      setAtual({ id, numero: r.atendimento.numero, dados: { ...novoAtendimento(), ...r.atendimento.dados } });
      setDirty(false);
      setSel(new Set());
    } catch (e) {
      toast((e as Error).message, "erro");
      setAtual({ id: null, dados: novoAtendimento() });
      carregarLista();
    }
  }

  async function excluir(i: Item) {
    if (!confirm(`Excluir o atendimento Nº ${i.numero}?`)) return;
    try {
      await api(`/api/atendimentos/${i.id}`, { method: "DELETE" });
      toast("Atendimento excluído");
      if (atual?.id === i.id) {
        setAtual({ id: null, dados: novoAtendimento() });
        setDirty(false);
      }
      carregarLista();
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }

  const salvar = useCallback(async () => {
    if (!atual) return;
    setSaving(true);
    try {
      if (atual.id) {
        await api(`/api/atendimentos/${atual.id}`, { method: "PUT", body: { dados: atual.dados } });
        toast("Atendimento salvo");
      } else {
        const r = await api<{ id: number; numero: number; removidos: number }>("/api/atendimentos", { body: { lojaId: loja.id, dados: atual.dados } });
        setAtual((a) => (a ? { ...a, id: r.id, numero: r.numero } : a));
        toast(r.removidos ? `Salvo. ${r.removidos} registro(s) antigo(s) removido(s) pela retenção.` : `Atendimento Nº ${r.numero} salvo`);
      }
      setDirty(false);
      carregarLista();
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSaving(false);
    }
  }, [atual, loja.id, toast, carregarLista]);

  // Ctrl/Cmd + S salva
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) salvar();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [salvar, saving]);

  const dados = atual?.dados;
  const status = useMemo(() => {
    const m = new Map<DocKey, StatusDoc>();
    if (dados) for (const d of DOCS) m.set(d.key, statusDoc(dados, d));
    return m;
  }, [dados]);

  const mudar = (d: AtendimentoDados) => {
    setAtual((a) => (a ? { ...a, dados: d } : a));
    setDirty(true);
  };

  const iniciar = (mode: "print" | "pdf", keys: DocKey[]) => {
    if (!keys.length) return toast("Marque ao menos um documento na coluna da esquerda", "erro");
    setJob({ mode, keys, id: Date.now() });
  };
  const ordemSel = DOCS.filter((d) => sel.has(d.key)).map((d) => d.key);
  const toggle = (k: DocKey) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const nomeArquivo = `Atendimento-${String(atual?.numero ?? 0).padStart(4, "0")}-${(dados?.campos.falecido_nome || "documentos").replace(/[^\p{L}\d]+/gu, "_")}.pdf`;
  const prontos = DOCS.filter((d) => status.get(d.key)?.estado === "pronto").map((d) => d.key);

  return (
    <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_auto]">
      {/* ========== Coluna esquerda: documentos ========== */}
      <aside className="anim-in min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="rounded-[28px] border border-line/60 bg-card p-3">
          <div className="flex items-center justify-between px-1 pb-2">
            <h2 className="text-sm font-semibold">Documentos</h2>
            <div className="flex gap-2 text-[11px]">
              <button className="text-accent-strong hover:underline" onClick={() => setSel(new Set(prontos))} title="Marcar só os prontos">Prontos</button>
              <button className="text-accent-strong hover:underline" onClick={() => setSel(sel.size === DOCS.length ? new Set() : new Set(DOCS.map((d) => d.key)))}>
                {sel.size === DOCS.length ? "Limpar" : "Todos"}
              </button>
            </div>
          </div>
          <ul className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0">
            {DOCS.map((d) => {
              const st = status.get(d.key);
              const ativo = docAtivo === d.key;
              return (
                <li key={d.key} className={`flex w-52 flex-none items-center gap-2 rounded-2xl px-2 py-2 transition lg:w-auto ${ativo ? "bg-nav text-nav-ink" : "hover:bg-soft"}`}>
                  <input
                    type="checkbox"
                    checked={sel.has(d.key)}
                    onChange={() => toggle(d.key)}
                    className="h-4 w-4 flex-none accent-[var(--accent-strong)]"
                    aria-label={`Selecionar ${d.titulo} para imprimir`}
                  />
                  <button onClick={() => setDocAtivo(d.key)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <StatusIcone st={st} escuro={ativo} />
                    <span className="min-w-0">
                      <b className="block truncate text-[13px]">{d.titulo}</b>
                      <span className={`block truncate text-[11px] ${ativo ? "opacity-70" : "text-muted"}`}>{rotuloStatus(st)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 grid gap-2 border-t border-line pt-3">
            <Btn size="sm" variant="primary" onClick={() => iniciar("print", ordemSel)} loading={job?.mode === "print"}>
              <Icon name="print" className="h-4 w-4" /> Imprimir marcados ({sel.size})
            </Btn>
            <Btn size="sm" onClick={() => iniciar("pdf", ordemSel)} loading={job?.mode === "pdf"}>
              <Icon name="download" className="h-4 w-4" /> Baixar PDF ({sel.size})
            </Btn>
          </div>
        </div>
      </aside>

      {/* ========== Centro: preencher + folha ao vivo ========== */}
      <section className="anim-in @container min-w-0">
        {!atual || !dados ? (
          <div className="grid place-items-center rounded-[28px] bg-card py-32 text-muted"><Spinner className="h-7 w-7" /></div>
        ) : (
          <Centro
            atual={atual}
            dados={dados}
            docAtivo={docAtivo}
            dirty={dirty}
            saving={saving}
            empresa={empresa}
            urnas={urnas}
            coroas={coroas}
            nome={me.usuario.nome}
            onChange={mudar}
            onSalvar={salvar}
            onNovo={novo}
            onAmpliar={() => setAmpliar(docAtivo)}
            onPrint={() => iniciar("print", [docAtivo])}
            onPdf={() => iniciar("pdf", [docAtivo])}
          />
        )}
      </section>

      {/* ========== Coluna direita: histórico (recolhível) ========== */}
      <aside className={`anim-in min-w-0 lg:col-span-2 xl:sticky xl:top-4 xl:col-span-1 xl:self-start ${histAberto ? "xl:w-[280px]" : ""}`}>
        {!histAberto ? (
          <div className="flex items-center gap-2 rounded-[28px] border border-line/60 bg-card p-2 xl:flex-col">
            <button
              onClick={() => setHistAberto(true)}
              title="Abrir histórico"
              className="flex flex-1 items-center gap-2 rounded-2xl px-3 py-2 text-left hover:bg-soft xl:flex-none xl:flex-col xl:px-2 xl:py-3"
            >
              <Icon name="clock" className="h-5 w-5 flex-none text-accent-strong" />
              <span className="text-xs font-semibold xl:[writing-mode:vertical-rl]">Histórico ({lista?.length ?? 0})</span>
              <Icon name="chev" className="ml-auto h-4 w-4 text-muted xl:ml-0 xl:rotate-90" />
            </button>
            <button onClick={novo} title="Novo atendimento" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-nav text-nav-ink hover:brightness-110">
              <Icon name="plus" className="h-4 w-4" />
            </button>
          </div>
        ) : (
        <div className="rounded-[28px] border border-line/60 bg-card p-3">
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <div>
              <h2 className="text-sm font-semibold">Histórico</h2>
              <p className="text-[11px] text-muted">{lista?.length ?? 0} de {limite} · até {dias} dias</p>
            </div>
            <div className="flex gap-1">
              <Btn size="sm" variant="dark" onClick={novo}><Icon name="plus" className="h-3.5 w-3.5" /> Novo</Btn>
              <button onClick={() => setHistAberto(false)} title="Recolher histórico" className="grid h-8 w-8 place-items-center rounded-full bg-soft text-muted hover:text-ink">
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mx-1 mb-3 h-1.5 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-accent-strong transition-all" style={{ width: `${Math.min(100, ((lista?.length ?? 0) / limite) * 100)}%` }} />
          </div>
          {!lista ? (
            <div className="grid place-items-center py-10 text-muted"><Spinner className="h-5 w-5" /></div>
          ) : lista.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-muted">Nenhum atendimento salvo ainda. Preencha ao lado e clique em Salvar.</p>
          ) : (
            <ul className="scroll-thin grid max-h-[70vh] gap-1 overflow-y-auto sm:grid-cols-2 xl:grid-cols-1">
              {lista.map((i) => {
                const ativo = atual?.id === i.id;
                return (
                  <li key={i.id} className={`group flex items-center gap-2 rounded-2xl p-2 transition ${ativo ? "bg-accent/40" : "hover:bg-soft"}`}>
                    <button onClick={() => { abrir(i.id); setHistAberto(false); }} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-soft text-xs font-bold">{String(i.numero).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <b className="block truncate text-[13px]">{i.falecidoNome || "Falecido(a) não informado"}</b>
                        <span className="block truncate text-[11px] text-muted">{i.titularNome || "—"} · {tempoRelativo(i.updatedAt || i.createdAt)}</span>
                      </span>
                    </button>
                    <button onClick={() => excluir(i)} title="Excluir" className="grid h-8 w-8 flex-none place-items-center rounded-full text-muted opacity-60 hover:bg-danger/10 hover:text-danger group-hover:opacity-100">
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
            Guardamos os últimos {limite} atendimentos por {dias} dias. Ao salvar um novo além do limite, o mais antigo sai automaticamente.
          </p>
        </div>
        )}
      </aside>

      {dados && (
        <>
          <DocModal
            doc={ampliar}
            dados={dados}
            empresa={empresa}
            numero={atual?.numero}
            onChange={mudar}
            onClose={() => setAmpliar(null)}
            onPrint={(k) => iniciar("print", [k])}
            onPdf={(k) => iniciar("pdf", [k])}
          />
          <DocOutput job={job} dados={dados} empresa={empresa} numero={atual?.numero} filename={nomeArquivo} onDone={() => setJob(null)} onError={(m) => toast(m, "erro")} />
        </>
      )}
    </div>
  );
}

/* ---------- Status de preenchimento ---------- */
function rotuloStatus(st?: StatusDoc) {
  if (!st) return "";
  if (st.estado === "pronto") return "Preenchido";
  if (st.estado === "parcial") return `Em andamento · ${st.feitos}/${st.total}`;
  return "Não iniciado";
}

function StatusIcone({ st, escuro }: { st?: StatusDoc; escuro?: boolean }) {
  if (st?.estado === "pronto")
    return (
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-ok text-white" title="Preenchido">
        <Icon name="check" className="h-4 w-4" />
      </span>
    );
  const pct = st ? st.feitos / st.total : 0;
  return (
    <span
      className="grid h-7 w-7 flex-none place-items-center rounded-full text-[10px] font-semibold"
      style={{ background: `conic-gradient(#f59e0b ${pct * 360}deg, ${escuro ? "rgba(255,255,255,.18)" : "var(--line)"} 0)` }}
      title={rotuloStatus(st)}
    >
      <span className={`grid h-5 w-5 place-items-center rounded-full ${escuro ? "bg-nav" : "bg-card"}`}>{st?.feitos ?? 0}</span>
    </span>
  );
}

/* ---------- Centro ---------- */
function Campo({ f, value, onChange }: { f: FieldDef; value: string; onChange: (v: string) => void }) {
  const props = { value, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <Field label={f.label} className={f.span === 2 || f.type === "textarea" ? "col-span-2" : ""}>
      {f.type === "textarea" ? (
        <Textarea rows={2} {...props} />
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

function Centro({
  atual,
  dados,
  docAtivo,
  dirty,
  saving,
  empresa,
  urnas,
  coroas,
  nome,
  onChange,
  onSalvar,
  onNovo,
  onAmpliar,
  onPrint,
  onPdf,
}: {
  atual: Atual;
  dados: AtendimentoDados;
  docAtivo: DocKey;
  dirty: boolean;
  saving: boolean;
  empresa: ReturnType<typeof toEmpresa>;
  urnas: Urna[];
  coroas: Coroa[];
  nome: string;
  onChange: (d: AtendimentoDados) => void;
  onSalvar: () => void;
  onNovo: () => void;
  onAmpliar: () => void;
  onPrint: () => void;
  onPdf: () => void;
}) {
  const def = DOCS.find((d) => d.key === docAtivo)!;
  const set = (k: string, v: string) => onChange({ ...dados, campos: { ...dados.campos, [k]: v } });
  const grupos = GRUPOS.filter((g) => def.grupos.includes(g.id));
  const comItens = COM_ITENS.includes(docAtivo);
  // A tabela já tem o campo de desconto; evita duplicar no formulário.
  const ocultos = new Set(comItens ? ["orcamento_desconto"] : []);
  if (docAtivo === "placa") for (const k of ["nota_familia", "nota_extra", "nota_frase_final"]) ocultos.add(k);
  if (docAtivo === "nota") ocultos.add("placa_frase");

  const [tamFolha, setTamFolha] = useState<"P" | "M" | "G">("M");
  useEffect(() => {
    try {
      const t = localStorage.getItem("arca_tam_folha");
      if (t === "P" || t === "M" || t === "G") setTamFolha(t);
    } catch {
      /* sem armazenamento */
    }
  }, []);
  const escolherTam = (t: "P" | "M" | "G") => {
    setTamFolha(t);
    try {
      localStorage.setItem("arca_tam_folha", t);
    } catch {
      /* sem armazenamento */
    }
  };
  const colunas = {
    P: "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
    M: "@3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]",
    G: "@3xl:grid-cols-[minmax(0,0.55fr)_minmax(0,1.45fr)]",
  }[tamFolha];

  const titulo = atual.id ? `Atendimento Nº ${String(atual.numero ?? "").padStart(4, "0")}` : "Novo atendimento";

  return (
    <div className="grid gap-4">
      {/* Cabeçalho do atendimento */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-line/60 bg-card px-5 py-4">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{titulo}</h1>
          <p className="text-xs text-muted">
            {dirty ? (
              <span className="text-amber-600 dark:text-amber-300">● Alterações não salvas</span>
            ) : atual.id ? (
              "Tudo salvo"
            ) : (
              `Olá, ${nome.split(" ")[0]}. Preencha uma vez — os dados passam para todos os documentos.`
            )}
          </p>
        </div>
        <div className="flex gap-2">
          {atual.id && <Btn size="sm" onClick={onNovo}><Icon name="plus" className="h-3.5 w-3.5" /> Novo</Btn>}
          <Btn variant="dark" onClick={onSalvar} loading={saving} title="Salvar (Ctrl+S)">
            <Icon name="check" className="h-4 w-4" /> Salvar
          </Btn>
        </div>
      </div>

      <div className="rounded-[28px] border border-line/60 bg-card p-4 sm:p-5">
        {/* Cabeçalho do documento ativo */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">{def.titulo}</h2>
            <p className="text-xs text-muted">{def.descricao} · {def.landscape ? "A4 paisagem" : "A4 retrato"}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Btn size="sm" onClick={onAmpliar} title="Ver em tamanho maior e fazer ajustes só neste documento">
              <Icon name="eye" className="h-3.5 w-3.5" /> Ampliar / ajustes
            </Btn>
            <Btn size="sm" onClick={onPdf}><Icon name="download" className="h-3.5 w-3.5" /> PDF</Btn>
            <Btn size="sm" variant="primary" onClick={onPrint}><Icon name="print" className="h-3.5 w-3.5" /> Imprimir</Btn>
          </div>
        </div>

        {docAtivo === "nota" && (
          <div className="mt-4">
            <NotaDesigner campos={dados.campos} set={set} />
          </div>
        )}
        {comItens && (
          <div className="mt-4">
            <ItensTabela dados={dados} onChange={onChange} urnas={urnas} coroas={coroas} />
          </div>
        )}

        <div className={`mt-4 grid items-start gap-5 ${colunas}`}>
          {/* Campos */}
          <div className="grid gap-5">
            {grupos.map((g) => (
              <fieldset key={g.id}>
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{g.titulo}</legend>
                <div className="grid grid-cols-2 gap-3">
                  {g.fields
                    .filter((f) => !ocultos.has(f.key))
                    .map((f) => (
                      <Campo key={f.key} f={f} value={dados.campos[f.key] ?? ""} onChange={(v) => set(f.key, v)} />
                    ))}
                </div>
              </fieldset>
            ))}
            {docAtivo === "placa" && <SimboloPicker campos={dados.campos} set={set} />}
          </div>

          {/* Folha em tempo real */}
          <div className="@3xl:sticky @3xl:top-4">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
              <span>Prévia em tempo real</span>
              <span className="flex items-center gap-2">
                <span className="hidden items-center gap-0.5 rounded-full bg-soft p-0.5 @3xl:flex" title="Tamanho da folha">
                  {(["P", "M", "G"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => escolherTam(t)}
                      className={`h-6 w-7 rounded-full text-[11px] font-semibold transition ${tamFolha === t ? "bg-nav text-nav-ink" : "hover:text-ink"}`}
                      aria-label={`Folha ${t === "P" ? "pequena" : t === "M" ? "média" : "grande"}`}
                    >
                      {t}
                    </button>
                  ))}
                </span>
                <button onClick={onAmpliar} className="text-accent-strong hover:underline">Ampliar</button>
              </span>
            </div>
            <FolhaPreview doc={docAtivo} dados={dados} empresa={empresa} numero={atual.numero} className="p-2" />
          </div>
        </div>
      </div>
    </div>
  );
}
