"use client";
/** Tabela de itens do orçamento / ordem de serviço: quantidade, valor unitário, subtotal e total. */
import { useState } from "react";
import { Icon } from "@/components/ui";
import type { Coroa, Urna } from "@/components/app/types";
import { parseMoney, totalItens, type AtendimentoDados, type ItemOrcamento } from "@/lib/fields";
import { brl, comDesconto } from "@/lib/client";

/** Serviços comuns para adicionar com um toque (valor fica em branco para a funerária ajustar). */
const SERVICOS = [
  "Remoção do corpo",
  "Tanatopraxia",
  "Higienização e preparo",
  "Ornamentação da urna",
  "Locação de capela",
  "Translado / cortejo",
  "Taxa de sepultamento",
  "Véu e paramentos",
  "Livro de presença",
  "Lanche / café para velório",
];

const numCls =
  "h-9 w-full rounded-xl border border-line bg-soft/60 px-2 text-right text-sm outline-none focus:border-accent-strong focus:bg-card focus:ring-2 focus:ring-accent/50";

export function ItensTabela({
  dados,
  onChange,
  urnas,
  coroas,
}: {
  dados: AtendimentoDados;
  onChange: (d: AtendimentoDados) => void;
  urnas: Urna[];
  coroas: Coroa[];
}) {
  const [aberto, setAberto] = useState<"" | "urnas" | "coroas" | "servicos">("");
  const itens = dados.itens;
  const setItens = (n: ItemOrcamento[]) => onChange({ ...dados, itens: n });
  const setItem = (i: number, patch: Partial<ItemOrcamento>) => setItens(itens.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const add = (it: ItemOrcamento) => {
    const ja = itens.findIndex((x) => x.descricao === it.descricao && x.valor === it.valor);
    if (ja >= 0) setItem(ja, { qtd: itens[ja].qtd + 1 });
    else setItens([...itens, it]);
  };
  const addUrna = (u: Urna) => {
    const item = { descricao: `Urna ${u.nome}`, qtd: 1, valor: comDesconto(u.valor, u.descontoPct) };
    const resto = itens.filter((i) => !i.descricao.startsWith("Urna "));
    onChange({ ...dados, campos: { ...dados.campos, urna_nome: u.nome }, itens: [item, ...resto] });
    setAberto("");
  };

  const bruto = totalItens(itens);
  const desc = parseMoney(dados.campos.orcamento_desconto);
  const total = Math.max(0, bruto - desc);
  const qtdTotal = itens.reduce((s, i) => s + (Number(i.qtd) || 0), 0);

  const atalho = (k: typeof aberto, label: string, icon: string) => (
    <button
      type="button"
      onClick={() => setAberto(aberto === k ? "" : k)}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${aberto === k ? "bg-nav text-nav-ink" : "bg-soft text-ink hover:brightness-95"}`}
    >
      <Icon name={icon} className="h-3.5 w-3.5" /> {label}
    </button>
  );

  return (
    <div className="rounded-3xl border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Itens do orçamento</p>
          <p className="text-xs text-muted">{itens.length} item(ns) · {qtdTotal} unidade(s)</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {atalho("urnas", "Urna", "box")}
          {atalho("coroas", "Coroa", "tag")}
          {atalho("servicos", "Serviço", "plus")}
          <button
            type="button"
            onClick={() => setItens([...itens, { descricao: "", qtd: 1, valor: 0 }])}
            className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink hover:brightness-95"
          >
            <Icon name="plus" className="h-3.5 w-3.5" /> Linha em branco
          </button>
        </div>
      </div>

      {aberto && (
        <div className="flex flex-wrap gap-1.5 border-b border-line bg-soft/40 px-4 py-3">
          {aberto === "urnas" &&
            (urnas.length ? (
              urnas.map((u) => (
                <button key={u.id} type="button" onClick={() => addUrna(u)} className="rounded-full border border-line bg-card px-3 py-1.5 text-xs hover:border-accent-strong">
                  {u.nome} · <b>{brl(comDesconto(u.valor, u.descontoPct))}</b>
                  {u.quantidade <= 0 && <span className="text-danger"> (sem estoque)</span>}
                </button>
              ))
            ) : (
              <p className="text-xs text-muted">Nenhuma urna cadastrada no estoque.</p>
            ))}
          {aberto === "coroas" &&
            (coroas.filter((c) => c.ativo).length ? (
              coroas
                .filter((c) => c.ativo)
                .map((c) => (
                  <button key={c.id ?? c.tamanho} type="button" onClick={() => add({ descricao: `Coroa ${c.tipo === "natural" ? "natural" : "artificial"} ${c.tamanho}`, qtd: 1, valor: comDesconto(c.valor, c.descontoPct) })} className="rounded-full border border-line bg-card px-3 py-1.5 text-xs hover:border-accent-strong">
                    {c.tipo === "natural" ? "Natural" : "Artificial"} {c.tamanho} · <b>{brl(comDesconto(c.valor, c.descontoPct))}</b>
                  </button>
                ))
            ) : (
              <p className="text-xs text-muted">Nenhuma coroa ativa no estoque.</p>
            ))}
          {aberto === "servicos" &&
            SERVICOS.map((s) => (
              <button key={s} type="button" onClick={() => add({ descricao: s, qtd: 1, valor: 0 })} className="rounded-full border border-line bg-card px-3 py-1.5 text-xs hover:border-accent-strong">
                + {s}
              </button>
            ))}
        </div>
      )}

      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="w-8 px-3 py-2 font-medium">#</th>
              <th className="px-2 py-2 font-medium">Descrição</th>
              <th className="w-[112px] px-2 py-2 text-center font-medium">Qtd</th>
              <th className="w-[104px] px-2 py-2 text-right font-medium">Unitário (R$)</th>
              <th className="w-[104px] px-2 py-2 text-right font-medium">Subtotal</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {itens.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                  Nenhum item ainda. Use os atalhos acima para adicionar urna, coroa ou serviços.
                </td>
              </tr>
            )}
            {itens.map((it, i) => (
              <tr key={i} className="border-t border-line/70">
                <td className="px-3 py-2 text-xs text-muted">{i + 1}</td>
                <td className="px-2 py-2">
                  <input
                    value={it.descricao}
                    onChange={(e) => setItem(i, { descricao: e.target.value })}
                    placeholder="Descrição do item"
                    className="h-9 w-full rounded-xl border border-line bg-soft/60 px-3 text-sm outline-none focus:border-accent-strong focus:bg-card focus:ring-2 focus:ring-accent/50"
                  />
                </td>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label="Diminuir" onClick={() => setItem(i, { qtd: Math.max(1, (Number(it.qtd) || 1) - 1) })} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-soft text-base leading-none hover:brightness-95">−</button>
                    <input type="number" min={1} value={it.qtd} onChange={(e) => setItem(i, { qtd: Math.max(0, Number(e.target.value)) })} className={`${numCls} text-center`} />
                    <button type="button" aria-label="Aumentar" onClick={() => setItem(i, { qtd: (Number(it.qtd) || 0) + 1 })} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-soft text-base leading-none hover:brightness-95">+</button>
                  </div>
                </td>
                <td className="px-2 py-2">
                  <input type="number" min={0} step="0.01" value={it.valor} onChange={(e) => setItem(i, { valor: Number(e.target.value) })} className={numCls} />
                </td>
                <td className="px-2 py-2 text-right font-medium tabular-nums">{brl((Number(it.qtd) || 0) * (Number(it.valor) || 0))}</td>
                <td className="px-2 py-2">
                  <button type="button" title="Remover item" onClick={() => setItens(itens.filter((_, idx) => idx !== i))} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-1 border-t border-line px-4 py-3 text-sm">
        <div className="flex justify-between text-muted"><span>Subtotal</span><span className="tabular-nums">{brl(bruto)}</span></div>
        <div className="flex items-center justify-between gap-3 text-muted">
          <span>Desconto (R$)</span>
          <input
            value={dados.campos.orcamento_desconto ?? ""}
            onChange={(e) => onChange({ ...dados, campos: { ...dados.campos, orcamento_desconto: e.target.value } })}
            placeholder="0,00"
            inputMode="decimal"
            className="h-8 w-28 rounded-xl border border-line bg-soft/60 px-2 text-right text-sm text-ink outline-none focus:border-accent-strong focus:ring-2 focus:ring-accent/50"
          />
        </div>
        <div className="mt-1 flex items-center justify-between rounded-2xl bg-nav px-4 py-2.5 text-nav-ink">
          <span className="text-xs uppercase tracking-widest opacity-70">Total</span>
          <span className="text-lg font-semibold tabular-nums">{brl(total)}</span>
        </div>
      </div>
    </div>
  );
}
