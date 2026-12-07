"use client";
/**
 * Atendimentos:
 *  - Esquerda: documentos (status de preenchimento + seleção para imprimir/PDF)
 *  - Centro: dois modos de preencher — "Por etapas" (cartões + folha ao lado) ou "Na folha" (clicar e digitar na própria folha)
 *  - Histórico: painel lateral que abre por cima, sem ocupar espaço fixo (fila circular 15 / 60 dias)
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { ModelosProvider, type EdicaoFolha } from "@/components/documents";
import { EditorModelo, useModelos } from "@/components/app/modelos";
import { EDITAVEIS, defDeModelo, modeloEmBranco, modeloPadrao, type CampoExtra, type Modelo } from "@/lib/modelos";
import { Btn, Field, Icon, Input, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { DocModal, DocOutput, FolhaPreview, type Job } from "@/components/docs-ui";
import { ItensTabela } from "@/components/app/orcamento";
import { NotaDesigner, SimboloPicker } from "@/components/app/nota-designer";
import { toEmpresa, type Coroa, type Urna, type ViewProps } from "@/components/app/types";
import { DOCS, GRUPOS, novoAtendimento, resolver, statusDoc, type AtendimentoDados, type DocDef, type DocKey, type FieldDef, type StatusDoc } from "@/lib/fields";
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
  const { modelos, mapa, recarregar: recarregarModelos } = useModelos(loja.id);
  const [editarModelo, setEditarModelo] = useState<{ m: Modelo; personalizado: boolean } | null>(null);
  const podeEditarModelos = me.usuario.role === "supervisor" || me.usuario.permissoes.perfil;
  /** Documentos padrão (com o título personalizado, se houver) + documentos criados pela unidade. */
  const listaDocs = useMemo<DocDef[]>(
    () => [
      ...DOCS.map((d) => (mapa.has(d.key) ? defDeModelo(mapa.get(d.key)!, d) : d)),
      ...modelos.filter((m) => m.chave.startsWith("doc_")).map((m) => defDeModelo(m)),
    ],
    [modelos, mapa],
  );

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
    if (dados) for (const d of listaDocs) m.set(d.key, statusDoc(dados, d));
    return m;
  }, [dados, listaDocs]);

  // Se o documento ativo deixou de existir (documento novo excluído), volta para a ficha.
  useEffect(() => {
    if (!listaDocs.some((d) => d.key === docAtivo)) setDocAtivo("atendimento");
  }, [listaDocs, docAtivo]);

  const abrirEditorModelo = (k: DocKey) => {
    const salvo = mapa.get(k);
    const base = salvo ?? modeloPadrao(k);
    if (base) setEditarModelo({ m: base, personalizado: !!salvo });
  };

  const mudar = (d: AtendimentoDados) => {
    setAtual((a) => (a ? { ...a, dados: d } : a));
    setDirty(true);
  };

  const iniciar = (mode: "print" | "pdf", keys: DocKey[]) => {
    if (!keys.length) return toast("Marque ao menos um documento na coluna da esquerda", "erro");
    setJob({ mode, keys, id: Date.now() });
  };
  const ordemSel = listaDocs.filter((d) => sel.has(d.key)).map((d) => d.key);
  const toggle = (k: DocKey) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const nomeArquivo = `Atendimento-${String(atual?.numero ?? 0).padStart(4, "0")}-${(dados?.campos.falecido_nome || "documentos").replace(/[^\p{L}\d]+/gu, "_")}.pdf`;
  const prontos = listaDocs.filter((d) => status.get(d.key)?.estado === "pronto").map((d) => d.key);

  return (
    <ModelosProvider value={mapa}>
    <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* ========== Coluna esquerda: documentos ========== */}
      <aside className="anim-in min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="rounded-[28px] border border-line/60 bg-card p-3">
          <div className="flex items-center justify-between px-1 pb-2">
            <h2 className="text-sm font-semibold">Documentos</h2>
            <div className="flex gap-2 text-[11px]">
              <button className="text-accent-strong hover:underline" onClick={() => setSel(new Set(prontos))} title="Marcar só os prontos">Prontos</button>
              <button className="text-accent-strong hover:underline" onClick={() => setSel(sel.size === listaDocs.length ? new Set() : new Set(listaDocs.map((d) => d.key)))}>
                {sel.size === listaDocs.length ? "Limpar" : "Todos"}
              </button>
            </div>
          </div>
          <ul className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0">
            {listaDocs.map((d) => {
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
          {podeEditarModelos && (
            <button
              onClick={() => setEditarModelo({ m: modeloEmBranco(), personalizado: false })}
              className="mt-1.5 flex w-full items-center gap-2 rounded-2xl border border-dashed border-line px-3 py-2 text-left text-xs text-muted transition hover:border-accent-strong hover:text-ink"
            >
              <Icon name="plus" className="h-4 w-4 text-accent-strong" /> Novo documento
            </button>
          )}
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
            qtdHistorico={lista?.length ?? 0}
            onHistorico={() => setHistAberto(true)}
            defs={listaDocs}
            extras={mapa.get(docAtivo)?.camposExtras ?? []}
            onEditarModelo={podeEditarModelos && (EDITAVEIS.includes(docAtivo) || docAtivo.startsWith("doc_")) ? () => abrirEditorModelo(docAtivo) : undefined}
            onPrint={() => iniciar("print", [docAtivo])}
            onPdf={() => iniciar("pdf", [docAtivo])}
          />
        )}
      </section>

      {editarModelo && (
        <EditorModelo
          lojaId={loja.id}
          loja={loja}
          inicial={editarModelo.m}
          personalizado={editarModelo.personalizado}
          dados={dados}
          numero={atual?.numero}
          onClose={() => setEditarModelo(null)}
          onSalvo={(m) => {
            setEditarModelo(null);
            recarregarModelos();
            setDocAtivo(m.chave as DocKey);
          }}
          onRemovido={() => {
            setEditarModelo(null);
            recarregarModelos();
          }}
        />
      )}

      {histAberto && (
        <HistoricoGaveta
          lista={lista}
          limite={limite}
          dias={dias}
          atualId={atual?.id ?? null}
          onClose={() => setHistAberto(false)}
          onAbrir={(id) => {
            setHistAberto(false);
            abrir(id);
          }}
          onNovo={() => {
            setHistAberto(false);
            novo();
          }}
          onExcluir={excluir}
        />
      )}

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
    </ModelosProvider>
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

/* ---------- Histórico (painel lateral) ---------- */
function HistoricoGaveta({
  lista,
  limite,
  dias,
  atualId,
  onClose,
  onAbrir,
  onNovo,
  onExcluir,
}: {
  lista: Item[] | null;
  limite: number;
  dias: number;
  atualId: number | null;
  onClose: () => void;
  onAbrir: (id: number) => void;
  onNovo: () => void;
  onExcluir: (i: Item) => void;
}) {
  const [busca, setBusca] = useState("");
  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const q = busca.trim().toLowerCase();
  const filtrados = (lista ?? []).filter(
    (i) => !q || `${i.numero} ${i.falecidoNome} ${i.titularNome}`.toLowerCase().includes(q),
  );

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-[#06101c]/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="gaveta-entra absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-card shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold"><Icon name="clock" className="h-4 w-4 text-accent-strong" /> Histórico</h2>
            <p className="text-xs text-muted">{lista?.length ?? 0} de {limite} · guardados por {dias} dias</p>
          </div>
          <button onClick={onClose} title="Fechar" className="grid h-9 w-9 place-items-center rounded-full bg-soft text-muted hover:text-ink">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-3 px-5 py-4">
          <Btn variant="dark" onClick={onNovo}><Icon name="plus" className="h-4 w-4" /> Novo atendimento</Btn>
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou número…" />
          <div className="h-1.5 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-accent-strong transition-all" style={{ width: `${Math.min(100, ((lista?.length ?? 0) / limite) * 100)}%` }} />
          </div>
        </div>

        <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
          {!lista ? (
            <div className="grid place-items-center py-10 text-muted"><Spinner className="h-5 w-5" /></div>
          ) : filtrados.length === 0 ? (
            <p className="px-2 py-10 text-center text-sm text-muted">{lista.length ? "Nada encontrado." : "Nenhum atendimento salvo ainda."}</p>
          ) : (
            <ul className="grid gap-1">
              {filtrados.map((i) => {
                const ativo = atualId === i.id;
                return (
                  <li key={i.id} className={`group flex items-center gap-2 rounded-2xl p-2 transition ${ativo ? "bg-accent/40" : "hover:bg-soft"}`}>
                    <button onClick={() => onAbrir(i.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-soft text-xs font-bold">{String(i.numero).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <b className="block truncate text-sm">{i.falecidoNome || "Falecido(a) não informado"}</b>
                        <span className="block truncate text-xs text-muted">{i.titularNome || "—"} · {tempoRelativo(i.updatedAt || i.createdAt)}</span>
                      </span>
                    </button>
                    <button onClick={() => onExcluir(i)} title="Excluir" className="grid h-8 w-8 flex-none place-items-center rounded-full text-muted opacity-60 hover:bg-danger/10 hover:text-danger group-hover:opacity-100">
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-muted">
          Guardamos os últimos {limite} atendimentos por {dias} dias. Ao salvar um novo além do limite, o mais antigo sai automaticamente.
        </p>
      </aside>
    </div>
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

/** Ícone e explicação curta de cada etapa (modo por etapas). */
const ETAPA: Record<string, { icone: string; dica: string }> = {
  titular: { icone: "users", dica: "Quem está contratando o serviço." },
  falecido: { icone: "doc", dica: "Dados da certidão e do óbito." },
  cerimonia: { icone: "building", dica: "Onde e quando será o velório e o sepultamento." },
  svo: { icone: "shield", dica: "Encaminhamento ao Serviço de Verificação de Óbito." },
  thanato: { icone: "flower", dica: "Procedimento de conservação e preparo." },
  comercial: { icone: "tag", dica: "Urna, pagamento e observações." },
  comunicacao: { icone: "pen", dica: "Textos da placa e da nota de falecimento." },
};

type Modo = "etapas" | "folha";
type Tam = "P" | "M" | "G";

function usePreferencia<T extends string>(chave: string, inicial: T, validos: readonly T[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(inicial);
  useEffect(() => {
    try {
      const s = localStorage.getItem(chave) as T | null;
      if (s && validos.includes(s)) setV(s);
    } catch {
      /* sem armazenamento */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  const set = (n: T) => {
    setV(n);
    try {
      localStorage.setItem(chave, n);
    } catch {
      /* sem armazenamento */
    }
  };
  return [v, set];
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
  qtdHistorico,
  onHistorico,
  defs,
  extras,
  onEditarModelo,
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
  qtdHistorico: number;
  onHistorico: () => void;
  defs: DocDef[];
  extras: CampoExtra[];
  onEditarModelo?: () => void;
}) {
  const def = defs.find((d) => d.key === docAtivo) ?? DOCS[0];
  const set = (k: string, v: string) => onChange({ ...dados, campos: { ...dados.campos, [k]: v } });
  const grupos = GRUPOS.filter((g) => def.grupos.includes(g.id));
  const comItens = COM_ITENS.includes(docAtivo);
  const ocultos = new Set(comItens ? ["orcamento_desconto"] : []);
  if (docAtivo === "placa") for (const k of ["nota_familia", "nota_extra", "nota_frase_final"]) ocultos.add(k);
  if (docAtivo === "nota") ocultos.add("placa_frase");

  const [modo, setModo] = usePreferencia<Modo>("arca_modo_preencher", "etapas", ["etapas", "folha"]);
  const [tam, setTam] = usePreferencia<Tam>("arca_tam_folha", "M", ["P", "M", "G"]);

  // No modo folha, digitar no campo atualiza o dado-base (e o ajuste do documento, se houver um).
  const edicao: EdicaoFolha = {
    get: (k) => resolver(dados, docAtivo)[k] ?? "",
    set: (k, val) => {
      const ov = dados.overrides?.[docAtivo];
      onChange({
        ...dados,
        campos: { ...dados.campos, [k]: val },
        overrides: ov && ov[k] ? { ...dados.overrides, [docAtivo]: { ...ov, [k]: val } } : dados.overrides,
      });
    },
  };

  const colunas = {
    P: "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
    M: "@3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]",
    G: "@3xl:grid-cols-[minmax(0,0.55fr)_minmax(0,1.45fr)]",
  }[tam];
  const larguraFolha = { P: "max-w-[560px]", M: "max-w-[720px]", G: "max-w-none" }[tam];

  const titulo = atual.id ? `Atendimento Nº ${String(atual.numero ?? "").padStart(4, "0")}` : "Novo atendimento";

  const SeletorTam = (
    <span className="flex items-center gap-0.5 rounded-full bg-soft p-0.5" title="Tamanho da folha">
      {(["P", "M", "G"] as const).map((t) => (
        <button
          key={t}
          onClick={() => setTam(t)}
          className={`h-7 w-8 rounded-full text-[11px] font-semibold transition ${tam === t ? "bg-nav text-nav-ink" : "text-muted hover:text-ink"}`}
          aria-label={`Folha ${t === "P" ? "pequena" : t === "M" ? "média" : "grande"}`}
        >
          {t}
        </button>
      ))}
    </span>
  );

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
        <div className="flex flex-wrap gap-2">
          <Btn size="sm" onClick={onHistorico} title="Ver atendimentos salvos">
            <Icon name="clock" className="h-3.5 w-3.5" /> Histórico
            <span className="rounded-full bg-soft px-1.5 text-[10px] font-bold">{qtdHistorico}</span>
          </Btn>
          {atual.id && <Btn size="sm" onClick={onNovo}><Icon name="plus" className="h-3.5 w-3.5" /> Novo</Btn>}
          <Btn variant="dark" onClick={onSalvar} loading={saving} title="Salvar (Ctrl+S)">
            <Icon name="check" className="h-4 w-4" /> Salvar
          </Btn>
        </div>
      </div>

      <div className="@container rounded-[28px] border border-line/60 bg-card p-4 sm:p-5">
        {/* Cabeçalho do documento ativo + escolha do modo */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold">{def.titulo}</h2>
            <p className="text-xs text-muted">{def.descricao} · {def.landscape ? "A4 paisagem" : "A4 retrato"}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {onEditarModelo && (
              <Btn size="sm" onClick={onEditarModelo} title="Mudar blocos de lugar, textos e campos deste documento para todos os atendimentos">
                <Icon name="edit" className="h-3.5 w-3.5" /> Editar modelo
              </Btn>
            )}
            <Btn size="sm" onClick={onAmpliar} title="Ver em tamanho maior e fazer ajustes só neste documento">
              <Icon name="eye" className="h-3.5 w-3.5" /> Ampliar / ajustes
            </Btn>
            <Btn size="sm" onClick={onPdf}><Icon name="download" className="h-3.5 w-3.5" /> PDF</Btn>
            <Btn size="sm" variant="primary" onClick={onPrint}><Icon name="print" className="h-3.5 w-3.5" /> Imprimir</Btn>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft/60 p-1.5">
          <div className="grid flex-1 grid-cols-2 gap-1 sm:flex-none">
            {([
              ["etapas", "Por etapas", "list"],
              ["folha", "Na folha", "doc"],
            ] as const).map(([k, t, ic]) => (
              <button
                key={k}
                onClick={() => setModo(k)}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm transition ${modo === k ? "bg-card font-semibold shadow-sm" : "text-muted hover:text-ink"}`}
              >
                <Icon name={ic} className="h-4 w-4" /> {t}
              </button>
            ))}
          </div>
          <p className="hidden px-2 text-xs text-muted md:block">
            {modo === "etapas" ? "Preencha os cartões; a folha ao lado se atualiza sozinha." : "Clique nos campos tracejados da folha e digite."}
          </p>
          <span className="pr-1">{SeletorTam}</span>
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

        {modo === "folha" ? (
          /* ===== Modo folha: preencher direto no papel ===== */
          <div className="mt-4">
            <FolhaPreview
              doc={docAtivo}
              dados={dados}
              empresa={empresa}
              numero={atual.numero}
              editavel={edicao}
              className={`mx-auto p-3 ${larguraFolha}`}
            />
            {docAtivo === "placa" && (
              <div className="mx-auto mt-4 max-w-[720px]">
                <SimboloPicker campos={dados.campos} set={set} />
              </div>
            )}
            <p className="mt-3 text-center text-xs text-muted">
              Textos corridos (declarações) usam os mesmos dados dos campos. Para mudar um trecho só neste documento, use “Ampliar / ajustes”.
            </p>
          </div>
        ) : (
          /* ===== Modo por etapas: cartões + folha ao lado ===== */
          <div className={`mt-4 grid items-start gap-5 ${colunas}`}>
            <div className="grid gap-3">
              {grupos.map((g, idx) => {
                const campos = g.fields.filter((f) => !ocultos.has(f.key));
                const feitos = campos.filter((f) => dados.campos[f.key]?.trim()).length;
                const info = ETAPA[g.id] ?? { icone: "doc", dica: "" };
                const completo = feitos === campos.length && campos.length > 0;
                return (
                  <section key={g.id} className="rounded-3xl border border-line bg-bg/40 p-4">
                    <header className="mb-3 flex items-start gap-3">
                      <span className={`grid h-10 w-10 flex-none place-items-center rounded-2xl ${completo ? "bg-ok text-white" : "bg-accent/50 text-accent-ink"}`}>
                        {completo ? <Icon name="check" className="h-5 w-5" /> : <Icon name={info.icone} className="h-5 w-5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold">
                            <span className="mr-1.5 text-muted">{idx + 1}.</span>
                            {g.titulo}
                          </h3>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${completo ? "bg-ok/15 text-ok" : "bg-soft text-muted"}`}>
                            {feitos}/{campos.length}
                          </span>
                        </div>
                        {info.dica && <p className="text-xs text-muted">{info.dica}</p>}
                      </div>
                    </header>
                    <div className="grid grid-cols-2 gap-3">
                      {campos.map((f) => (
                        <Campo key={f.key} f={f} value={dados.campos[f.key] ?? ""} onChange={(v) => set(f.key, v)} />
                      ))}
                    </div>
                  </section>
                );
              })}
              {extras.length > 0 && (
                <section className="rounded-3xl border border-accent-strong/40 bg-bg/40 p-4">
                  <header className="mb-3 flex items-start gap-3">
                    <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-accent/50 text-accent-ink"><Icon name="plus" className="h-5 w-5" /></span>
                    <div>
                      <h3 className="text-sm font-semibold">Campos deste documento</h3>
                      <p className="text-xs text-muted">Campos criados no modelo personalizado.</p>
                    </div>
                  </header>
                  <div className="grid grid-cols-2 gap-3">
                    {extras.map((x) => (
                      <Campo key={x.chave} f={{ key: x.chave, label: x.rotulo, type: x.tipo, span: x.tipo === "textarea" ? 2 : undefined }} value={dados.campos[x.chave] ?? ""} onChange={(v) => set(x.chave, v)} />
                    ))}
                  </div>
                </section>
              )}
              {docAtivo === "placa" && (
                <section className="rounded-3xl border border-line bg-bg/40 p-4">
                  <SimboloPicker campos={dados.campos} set={set} />
                </section>
              )}
            </div>

            <div className="@3xl:sticky @3xl:top-4">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
                <span>Prévia em tempo real</span>
                <button onClick={onAmpliar} className="text-accent-strong hover:underline">Ampliar</button>
              </div>
              <FolhaPreview doc={docAtivo} dados={dados} empresa={empresa} numero={atual.numero} className="p-2" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
