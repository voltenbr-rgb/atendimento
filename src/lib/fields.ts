/**
 * Catálogo de campos e documentos do atendimento.
 *
 * Os dados do atendimento são guardados de forma "plana" (chave → texto) para que
 * qualquer documento reaproveite automaticamente o que foi preenchido uma única vez.
 * Cada documento pode ter "ajustes pontuais" (overrides) sem alterar os dados-base.
 *
 * Este arquivo é puro (sem dependências de servidor) e usado por cliente e servidor.
 */

export type ItemOrcamento = { descricao: string; qtd: number; valor: number };

export type AtendimentoDados = {
  /** Campos planos: titular_nome, falecido_nome, data, ... */
  campos: Record<string, string>;
  /** Itens do orçamento / ordem de serviço */
  itens: ItemOrcamento[];
  /** Ajustes pontuais por documento: overrides[docKey][campo] */
  overrides: Record<string, Record<string, string>>;
};

export type FieldType = "text" | "date" | "time" | "textarea" | "tel" | "select";
export type FieldDef = {
  key: string;
  label: string;
  type?: FieldType;
  options?: string[];
  span?: 1 | 2;
};
export type GroupDef = { id: string; titulo: string; fields: FieldDef[] };

export const GRUPOS: GroupDef[] = [
  {
    id: "titular",
    titulo: "Titular (responsável)",
    fields: [
      { key: "data", label: "Data do atendimento", type: "date" },
      { key: "titular_nome", label: "Nome completo" },
      { key: "titular_parentesco", label: "Parentesco com o falecido" },
      { key: "titular_cpf", label: "CPF" },
      { key: "titular_rg", label: "RG" },
      { key: "titular_telefone", label: "Telefone / WhatsApp", type: "tel" },
      { key: "titular_email", label: "E-mail" },
      { key: "titular_endereco", label: "Endereço completo", span: 2 },
    ],
  },
  {
    id: "falecido",
    titulo: "Falecido(a)",
    fields: [
      { key: "falecido_nome", label: "Nome completo", span: 2 },
      { key: "falecido_idade", label: "Idade" },
      { key: "falecido_nascimento", label: "Data de nascimento", type: "date" },
      { key: "falecido_data_obito", label: "Data do falecimento", type: "date" },
      { key: "falecido_hora_obito", label: "Hora do falecimento", type: "time" },
      { key: "falecido_local_obito", label: "Local do óbito", span: 2 },
      { key: "falecido_cpf", label: "CPF" },
      { key: "falecido_estado_civil", label: "Estado civil" },
      { key: "falecido_naturalidade", label: "Naturalidade" },
      { key: "falecido_profissao", label: "Profissão" },
      { key: "falecido_pai", label: "Nome do pai" },
      { key: "falecido_mae", label: "Nome da mãe" },
      { key: "falecido_religiao", label: "Religião" },
    ],
  },
  {
    id: "cerimonia",
    titulo: "Velório e sepultamento",
    fields: [
      { key: "capela_local", label: "Local do velório / capela", span: 2 },
      { key: "capela_inicio_data", label: "Início do velório (data)", type: "date" },
      { key: "capela_inicio_hora", label: "Início do velório (hora)", type: "time" },
      { key: "capela_fim_data", label: "Término do velório (data)", type: "date" },
      { key: "capela_fim_hora", label: "Término do velório (hora)", type: "time" },
      { key: "residencia_endereco", label: "Endereço do velório em residência", span: 2 },
      {
        key: "sepultamento_tipo",
        label: "Destinação",
        type: "select",
        options: ["Sepultamento", "Cremação"],
      },
      { key: "sepultamento_local", label: "Cemitério / crematório" },
      { key: "sepultamento_data", label: "Data do sepultamento", type: "date" },
      { key: "sepultamento_hora", label: "Hora do sepultamento", type: "time" },
    ],
  },
  {
    id: "svo",
    titulo: "SVO — Verificação de óbito",
    fields: [
      { key: "svo_local", label: "SVO / unidade de destino" },
      { key: "svo_medico", label: "Médico responsável" },
      { key: "svo_crm", label: "CRM" },
      { key: "svo_declaracao", label: "Nº da Declaração de Óbito" },
      { key: "svo_causa", label: "Causa presumida / informada", span: 2 },
    ],
  },
  {
    id: "thanato",
    titulo: "Tanatopraxia (Thanato)",
    fields: [
      { key: "thanato_procedimento", label: "Procedimento", type: "select", options: ["Conservação", "Formolização", "Higienização e preparo", "Embalsamamento"] },
      { key: "thanato_responsavel", label: "Responsável técnico" },
      { key: "thanato_data", label: "Data do procedimento", type: "date" },
      { key: "thanato_hora", label: "Hora", type: "time" },
      { key: "thanato_obs", label: "Observações técnicas", type: "textarea", span: 2 },
    ],
  },
  {
    id: "comercial",
    titulo: "Serviço, urna e pagamento",
    fields: [
      { key: "urna_nome", label: "Urna escolhida" },
      { key: "forma_pagamento", label: "Forma de pagamento", type: "select", options: ["À vista", "PIX", "Cartão de crédito", "Cartão de débito", "Boleto", "Parcelado", "Plano / convênio"] },
      { key: "orcamento_desconto", label: "Desconto (R$)" },
      { key: "orcamento_validade", label: "Validade do orçamento" },
      { key: "observacoes", label: "Observações gerais", type: "textarea", span: 2 },
    ],
  },
  {
    id: "comunicacao",
    titulo: "Placa e nota de falecimento",
    fields: [
      { key: "placa_frase", label: "Frase da placa", span: 2 },
      { key: "nota_familia", label: "Família enlutada (assinatura da nota)", span: 2 },
      { key: "nota_extra", label: "Informação extra da nota (ex.: missa de 7º dia)", type: "textarea", span: 2 },
      { key: "nota_frase_final", label: "Frase final da nota (padrão: “Que descanse em paz.”)", span: 2 },
    ],
  },
];

