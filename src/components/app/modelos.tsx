"use client";
/**
 * Editor de modelos de documento: mover blocos (arrastar ou setas), editar textos,
 * acrescentar campos novos, criar documentos novos e restaurar o padrão.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Btn, Field, Icon, Input, Modal, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { FolhaPreview } from "@/components/docs-ui";
import { toEmpresa, type Loja, type ViewProps } from "@/components/app/types";
import { DOCS, GRUPOS, novoAtendimento, type AtendimentoDados, type DocKey } from "@/lib/fields";
import {
  BLOCO_INFO,
  EDITAVEIS,
  blocoNovo,
  modeloEmBranco,
  modeloPadrao,
  novoId,
  type Bloco,
  type CampoExtra,
  type ItemCampo,
  type Modelo,
  type TipoBloco,
} from "@/lib/modelos";
import { api } from "@/lib/client";

/* ---------- Dados dos modelos da unidade ---------- */
export function useModelos(lojaId: number) {
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [carregado, setCarregado] = useState(false);
  const recarregar = useCallback(async () => {
    try {
      const r = await api<{ modelos: Modelo[] }>(`/api/modelos?lojaId=${lojaId}`);
      setModelos(r.modelos);
    } catch {
      /* sem modelos: usa os padrões */
    } finally {
      setCarregado(true);
    }
  }, [lojaId]);
  useEffect(() => {
    recarregar();
  }, [recarregar]);
  const mapa = useMemo(() => new Map(modelos.map((m) => [m.chave, m])), [modelos]);
  return { modelos, mapa, carregado, recarregar };
}

/** Dados de exemplo para a prévia do editor quando não há atendimento aberto. */
export function dadosExemplo(): AtendimentoDados {
  const d = novoAtendimento();
  d.campos = {
    ...d.campos,
    titular_nome: "João Pereira da Silva",
    titular_parentesco: "Filho",
    titular_telefone: "67999990000",
    titular_cpf: "000.000.000-00",
    falecido_nome: "Maria Aparecida da Silva",
    falecido_idade: "82",
    falecido_data_obito: d.campos.data,
    falecido_hora_obito: "06:30",
    falecido_local_obito: "Hospital Regional",
    capela_local: "Capela 2",
    sepultamento_local: "Cemitério Municipal",
  };
  return d;
}

/* ---------- Opções de campos ---------- */
const COMBINADOS: { chave: string; rotulo: string }[] = [
  { chave: "falecido_data_obito+falecido_hora_obito", rotulo: "Falecimento (data e hora)" },
  { chave: "capela_inicio_data+capela_inicio_hora", rotulo: "Início do velório (data e hora)" },
  { chave: "capela_fim_data+capela_fim_hora", rotulo: "Término do velório (data e hora)" },
  { chave: "sepultamento_data+sepultamento_hora", rotulo: "Sepultamento (data e hora)" },
];

