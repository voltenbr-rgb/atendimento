/** Normaliza o payload do atendimento garantindo apenas dados textuais leves. */
import { num } from "@/lib/auth";
import type { AtendimentoDados } from "@/lib/fields";

export function sanitizarDados(d: unknown): AtendimentoDados {
  const o = (d ?? {}) as Partial<AtendimentoDados>;
  const campos: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.campos ?? {})) campos[k.slice(0, 60)] = String(v ?? "").slice(0, 2000);
  const itens = (Array.isArray(o.itens) ? o.itens : []).slice(0, 60).map((i) => ({
    descricao: String(i?.descricao ?? "").slice(0, 200),
    qtd: num(i?.qtd, 1),
    valor: num(i?.valor, 0),
  }));
  const overrides: Record<string, Record<string, string>> = {};
  for (const [doc, m] of Object.entries(o.overrides ?? {})) {
    const key = doc.slice(0, 30);
    overrides[key] = {};
    for (const [k, v] of Object.entries(m ?? {})) overrides[key][k.slice(0, 60)] = String(v ?? "").slice(0, 2000);
  }
  return { campos, itens, overrides };
}
