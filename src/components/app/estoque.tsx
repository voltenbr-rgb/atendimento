"use client";
/** Controle de estoque: urnas (foto, valor, descrição, quantidade), coroas artificiais e naturais e descontos. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Btn, Card, Field, Icon, Input, Modal, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { FORMATO_QUADRADO, FORMATO_VERTICAL, RecorteFoto } from "@/components/app/recorte-foto";
import type { Coroa, Urna, ViewProps } from "@/components/app/types";
import { api, brl, comDesconto, enviarImagem } from "@/lib/client";

/** Copia texto com fallback para ambientes sem Clipboard API. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

/** Miniatura clicável que envia (comprimida) a foto do modelo de coroa. */
function FotoMini({ value, onChange, disabled }: { value?: string; onChange: (url: string) => void; disabled?: boolean }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const id = useState(() => `foto-${Math.random().toString(36).slice(2)}`)[0];
  async function escolher(file?: File) {
    if (!file) return;
    setLoading(true);
    try {
      onChange(await enviarImagem(file, 600));
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="relative">
      <label
        htmlFor={disabled ? undefined : id}
        title={value ? "Trocar foto do modelo" : "Enviar foto do modelo"}
        className={`grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-soft/60 text-muted ${disabled ? "" : "cursor-pointer hover:bg-soft"}`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : loading ? (
          <Spinner className="h-4 w-4" />
        ) : (
          <Icon name="img" className="h-4 w-4" />
        )}
      </label>
      {value && !disabled && (
        <button type="button" onClick={() => onChange("")} title="Remover foto" className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-danger text-white">
          <Icon name="x" className="h-2.5 w-2.5" />
        </button>
      )}
      <input id={id} type="file" accept="image/*" hidden onChange={(e) => { escolher(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

/** Abas Artificiais / Naturais com um editor para cada tipo. */
export function CoroasPainel({ lojaId, coroas, onSaved, canEdit = true }: { lojaId: number; coroas: Coroa[]; onSaved?: (c: Coroa[]) => void; canEdit?: boolean }) {
  const [tipo, setTipo] = useState<"artificial" | "natural">("artificial");
  const qtd = (t: string) => coroas.filter((c) => (c.tipo === "natural" ? "natural" : "artificial") === t).length;
  return (
    <div>
      <div className="mb-3 flex gap-1 rounded-full bg-soft p-1 text-sm">
        {([["artificial", "Artificiais"], ["natural", "Naturais"]] as const).map(([k, t]) => (
          <button key={k} type="button" onClick={() => setTipo(k)} className={`flex-1 rounded-full px-3 py-1.5 ${tipo === k ? "bg-nav font-medium text-nav-ink" : "text-muted"}`}>
            {t} <span className="opacity-60">({qtd(k)})</span>
          </button>
        ))}
      </div>
      <CoroasEditor key={tipo} lojaId={lojaId} inicial={coroas} onSaved={onSaved} canEdit={canEdit} tipo={tipo} />
    </div>
  );
}

/** Editor de coroas/tamanhos — reutilizado no modal da página pública. */
export function CoroasEditor({
  lojaId,
  inicial,
  onSaved,
  canEdit = true,
  tipo = "artificial",
}: {
  lojaId: number;
  inicial: Coroa[];
  onSaved?: (c: Coroa[]) => void;
  canEdit?: boolean;
  tipo?: "artificial" | "natural";
}) {
  const toast = useToast();
  const doTipo = useCallback((l: Coroa[]) => l.filter((c) => (c.tipo === "natural" ? "natural" : "artificial") === tipo), [tipo]);
  const [rows, setRows] = useState<Coroa[]>(() => doTipo(inicial));
  const [saving, setSaving] = useState(false);
  useEffect(() => setRows(doTipo(inicial)), [inicial, doTipo]);
  const natural = tipo === "natural";
  const cols = natural ? "sm:grid-cols-[40px_1fr_110px_64px_36px]" : "sm:grid-cols-[40px_1fr_100px_70px_64px_36px]";

  const set = (i: number, p: Partial<Coroa>) => setRows((r) => r.map((x, idx) => (idx === i ? { ...x, ...p } : x)));

  async function salvar() {
    setSaving(true);
    try {
      const r = await api<{ coroas: Coroa[] }>("/api/estoque/coroas", { method: "PUT", body: { lojaId, tipo, coroas: rows } });
      setRows(doTipo(r.coroas));
      onSaved?.(r.coroas);
      toast("Coroas salvas");
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className={`hidden gap-2 px-1 pb-1 text-xs text-muted sm:grid ${cols}`}>
        <span>Foto</span><span>Tamanho / modelo</span><span>Valor (R$)</span>{!natural && <span>Qtd.</span>}<span>Disponível</span><span />
      </div>
      {rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">
          Nenhuma coroa {natural ? "natural" : "artificial"} cadastrada. Use “+ Tamanho” para adicionar.
        </p>
      )}
      <div className="grid gap-2">
        {rows.map((c, i) => (
          <div key={c.id ?? `n${i}`} className={`grid grid-cols-6 items-center gap-2 rounded-2xl bg-bg/60 p-2 sm:bg-transparent sm:p-0 ${cols}`}>
            <FotoMini disabled={!canEdit} value={c.fotoUrl} onChange={(u) => set(i, { fotoUrl: u })} />
            <Input disabled={!canEdit} className="col-span-5 sm:col-span-1" placeholder="Ex.: Média" value={c.tamanho} onChange={(e) => set(i, { tamanho: e.target.value })} />
            <Input disabled={!canEdit} className={`${natural ? "col-span-4" : "col-span-2"} sm:col-span-1`} type="number" min={0} step="0.01" value={c.valor} onChange={(e) => set(i, { valor: Number(e.target.value) })} />
            {!natural && <Input disabled={!canEdit} className="col-span-2 sm:col-span-1" type="number" min={0} value={c.quantidade} onChange={(e) => set(i, { quantidade: Number(e.target.value) })} />}
            <label className="flex items-center gap-2 text-xs text-muted">
              <input disabled={!canEdit} type="checkbox" checked={c.ativo} onChange={(e) => set(i, { ativo: e.target.checked })} className="h-4 w-4 accent-[var(--accent-strong)]" /> <span className="sm:hidden">Disponível</span>
            </label>
            {canEdit && (
              <button onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger" title="Remover">
                <Icon name="trash" className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {natural ? "Coroas naturais são feitas sob encomenda (sem controle de quantidade). " : ""}
        Desmarcar “Disponível” mantém a coroa na página pública como “Indisponível no momento”. Envie uma foto para mostrar o modelo ao cliente.
      </p>
      {canEdit && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn size="sm" onClick={() => setRows((r) => [...r, { tamanho: "", valor: 0, quantidade: 0, descontoPct: 0, ativo: true, fotoUrl: "", tipo }])}><Icon name="plus" className="h-3.5 w-3.5" /> Tamanho</Btn>
          <Btn size="sm" variant="dark" loading={saving} onClick={salvar}>Salvar coroas {natural ? "naturais" : "artificiais"}</Btn>
        </div>
      )}
    </div>
  );
}

export function EstoqueView({ loja, me }: ViewProps) {
  const toast = useToast();
  const canEdit = me.usuario.permissoes.estoque;
  const [urnas, setUrnas] = useState<Urna[] | null>(null);
  const [coroas, setCoroas] = useState<Coroa[]>([]);
  const [edit, setEdit] = useState<Partial<Urna> | null>(null);
  const [descOpen, setDescOpen] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const r = await api<{ urnas: Urna[]; coroas: Coroa[] }>(`/api/estoque?lojaId=${loja.id}`);
      setUrnas(r.urnas);
      setCoroas(r.coroas);
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }, [loja.id, toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function qtd(u: Urna, delta: number) {
    const nova = Math.max(0, u.quantidade + delta);
    setUrnas((l) => l!.map((x) => (x.id === u.id ? { ...x, quantidade: nova } : x)));
    try {
      await api("/api/estoque/urnas", { method: "PATCH", body: { id: u.id, quantidade: nova } });
    } catch (e) {
      toast((e as Error).message, "erro");
      carregar();
    }
  }

  async function excluir(u: Urna) {
    if (!confirm(`Excluir a urna "${u.nome}"?`)) return;
    try {
      await api(`/api/estoque/urnas?id=${u.id}`, { method: "DELETE" });
      toast("Urna excluída");
      carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }

  async function copiarLink() {
    const url = `${location.origin}/c/${loja.slug}`;
    toast((await copiar(url)) ? "Link de consulta copiado" : url);
  }

  const totalCoroas = coroas.reduce((s, c) => s + c.quantidade, 0);

  return (
    <div className="anim-in grid gap-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Controle de estoque</h1>
            <p className="text-sm text-muted">{urnas?.length ?? 0} modelo(s) de urna · {totalCoroas} coroa(s) artificial(is)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn onClick={copiarLink}><Icon name="link" className="h-4 w-4" /> Link para atendentes</Btn>
            <a href={`/c/${loja.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full border border-line px-4 text-sm hover:bg-soft"><Icon name="eye" className="mr-2 h-4 w-4" />Abrir</a>
            {canEdit && <Btn variant="soft" onClick={() => setDescOpen(true)}><Icon name="tag" className="h-4 w-4" /> Aplicar desconto</Btn>}
            {canEdit && <Btn variant="primary" onClick={() => setEdit({ nome: "", valor: 0, descricao: "", fotoUrl: "", quantidade: 1 })}><Icon name="plus" className="h-4 w-4" /> Nova urna</Btn>}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div>
          {!urnas ? (
            <div className="grid place-items-center py-16 text-muted"><Spinner className="h-6 w-6" /></div>
          ) : urnas.length === 0 ? (
            <Card className="py-14 text-center text-sm text-muted">Nenhuma urna cadastrada ainda.</Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {urnas.map((u) => (
                <article key={u.id} className="anim-in flex gap-3 rounded-3xl border border-line/60 bg-card p-3">
                  <div className="relative h-24 w-[72px] flex-none overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                    {u.fotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={u.fotoUrl} alt={u.nome} className="h-full w-full object-contain" loading="lazy" />
                    ) : (
                      <div className="grid h-full place-items-center text-muted"><Icon name="box" className="h-7 w-7" /></div>
                    )}
                    {u.descontoPct > 0 && <span className="absolute left-1 top-1 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-ink">−{u.descontoPct}%</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold">{u.nome}</h3>
                      <Badge tone={u.quantidade > 0 ? "ok" : "danger"}>{u.quantidade > 0 ? "Disponível" : "Esgotada"}</Badge>
                    </div>
                    <p className="text-base font-semibold">
                      {brl(comDesconto(u.valor, u.descontoPct))}
                      {u.descontoPct > 0 && <span className="ml-2 text-xs font-normal text-muted line-through">{brl(u.valor)}</span>}
                    </p>
                    <p className="line-clamp-1 text-xs text-muted" title={u.descricao}>{u.descricao || "Sem descrição."}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 rounded-full bg-soft p-0.5">
                        {canEdit && <button onClick={() => qtd(u, -1)} className="h-6 w-6 rounded-full bg-card text-sm" aria-label="Diminuir">−</button>}
                        <span className="min-w-12 text-center text-xs font-medium">{u.quantidade} un.</span>
                        {canEdit && <button onClick={() => qtd(u, 1)} className="h-6 w-6 rounded-full bg-card text-sm" aria-label="Aumentar">+</button>}
                      </div>
                      {canEdit && (
                        <div className="flex gap-1">
                          <button onClick={() => setEdit(u)} className="grid h-8 w-8 place-items-center rounded-full bg-soft text-muted hover:text-ink" title="Editar"><Icon name="edit" className="h-3.5 w-3.5" /></button>
                          <button onClick={() => excluir(u)} className="grid h-8 w-8 place-items-center rounded-full bg-soft text-muted hover:text-danger" title="Excluir"><Icon name="trash" className="h-3.5 w-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <Card className="h-fit">
          <h2 className="font-semibold">Coroas de flores</h2>
          <p className="mb-4 text-xs text-muted">Artificiais com quantidade em estoque; naturais sob encomenda. Ambas aparecem na página pública.</p>
          <CoroasPainel lojaId={loja.id} coroas={coroas} onSaved={setCoroas} canEdit={canEdit} />
          {coroas.some((c) => c.descontoPct > 0) && <p className="mt-3 text-xs text-muted">Desconto ativo: {coroas.find((c) => c.descontoPct > 0)?.descontoPct}% nas coroas.</p>}
        </Card>
      </div>

      {edit && <UrnaModal lojaId={loja.id} urna={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); carregar(); }} />}
      {descOpen && <DescontoModal lojaId={loja.id} urnas={urnas ?? []} onClose={() => setDescOpen(false)} onDone={() => { setDescOpen(false); carregar(); }} />}
    </div>
  );
}

/** Foto da urna com enquadramento obrigatório em 1:1 ou 9:16. */
function FotoUrna({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const toast = useToast();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="grid h-32 w-24 flex-none place-items-center overflow-hidden rounded-2xl border border-dashed border-line bg-white text-muted hover:bg-soft"
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-contain" />
        ) : (
          <Icon name="img" className="h-7 w-7" />
        )}
      </button>
      <div className="text-xs text-muted">
        <p className="mb-1 text-sm font-medium text-ink">Foto da urna</p>
        <p>Você enquadra a urna no formato quadrado (1:1) ou vertical (9:16) antes do envio.</p>
        <div className="mt-2 flex gap-3">
          <button type="button" onClick={() => input.current?.click()} className="font-medium text-accent-strong">{value ? "Trocar foto" : "Escolher foto"}</button>
          {value && <button type="button" onClick={() => onChange("")} className="text-danger">Remover</button>}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setArquivo(f);
          e.target.value = "";
        }}
      />
      {arquivo && (
        <RecorteFoto
          file={arquivo}
          titulo="Enquadrar foto da urna"
          formatos={[FORMATO_QUADRADO, FORMATO_VERTICAL]}
          larguraFinal={720}
          onClose={() => setArquivo(null)}
          onPronto={(url) => {
            onChange(url);
            setArquivo(null);
            toast("Foto da urna enquadrada e enviada");
          }}
        />
      )}
    </div>
  );
}

function UrnaModal({ lojaId, urna, onClose, onSaved }: { lojaId: number; urna: Partial<Urna>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ nome: urna.nome ?? "", valor: urna.valor ?? 0, descricao: urna.descricao ?? "", fotoUrl: urna.fotoUrl ?? "", quantidade: urna.quantidade ?? 0 });
  const [saving, setSaving] = useState(false);

  async function salvar() {
    if (!f.nome.trim()) return toast("Informe o nome/modelo", "erro");
    setSaving(true);
    try {
      if (urna.id) await api("/api/estoque/urnas", { method: "PATCH", body: { id: urna.id, ...f } });
      else await api("/api/estoque/urnas", { body: { lojaId, ...f } });
      toast("Urna salva");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "erro");
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={urna.id ? "Editar urna" : "Nova urna"} footer={<><Btn onClick={onClose}>Cancelar</Btn><Btn variant="primary" loading={saving} onClick={salvar}>Salvar</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><FotoUrna value={f.fotoUrl} onChange={(u) => setF({ ...f, fotoUrl: u })} /></div>
        <Field label="Nome / modelo" className="sm:col-span-2"><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
        <Field label="Valor (R$)"><Input type="number" min={0} step="0.01" value={f.valor} onChange={(e) => setF({ ...f, valor: Number(e.target.value) })} /></Field>
        <Field label="Quantidade em estoque"><Input type="number" min={0} value={f.quantidade} onChange={(e) => setF({ ...f, quantidade: Number(e.target.value) })} /></Field>
        <Field label="Descrição detalhada (o que acompanha / compõe a urna)" className="sm:col-span-2">
          <Textarea rows={5} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} placeholder={"Ex.:\n- Madeira maciça, acabamento em verniz\n- Alças metálicas\n- Visor de vidro\n- Forro e babado em tecido"} />
        </Field>
      </div>
    </Modal>
  );
}

function DescontoModal({ lojaId, urnas, onClose, onDone }: { lojaId: number; urnas: Urna[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [alvo, setAlvo] = useState<"todos" | "urna">("todos");
  const [urnaId, setUrnaId] = useState<number>(urnas[0]?.id ?? 0);
  const [pct, setPct] = useState(10);
  const [loading, setLoading] = useState(false);

  async function aplicar(valor: number) {
    setLoading(true);
    try {
      await api("/api/estoque/desconto", { body: { lojaId, alvo, urnaId, pct: valor } });
      toast(valor ? `Desconto de ${valor}% aplicado` : "Desconto removido");
      onDone();
    } catch (e) {
      toast((e as Error).message, "erro");
      setLoading(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Aplicar desconto" size="sm"
      footer={<><Btn onClick={() => aplicar(0)} disabled={loading}>Remover desconto</Btn><Btn variant="primary" loading={loading} onClick={() => aplicar(pct)}>Aplicar {pct}%</Btn></>}>
      <div className="grid gap-4">
        <div className="grid gap-2">
          {([["todos", "Todos os itens (urnas e coroas)"], ["urna", "Apenas uma urna específica"]] as const).map(([k, t]) => (
            <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm ${alvo === k ? "border-accent-strong bg-accent/30" : "border-line"}`}>
              <input type="radio" checked={alvo === k} onChange={() => setAlvo(k)} className="accent-[var(--accent-strong)]" /> {t}
            </label>
          ))}
        </div>
        {alvo === "urna" && (
          <Field label="Urna">
            <Select value={urnaId} onChange={(e) => setUrnaId(Number(e.target.value))}>
              {urnas.map((u) => <option key={u.id} value={u.id}>{u.nome} — {brl(u.valor)}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Desconto (%)"><Input type="number" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} /></Field>
        <p className="text-xs text-muted">O desconto aparece no link de atendentes, na página pública e ao escolher a urna no atendimento.</p>
      </div>
    </Modal>
  );
}