function OpcoesCampo({ extras }: { extras: CampoExtra[] }) {
  return (
    <>
      {extras.length > 0 && (
        <optgroup label="Campos criados neste documento">
          {extras.map((x) => <option key={x.chave} value={x.chave}>{x.rotulo}</option>)}
        </optgroup>
      )}
      {GRUPOS.map((g) => (
        <optgroup key={g.id} label={g.titulo}>
          {g.fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </optgroup>
      ))}
      <optgroup label="Data + hora juntos">
        {COMBINADOS.map((c) => <option key={c.chave} value={c.chave}>{c.rotulo}</option>)}
      </optgroup>
    </>
  );
}

const ESPECIAIS = [
  ["empresa_nome", "Nome da empresa"],
  ["empresa_cnpj", "CNPJ da empresa"],
  ["empresa_cidade", "Cidade da empresa"],
  ["numero", "Número do atendimento"],
  ["data_extenso", "Data por extenso"],
] as const;

function rotuloCampo(chave: string, extras: CampoExtra[]): string {
  const x = extras.find((e) => e.chave === chave);
  if (x) return x.rotulo;
  const c = COMBINADOS.find((c) => c.chave === chave);
  if (c) return c.rotulo;
  for (const g of GRUPOS) for (const f of g.fields) if (f.key === chave) return f.label;
  return chave;
}

/* ---------- Editor ---------- */
export function EditorModelo({
  lojaId,
  inicial,
  personalizado,
  loja,
  dados,
  numero,
  onClose,
  onSalvo,
  onRemovido,
}: {
  lojaId: number;
  inicial: Modelo;
  /** true quando o modelo já está salvo (permite restaurar / excluir) */
  personalizado: boolean;
  loja: Loja;
  dados?: AtendimentoDados;
  numero?: number;
  onClose: () => void;
  onSalvo: (m: Modelo) => void;
  onRemovido: (chave: string) => void;
}) {
  const toast = useToast();
  const [m, setM] = useState<Modelo>(inicial);
  const [aberto, setAberto] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [adicionar, setAdicionar] = useState(false);
  const [novoCampo, setNovoCampo] = useState<{ blocoId: string; idx: number | null } | null>(null);
  const empresa = useMemo(() => toEmpresa(loja), [loja]);
  const exemplo = useMemo(() => dados ?? dadosExemplo(), [dados]);
  const novo = m.chave.startsWith("doc_");
  const original = DOCS.find((d) => d.key === m.chave);

  const setBloco = (id: string, patch: Partial<Bloco>) =>
    setM((s) => ({ ...s, blocos: s.blocos.map((b) => (b.id === id ? ({ ...b, ...patch } as Bloco) : b)) }));
  const mover = (de: number, para: number) =>
    setM((s) => {
      if (para < 0 || para >= s.blocos.length || de === para) return s;
      const l = [...s.blocos];
      const [x] = l.splice(de, 1);
      l.splice(para, 0, x);
      return { ...s, blocos: l };
    });
  const remover = (id: string) => setM((s) => ({ ...s, blocos: s.blocos.filter((b) => b.id !== id) }));
  const inserir = (tipo: TipoBloco) => {
    const b = blocoNovo(tipo);
    setM((s) => {
      const i = aberto ? s.blocos.findIndex((x) => x.id === aberto) : -1;
      const l = [...s.blocos];
      l.splice(i >= 0 ? i + 1 : l.length, 0, b);
      return { ...s, blocos: l };
    });
    setAberto(b.id);
    setAdicionar(false);
  };

  async function salvar() {
    if (!m.titulo.trim()) return toast("Dê um nome ao documento", "erro");
    setSalvando(true);
    try {
      const r = await api<{ modelo: Modelo }>("/api/modelos", { method: "PUT", body: { lojaId, modelo: m } });
      toast(novo ? "Documento salvo" : "Modelo personalizado salvo");
      onSalvo(r.modelo);
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSalvando(false);
    }
  }

  async function removerModelo() {
    const msg = novo ? `Excluir o documento “${m.titulo}”?` : `Voltar “${m.titulo}” ao modelo padrão? As personalizações serão perdidas.`;
    if (!confirm(msg)) return;
    try {
      await api(`/api/modelos?lojaId=${lojaId}&chave=${encodeURIComponent(m.chave)}`, { method: "DELETE" });
      toast(novo ? "Documento excluído" : "Modelo padrão restaurado");
      onRemovido(m.chave);
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }

  function criarCampo(rotulo: string, tipo: CampoExtra["tipo"]) {
    if (!novoCampo) return;
    const extra: CampoExtra = { chave: novoId("x_"), rotulo: rotulo.trim() || "Novo campo", tipo };
    setM((s) => {
      const blocos = s.blocos.map((b) => {
        if (b.id !== novoCampo.blocoId) return b;
        if (b.tipo === "campos") {
          const item: ItemCampo = { chave: extra.chave, rotulo: extra.rotulo, largura: tipo === "textarea" ? 2 : 1 };
          const itens = novoCampo.idx === null ? [...b.itens, item] : b.itens.map((it, i) => (i === novoCampo.idx ? item : it));
          return { ...b, itens };
        }
        if (b.tipo === "caixa") return { ...b, chave: extra.chave, rotulo: b.rotulo || extra.rotulo };
        return b;
      });
      return { ...s, camposExtras: [...s.camposExtras, extra], blocos };
    });
    setNovoCampo(null);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={novo ? "Editar documento novo" : `Personalizar: ${original?.titulo ?? m.titulo}`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div>
            {personalizado && (
              <Btn variant="danger" size="sm" onClick={removerModelo}>
                {novo ? <><Icon name="trash" className="h-3.5 w-3.5" /> Excluir documento</> : "Restaurar modelo padrão"}
              </Btn>
            )}
          </div>
          <div className="flex gap-2">
            <Btn onClick={onClose}>Cancelar</Btn>
            <Btn variant="primary" loading={salvando} onClick={salvar}><Icon name="check" className="h-4 w-4" /> Salvar modelo</Btn>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Blocos */}
        <div className="grid content-start gap-3">
          <div className="grid gap-3 rounded-3xl bg-soft/60 p-3 sm:grid-cols-[1fr_auto]">
            <Field label="Nome do documento"><Input value={m.titulo} onChange={(e) => setM({ ...m, titulo: e.target.value })} /></Field>
            <Field label="Folha">
              <Select value={m.landscape ? "l" : "p"} onChange={(e) => setM({ ...m, landscape: e.target.value === "l" })}>
                <option value="p">A4 em pé</option>
                <option value="l">A4 deitada</option>
              </Select>
            </Field>
          </div>

          <p className="px-1 text-xs text-muted">Arraste os blocos (ou use as setas) para mudar de lugar. Clique no lápis para editar o conteúdo.</p>

          <ol className="grid gap-2">
            {m.blocos.map((b, i) => {
              const info = BLOCO_INFO[b.tipo];
              const editando = aberto === b.id;
              return (
                <li
                  key={b.id}
                  draggable
                  onDragStart={() => setArrastando(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (arrastando !== null) mover(arrastando, i);
                    setArrastando(null);
                  }}
                  onDragEnd={() => setArrastando(null)}
                  className={`rounded-2xl border bg-card transition ${editando ? "border-accent-strong shadow-md" : "border-line"} ${arrastando === i ? "opacity-40" : ""}`}
                >
                  <div className="flex items-center gap-2 p-2">
                    <span className="cursor-grab px-1 text-muted" title="Arrastar">⋮⋮</span>
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-xl bg-soft text-accent-strong"><Icon name={info.icone} className="h-4 w-4" /></span>
                    <button onClick={() => setAberto(editando ? null : b.id)} className="min-w-0 flex-1 text-left">
                      <b className="block truncate text-sm">{info.nome}</b>
                      <span className="block truncate text-[11px] text-muted">{resumo(b, m.camposExtras)}</span>
                    </button>
                    <div className="flex flex-none items-center">
                      <BotaoIcone titulo="Subir" onClick={() => mover(i, i - 1)} disabled={i === 0}>↑</BotaoIcone>
                      <BotaoIcone titulo="Descer" onClick={() => mover(i, i + 1)} disabled={i === m.blocos.length - 1}>↓</BotaoIcone>
                      <BotaoIcone titulo="Editar" onClick={() => setAberto(editando ? null : b.id)}><Icon name="edit" className="h-3.5 w-3.5" /></BotaoIcone>
                      <BotaoIcone titulo="Remover" perigo onClick={() => remover(b.id)}><Icon name="trash" className="h-3.5 w-3.5" /></BotaoIcone>
                    </div>
                  </div>
                  {editando && (
                    <div className="border-t border-line p-3">
                      <EditorBloco b={b} extras={m.camposExtras} set={(p) => setBloco(b.id, p)} onNovoCampo={(idx) => setNovoCampo({ blocoId: b.id, idx })} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {adicionar ? (
            <div className="rounded-3xl border border-dashed border-accent-strong/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">Adicionar bloco {aberto ? "abaixo do selecionado" : "no final"}</p>
                <button onClick={() => setAdicionar(false)} className="text-xs text-muted hover:text-ink">Fechar</button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(BLOCO_INFO) as TipoBloco[]).map((t) => (
                  <button key={t} onClick={() => inserir(t)} className="flex items-start gap-2 rounded-2xl border border-line p-2.5 text-left hover:border-accent-strong hover:bg-soft/60">
                    <Icon name={BLOCO_INFO[t].icone} className="mt-0.5 h-4 w-4 flex-none text-accent-strong" />
                    <span>
                      <b className="block text-xs">{BLOCO_INFO[t].nome}</b>
                      <span className="text-[11px] text-muted">{BLOCO_INFO[t].dica}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Btn onClick={() => setAdicionar(true)}><Icon name="plus" className="h-4 w-4" /> Adicionar bloco (texto, campos, seção…)</Btn>
          )}
        </div>

        {/* Prévia */}
        <div className="lg:sticky lg:top-0 lg:self-start">
          <p className="mb-2 text-xs text-muted">Prévia {dados ? "com os dados do atendimento aberto" : "com dados de exemplo"}</p>
          <FolhaPreview doc={m.chave as DocKey} dados={exemplo} empresa={empresa} numero={numero} modelo={m} className="p-2" />
        </div>
      </div>

      {novoCampo && <NovoCampoModal onClose={() => setNovoCampo(null)} onCriar={criarCampo} />}
    </Modal>
  );
}

function BotaoIcone({ titulo, onClick, disabled, perigo, children }: { titulo: string; onClick: () => void; disabled?: boolean; perigo?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-full text-sm text-muted transition disabled:opacity-30 ${perigo ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-soft hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function resumo(b: Bloco, extras: CampoExtra[]): string {
  switch (b.tipo) {
    case "titulo": return b.texto;
    case "secao": return b.texto;
    case "texto": return b.texto.slice(0, 80);
    case "campos": return b.itens.map((i) => i.rotulo || rotuloCampo(i.chave, extras)).join(" · ") || "Sem campos";
    case "lista": case "checklist": return b.itens.join(" · ");
    case "falecido": return b.completo ? "Completo (com filiação, CPF…)" : "Resumido";
    case "itens": return b.valores ? "Com valores e total" : "Só descrição e quantidade";
    case "caixa": return b.rotulo || rotuloCampo(b.chave, extras);
    case "assinaturas": return `${b.a} / ${b.b}`;
    case "espaco": return `${b.altura} mm`;
    default: return BLOCO_INFO[b.tipo].dica;
  }
}

/** Formulário de cada tipo de bloco. */
function EditorBloco({ b, extras, set, onNovoCampo }: { b: Bloco; extras: CampoExtra[]; set: (p: Partial<Bloco>) => void; onNovoCampo: (idx: number | null) => void }) {
  switch (b.tipo) {
    case "titulo":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título"><Input value={b.texto} onChange={(e) => set({ texto: e.target.value })} /></Field>
          <Field label="Subtítulo (opcional)"><Input value={b.sub ?? ""} onChange={(e) => set({ sub: e.target.value })} /></Field>
        </div>
      );
    case "secao":
      return <Field label="Texto da faixa"><Input value={b.texto} onChange={(e) => set({ texto: e.target.value })} /></Field>;
    case "texto":
      return (
        <div className="grid gap-3">
          <Field label="Texto">
            <Textarea rows={5} value={b.texto} onChange={(e) => set({ texto: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Inserir dado do atendimento no texto">
              <Select
                value=""
                onChange={(e) => {
                  if (e.target.value) set({ texto: `${b.texto}${b.texto.endsWith(" ") || !b.texto ? "" : " "}{${e.target.value}}` });
                }}
              >
                <option value="">Escolha um campo…</option>
                <optgroup label="Empresa e documento">
                  {ESPECIAIS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                </optgroup>
                <OpcoesCampo extras={extras} />
              </Select>
            </Field>
            <Field label="Alinhamento">
              <Select value={b.alinhamento ?? "justificado"} onChange={(e) => set({ alinhamento: e.target.value as "justificado" })}>
                <option value="justificado">Justificado</option>
                <option value="centro">Centralizado</option>
                <option value="direita">À direita</option>
              </Select>
            </Field>
          </div>
          <p className="text-[11px] text-muted">Os campos aparecem entre chaves, ex.: {"{falecido_nome}"}. Na folha viram o dado preenchido, em negrito.</p>
        </div>
      );
    case "lista":
    case "checklist":
      return (
        <Field label="Itens (um por linha)">
          <Textarea rows={5} value={b.itens.join("\n")} onChange={(e) => set({ itens: e.target.value.split("\n") })} />
        </Field>
      );
    case "falecido":
      return (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={b.completo} onChange={(e) => set({ completo: e.target.checked })} className="h-4 w-4 accent-[var(--accent-strong)]" />
          Mostrar dados completos (CPF, estado civil, filiação, profissão…)
        </label>
      );
    case "itens":
      return (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={b.valores} onChange={(e) => set({ valores: e.target.checked })} className="h-4 w-4 accent-[var(--accent-strong)]" />
          Mostrar valores, desconto e total
        </label>
      );
    case "caixa":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título da caixa"><Input value={b.rotulo} onChange={(e) => set({ rotulo: e.target.value })} /></Field>
          <Field label="Campo que preenche a caixa">
            <Select
              value={b.chave}
              onChange={(e) => (e.target.value === "__novo" ? onNovoCampo(null) : set({ chave: e.target.value }))}
            >
              <OpcoesCampo extras={extras} />
              <option value="__novo">+ Criar campo novo…</option>
            </Select>
          </Field>
        </div>
      );
    case "assinaturas":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Assinatura da esquerda"><Input value={b.a} onChange={(e) => set({ a: e.target.value })} /></Field>
          <Field label="Assinatura da direita"><Input value={b.b} onChange={(e) => set({ b: e.target.value })} /></Field>
        </div>
      );
    case "espaco":
      return (
        <Field label="Altura do espaço (mm)">
          <Input type="number" min={2} max={80} value={b.altura} onChange={(e) => set({ altura: Number(e.target.value) })} />
        </Field>
      );
    case "campos": {
      const setItem = (i: number, p: Partial<ItemCampo>) => set({ itens: b.itens.map((it, idx) => (idx === i ? { ...it, ...p } : it)) });
      const moverItem = (de: number, para: number) => {
        if (para < 0 || para >= b.itens.length) return;
        const l = [...b.itens];
        const [x] = l.splice(de, 1);
        l.splice(para, 0, x);
        set({ itens: l });
      };
      return (
        <div className="grid gap-3">
          <Field label="Colunas por linha">
            <Select value={String(b.colunas)} onChange={(e) => set({ colunas: e.target.value === "3" ? 3 : 2 })}>
              <option value="2">2 colunas</option>
              <option value="3">3 colunas</option>
            </Select>
          </Field>
          <div className="grid gap-2">
            {b.itens.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl bg-soft/60 p-2 sm:grid-cols-[1fr_1fr_84px_auto]">
                <Input value={it.rotulo} placeholder="Rótulo na folha" onChange={(e) => setItem(i, { rotulo: e.target.value })} />
                <Select
                  className="order-3 col-span-2 sm:order-none sm:col-span-1"
                  value={it.chave}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === "__novo") return onNovoCampo(i);
                    setItem(i, { chave: v, rotulo: it.rotulo || rotuloCampo(v, extras) });
                  }}
                >
                  <OpcoesCampo extras={extras} />
                  <option value="__novo">+ Criar campo novo…</option>
                </Select>
                <Select className="order-4 sm:order-none" value={String(it.largura)} onChange={(e) => setItem(i, { largura: Number(e.target.value) as 1 | 2 | 3 })}>
                  <option value="1">Largura 1</option>
                  <option value="2">Largura 2</option>
                  {b.colunas === 3 && <option value="3">Largura 3</option>}
                </Select>
                <div className="order-2 flex sm:order-none">
                  <BotaoIcone titulo="Subir" onClick={() => moverItem(i, i - 1)} disabled={i === 0}>↑</BotaoIcone>
                  <BotaoIcone titulo="Descer" onClick={() => moverItem(i, i + 1)} disabled={i === b.itens.length - 1}>↓</BotaoIcone>
                  <BotaoIcone titulo="Remover" perigo onClick={() => set({ itens: b.itens.filter((_, idx) => idx !== i) })}><Icon name="trash" className="h-3.5 w-3.5" /></BotaoIcone>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" onClick={() => set({ itens: [...b.itens, { chave: "falecido_nome", rotulo: "Falecido(a)", largura: 1 }] })}>
              <Icon name="plus" className="h-3.5 w-3.5" /> Campo existente
            </Btn>
            <Btn size="sm" variant="primary" onClick={() => onNovoCampo(null)}>
              <Icon name="plus" className="h-3.5 w-3.5" /> Criar campo novo
            </Btn>
          </div>
        </div>
      );
    }
    default:
      return <p className="text-xs text-muted">{BLOCO_INFO[b.tipo].dica}. Este bloco não tem opções; mova ou remova como preferir.</p>;
  }
}

function NovoCampoModal({ onClose, onCriar }: { onClose: () => void; onCriar: (rotulo: string, tipo: CampoExtra["tipo"]) => void }) {
  const [rotulo, setRotulo] = useState("");
  const [tipo, setTipo] = useState<CampoExtra["tipo"]>("text");
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Criar campo novo"
      footer={
        <>
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" disabled={!rotulo.trim()} onClick={() => onCriar(rotulo, tipo)}>Criar campo</Btn>
        </>
      }
    >
      <div className="grid gap-3">
        <Field label="Nome do campo (aparece na folha)">
          <Input autoFocus value={rotulo} onChange={(e) => setRotulo(e.target.value)} placeholder="Ex.: Nº do jazigo, Placa do veículo…" />
        </Field>
        <Field label="Tipo de resposta">
          <Select value={tipo} onChange={(e) => setTipo(e.target.value as CampoExtra["tipo"])}>
            <option value="text">Texto curto</option>
            <option value="textarea">Texto longo</option>
            <option value="date">Data</option>
            <option value="time">Hora</option>
          </Select>
        </Field>
        <p className="text-xs text-muted">O campo novo aparece no preenchimento “Por etapas” e pode ser preenchido direto na folha.</p>
      </div>
    </Modal>
  );
}

/* ---------- Aba "Documentos" ---------- */
export function ModelosView({ loja, me }: ViewProps) {
  const { modelos, mapa, carregado, recarregar } = useModelos(loja.id);
  const [editar, setEditar] = useState<{ m: Modelo; personalizado: boolean } | null>(null);
  const podeEditar = me.usuario.role === "supervisor" || me.usuario.permissoes.perfil;
  const novos = modelos.filter((m) => m.chave.startsWith("doc_"));

  if (!carregado) return <div className="grid place-items-center py-24 text-muted"><Spinner className="h-6 w-6" /></div>;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-card p-5">
        <div>
          <h1 className="text-lg font-semibold">Documentos</h1>
          <p className="text-sm text-muted">Personalize as folhas da unidade: mude blocos de lugar, escreva textos e crie campos. Ou crie documentos novos.</p>
        </div>
        {podeEditar && (
          <Btn variant="primary" onClick={() => setEditar({ m: modeloEmBranco(), personalizado: false })}>
            <Icon name="plus" className="h-4 w-4" /> Novo documento
          </Btn>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {DOCS.map((d) => {
          const editavel = EDITAVEIS.includes(d.key);
          const pers = mapa.get(d.key);
          return (
            <article key={d.key} className="flex items-center gap-3 rounded-3xl border border-line/60 bg-card p-4">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-soft text-accent-strong"><Icon name="doc" className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <b className="block truncate text-sm">{pers?.titulo ?? d.titulo}</b>
                <span className="text-xs text-muted">
                  {!editavel ? "Tem editor próprio dentro do atendimento" : pers ? "Personalizado" : "Modelo padrão"}
                </span>
              </div>
              {editavel && podeEditar && (
                <Btn size="sm" onClick={() => setEditar({ m: pers ?? modeloPadrao(d.key)!, personalizado: !!pers })}>
                  <Icon name="edit" className="h-3.5 w-3.5" /> {pers ? "Editar" : "Personalizar"}
                </Btn>
              )}
            </article>
          );
        })}
        {novos.map((m) => (
          <article key={m.chave} className="flex items-center gap-3 rounded-3xl border border-accent-strong/40 bg-card p-4">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-accent/50 text-accent-ink"><Icon name="plus" className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm">{m.titulo}</b>
              <span className="text-xs text-muted">Documento criado pela unidade</span>
            </div>
            {podeEditar && (
              <Btn size="sm" onClick={() => setEditar({ m, personalizado: true })}><Icon name="edit" className="h-3.5 w-3.5" /> Editar</Btn>
            )}
          </article>
        ))}
      </div>

      {!podeEditar && <p className="text-center text-xs text-muted">Somente quem tem permissão de “Perfil” pode alterar os modelos.</p>}

      {editar && (
        <EditorModelo
          lojaId={loja.id}
          loja={loja}
          inicial={editar.m}
          personalizado={editar.personalizado}
          onClose={() => setEditar(null)}
          onSalvo={() => {
            setEditar(null);
            recarregar();
          }}
          onRemovido={() => {
            setEditar(null);
            recarregar();
          }}
        />
      )}
    </div>
  );
}