export const FIELD_MAP: Record<string, FieldDef> = Object.fromEntries(
  GRUPOS.flatMap((g) => g.fields).map((f) => [f.key, f]),
);

export type DocKey =
  | "atendimento"
  | "svo"
  | "thanato"
  | "capela"
  | "residencia"
  | "orcamento"
  | "ordem"
  | "placa"
  | "nota"
  /** Documentos criados pela própria funerária */
  | `doc_${string}`;

export type DocDef = {
  key: DocKey;
  titulo: string;
  descricao: string;
  landscape?: boolean;
  /** Campos que podem receber ajuste pontual dentro do modal do documento */
  fields: string[];
  /** Grupos de dados mostrados ao preencher este documento */
  grupos: string[];
  /** Campos mínimos para o documento ser considerado "preenchido" */
  essenciais: string[];
};

export const DOCS: DocDef[] = [
  {
    key: "atendimento",
    titulo: "Atendimento",
    descricao: "Ficha completa de atendimento",
    fields: ["data", "titular_nome", "titular_telefone", "falecido_nome", "forma_pagamento", "observacoes"],
    grupos: ["titular", "falecido", "cerimonia", "comercial"],
    essenciais: ["titular_nome", "titular_telefone", "falecido_nome", "falecido_data_obito"],
  },
  {
    key: "svo",
    titulo: "SVO",
    descricao: "Serviço de Verificação de Óbito",
    fields: ["data", "svo_local", "svo_medico", "svo_crm", "svo_declaracao", "svo_causa", "falecido_local_obito"],
    grupos: ["falecido", "svo", "titular"],
    essenciais: ["falecido_nome", "svo_local", "svo_medico", "svo_declaracao"],
  },
  {
    key: "thanato",
    titulo: "Thanato",
    descricao: "Autorização de tanatopraxia",
    fields: ["data", "thanato_procedimento", "thanato_responsavel", "thanato_data", "thanato_hora", "thanato_obs"],
    grupos: ["falecido", "thanato", "titular"],
    essenciais: ["falecido_nome", "thanato_procedimento", "thanato_responsavel", "titular_nome"],
  },
  {
    key: "capela",
    titulo: "Capela",
    descricao: "Reserva e uso de capela",
    fields: ["data", "capela_local", "capela_inicio_data", "capela_inicio_hora", "capela_fim_data", "capela_fim_hora", "observacoes"],
    grupos: ["falecido", "cerimonia", "titular"],
    essenciais: ["falecido_nome", "capela_local", "capela_inicio_data", "capela_inicio_hora"],
  },
  {
    key: "residencia",
    titulo: "Residência",
    descricao: "Velório em residência",
    fields: ["data", "residencia_endereco", "capela_inicio_data", "capela_inicio_hora", "capela_fim_data", "capela_fim_hora", "observacoes"],
    grupos: ["falecido", "cerimonia", "titular"],
    essenciais: ["falecido_nome", "residencia_endereco", "capela_inicio_data", "capela_inicio_hora"],
  },
  {
    key: "orcamento",
    titulo: "Orçamento",
    descricao: "Proposta de serviços e valores",
    fields: ["data", "orcamento_validade", "orcamento_desconto", "forma_pagamento", "observacoes"],
    grupos: ["titular", "comercial"],
    essenciais: ["titular_nome", "forma_pagamento", "@itens"],
  },
  {
    key: "ordem",
    titulo: "Ordem de Serviço",
    descricao: "Execução e checklist do serviço",
    fields: ["data", "sepultamento_tipo", "sepultamento_local", "sepultamento_data", "sepultamento_hora", "urna_nome", "observacoes"],
    grupos: ["falecido", "cerimonia", "comercial"],
    essenciais: ["falecido_nome", "sepultamento_local", "sepultamento_data", "@itens"],
  },
  {
    key: "placa",
    titulo: "Placa de Informação",
    descricao: "Placa de formação — modo paisagem",
    landscape: true,
    fields: ["falecido_nome", "falecido_nascimento", "falecido_data_obito", "capela_local", "capela_inicio_data", "capela_inicio_hora", "sepultamento_local", "sepultamento_data", "sepultamento_hora", "placa_frase"],
    grupos: ["falecido", "cerimonia", "comunicacao"],
    essenciais: ["falecido_nome", "capela_local", "sepultamento_local", "sepultamento_data"],
  },
  {
    key: "nota",
    titulo: "Nota de Falecimento",
    descricao: "Layouts, fundos e foto do(a) falecido(a)",
    fields: ["falecido_nome", "nota_familia", "capela_local", "capela_inicio_data", "capela_inicio_hora", "sepultamento_local", "sepultamento_data", "sepultamento_hora", "nota_extra"],
    grupos: ["falecido", "cerimonia", "comunicacao"],
    essenciais: ["falecido_nome", "nota_familia", "capela_local", "sepultamento_local"],
  },
];

/** Data local de hoje no formato YYYY-MM-DD (preenchimento automático, editável). */
export function hoje(): string {
  return new Date().toLocaleDateString("sv-SE");
}

export function novoAtendimento(): AtendimentoDados {
  return {
    campos: {
      data: hoje(),
      sepultamento_tipo: "Sepultamento",
      orcamento_validade: "15 dias",
      nota_variante: "1",
    },
    itens: [],
    overrides: {},
  };
}

/** Une dados-base e ajustes pontuais do documento (override vence quando preenchido). */
export function resolver(d: AtendimentoDados, doc: DocKey): Record<string, string> {
  const ov = d.overrides?.[doc] ?? {};
  const out: Record<string, string> = { ...d.campos };
  for (const [k, v] of Object.entries(ov)) if (v !== undefined && v !== "") out[k] = v;
  return out;
}

export type StatusDoc = { feitos: number; total: number; estado: "pendente" | "parcial" | "pronto" };

/** Quanto do documento já foi preenchido (usa os dados-base + ajustes do próprio documento). */
export function statusDoc(d: AtendimentoDados, doc: DocDef): StatusDoc {
  const v = resolver(d, doc.key);
  const feitos = doc.essenciais.filter((k) => (k === "@itens" ? d.itens.some((i) => i.descricao.trim()) : !!v[k]?.trim())).length;
  const total = doc.essenciais.length;
  return { feitos, total, estado: feitos === 0 ? "pendente" : feitos >= total ? "pronto" : "parcial" };
}

export function totalItens(itens: ItemOrcamento[]): number {
  return itens.reduce((s, i) => s + (Number(i.qtd) || 0) * (Number(i.valor) || 0), 0);
}

export function parseMoney(v: string | undefined): number {
  if (!v) return 0;
  const n = Number(v.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
