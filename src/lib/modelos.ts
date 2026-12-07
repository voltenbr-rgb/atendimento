/**
 * Modelos de documento em blocos (personalizáveis por unidade).
 * - Documentos existentes podem ser personalizados (copiamos o layout padrão em blocos).
 * - Documentos novos começam de um modelo em branco.
 * Campos extras ficam guardados junto dos dados do atendimento (chaves "x_...").
 * Arquivo puro: usado no cliente e no servidor.
 */
import { DOCS, type DocDef, type DocKey, type FieldType } from "@/lib/fields";

export type ItemCampo = { chave: string; rotulo: string; largura: 1 | 2 | 3 };
export type CampoExtra = { chave: string; rotulo: string; tipo: "text" | "date" | "time" | "textarea" };

export type Bloco =
  | { id: string; tipo: "cabecalho" }
  | { id: string; tipo: "titulo"; texto: string; sub?: string }
  | { id: string; tipo: "secao"; texto: string }
  | { id: string; tipo: "campos"; colunas: 2 | 3; itens: ItemCampo[] }
  | { id: string; tipo: "texto"; texto: string; alinhamento?: "justificado" | "centro" | "direita" }
  | { id: string; tipo: "lista"; itens: string[] }
  | { id: string; tipo: "titular" }
  | { id: string; tipo: "falecido"; completo: boolean }
  | { id: string; tipo: "cerimonia" }
  | { id: string; tipo: "itens"; valores: boolean }
  | { id: string; tipo: "caixa"; chave: string; rotulo: string }
  | { id: string; tipo: "checklist"; itens: string[] }
  | { id: string; tipo: "local_data" }
  | { id: string; tipo: "assinaturas"; a: string; b: string }
  | { id: string; tipo: "espaco"; altura: number };

export type TipoBloco = Bloco["tipo"];

export type Modelo = {
  chave: string;
  titulo: string;
  descricao: string;
  landscape?: boolean;
  blocos: Bloco[];
  camposExtras: CampoExtra[];
};

/** Documentos de formulário que podem ser personalizados (placa e nota têm editor próprio). */
export const EDITAVEIS: DocKey[] = ["atendimento", "svo", "thanato", "capela", "residencia", "orcamento", "ordem"];

export const BLOCO_INFO: Record<TipoBloco, { nome: string; icone: string; dica: string }> = {
  cabecalho: { nome: "Cabeçalho da empresa", icone: "building", dica: "Logo, nome, CNPJ, contatos, número e data" },
  titulo: { nome: "Título", icone: "doc", dica: "Título grande do documento" },
  secao: { nome: "Faixa de seção", icone: "list", dica: "Barra que separa as partes da folha" },
  campos: { nome: "Campos para preencher", icone: "edit", dica: "Linhas com rótulo para preencher" },
  texto: { nome: "Texto / parágrafo", icone: "pen", dica: "Texto livre; use {campo} para puxar dados" },
  lista: { nome: "Lista com marcadores", icone: "list", dica: "Itens em tópicos" },
  titular: { nome: "Bloco do titular", icone: "users", dica: "Nome, parentesco, telefone, CPF, RG, endereço" },
  falecido: { nome: "Bloco do falecido(a)", icone: "doc", dica: "Nome, idade, datas, local do óbito…" },
  cerimonia: { nome: "Bloco do velório e sepultamento", icone: "building", dica: "Local, início, término, cemitério" },
  itens: { nome: "Tabela de itens", icone: "tag", dica: "Itens do orçamento (com ou sem valores)" },
  caixa: { nome: "Caixa de texto grande", icone: "edit", dica: "Área livre (ex.: observações)" },
  checklist: { nome: "Checklist", icone: "check", dica: "Quadradinhos para marcar à mão" },
  local_data: { nome: "Cidade e data", icone: "clock", dica: "“Cidade, dia de mês de ano”" },
  assinaturas: { nome: "Assinaturas", icone: "pen", dica: "Duas linhas de assinatura" },
  espaco: { nome: "Espaço em branco", icone: "plus", dica: "Distância entre blocos" },
};

export function novoId(prefixo = "b"): string {
  return `${prefixo}${Math.random().toString(36).slice(2, 9)}`;
}

/** Cria um bloco novo com valores iniciais. */
export function blocoNovo(tipo: TipoBloco): Bloco {
  const id = novoId();
  switch (tipo) {
    case "cabecalho": return { id, tipo };
    case "titulo": return { id, tipo, texto: "Título do documento" };
    case "secao": return { id, tipo, texto: "Nova seção" };
    case "campos": return { id, tipo, colunas: 2, itens: [{ chave: "falecido_nome", rotulo: "Falecido(a)", largura: 2 }] };
    case "texto": return { id, tipo, texto: "Eu, {titular_nome}, declaro que…", alinhamento: "justificado" };
    case "lista": return { id, tipo, itens: ["Primeiro item", "Segundo item"] };
    case "titular": return { id, tipo };
    case "falecido": return { id, tipo, completo: false };
    case "cerimonia": return { id, tipo };
    case "itens": return { id, tipo, valores: true };
    case "caixa": return { id, tipo, chave: "observacoes", rotulo: "Observações" };
    case "checklist": return { id, tipo, itens: ["Item 1", "Item 2", "Item 3"] };
    case "local_data": return { id, tipo };
    case "assinaturas": return { id, tipo, a: "Responsável / Titular", b: "Funerária — Atendente" };
    case "espaco": return { id, tipo, altura: 8 };
  }
}

const B = blocoNovo;
const com = <T extends Bloco>(b: T, p: Partial<T>): T => ({ ...b, ...p });

/** Layout padrão de cada documento, em blocos (mesmo conteúdo das folhas originais). */
export function modeloPadrao(doc: DocKey): Modelo | null {
  const def = DOCS.find((d) => d.key === doc);
  if (!def || !EDITAVEIS.includes(doc)) return null;
  const base = { chave: doc, titulo: def.titulo, descricao: def.descricao, landscape: def.landscape, camposExtras: [] as CampoExtra[] };
  const titulo = (t: string, sub?: string) => com(B("titulo") as Extract<Bloco, { tipo: "titulo" }>, { texto: t, sub });
  const secao = (t: string) => com(B("secao") as Extract<Bloco, { tipo: "secao" }>, { texto: t });
  const campos = (itens: ItemCampo[], colunas: 2 | 3 = 2) => com(B("campos") as Extract<Bloco, { tipo: "campos" }>, { itens, colunas });
  const texto = (t: string) => com(B("texto") as Extract<Bloco, { tipo: "texto" }>, { texto: t });
  const falecido = (completo: boolean) => com(B("falecido") as Extract<Bloco, { tipo: "falecido" }>, { completo });
  const caixa = (chave: string, rotulo: string) => com(B("caixa") as Extract<Bloco, { tipo: "caixa" }>, { chave, rotulo });
  const ass = (a = "Responsável / Titular", b = "Funerária — Atendente") => com(B("assinaturas") as Extract<Bloco, { tipo: "assinaturas" }>, { a, b });
  const itens = (valores: boolean) => com(B("itens") as Extract<Bloco, { tipo: "itens" }>, { valores });
  const obs = () => caixa("observacoes", "Observações");

  let blocos: Bloco[] = [];
  switch (doc) {
    case "atendimento":
      blocos = [B("cabecalho"), titulo("Ficha de Atendimento"), B("titular"), falecido(true), B("cerimonia"), secao("Serviço contratado"),
        campos([{ chave: "urna_nome", rotulo: "Urna", largura: 1 }, { chave: "forma_pagamento", rotulo: "Forma de pagamento", largura: 1 }]),
        obs(), B("local_data"), ass()];
      break;
    case "svo":
      blocos = [B("cabecalho"), titulo("Encaminhamento ao SVO", "Serviço de Verificação de Óbito"), falecido(false), secao("Dados da verificação"),
        campos([
          { chave: "svo_local", rotulo: "SVO / unidade de destino", largura: 2 },
          { chave: "svo_medico", rotulo: "Médico responsável", largura: 1 },
          { chave: "svo_crm", rotulo: "CRM", largura: 1 },
          { chave: "svo_declaracao", rotulo: "Nº da Declaração de Óbito", largura: 1 },
          { chave: "data", rotulo: "Data do encaminhamento", largura: 1 },
          { chave: "svo_causa", rotulo: "Causa presumida / informada", largura: 2 },
        ]),
        texto("Encaminhamos o(a) falecido(a) {falecido_nome}, falecido(a) em {falecido_data_obito} às {falecido_hora_obito}, no local {falecido_local_obito}, para verificação do óbito e emissão da respectiva documentação, ficando a funerária responsável pelo transporte e pela guarda do corpo até a liberação."),
        B("titular"), B("local_data"), ass("Responsável legal", "Funerária — Responsável pelo transporte")];
      break;
    case "thanato":
      blocos = [B("cabecalho"), titulo("Autorização de Tanatopraxia"), falecido(false), secao("Procedimento"),
        campos([
          { chave: "thanato_procedimento", rotulo: "Procedimento", largura: 1 },
          { chave: "thanato_responsavel", rotulo: "Responsável técnico", largura: 1 },
          { chave: "thanato_data", rotulo: "Data", largura: 1 },
          { chave: "thanato_hora", rotulo: "Hora", largura: 1 },
        ]),
        caixa("thanato_obs", "Observações técnicas"),
        texto("Eu, {titular_nome} ({titular_parentesco}), portador(a) do CPF {titular_cpf}, na qualidade de responsável legal, AUTORIZO a realização do procedimento de tanatopraxia acima descrito em {falecido_nome}, estando ciente de seus objetivos de conservação, higienização e apresentação do corpo."),
        B("local_data"), ass(undefined, "Responsável técnico")];
      break;
    case "capela":
      blocos = [B("cabecalho"), titulo("Reserva de Capela"), falecido(false), secao("Dados da capela"),
        campos([
          { chave: "capela_local", rotulo: "Capela / local", largura: 2 },
          { chave: "capela_inicio_data+capela_inicio_hora", rotulo: "Início do velório", largura: 1 },
          { chave: "capela_fim_data+capela_fim_hora", rotulo: "Término do velório", largura: 1 },
          { chave: "urna_nome", rotulo: "Urna", largura: 1 },
          { chave: "sepultamento_local", rotulo: "Destinação", largura: 1 },
        ]),
        B("titular"), obs(),
        texto("O(A) responsável declara estar ciente das normas de utilização da capela, comprometendo-se a respeitar os horários acordados e a zelar pelas instalações."),
        B("local_data"), ass()];
      break;
    case "residencia":
      blocos = [B("cabecalho"), titulo("Velório em Residência"), falecido(false), secao("Local e horário"),
        campos([
          { chave: "residencia_endereco", rotulo: "Endereço do velório", largura: 2 },
          { chave: "capela_inicio_data+capela_inicio_hora", rotulo: "Início", largura: 1 },
          { chave: "capela_fim_data+capela_fim_hora", rotulo: "Término", largura: 1 },
          { chave: "sepultamento_data+sepultamento_hora", rotulo: "Sepultamento / cremação", largura: 1 },
          { chave: "sepultamento_local", rotulo: "Local", largura: 1 },
        ]),
        B("titular"), secao("Orientações à família"),
        com(B("lista") as Extract<Bloco, { tipo: "lista" }>, {
          itens: [
            "Manter o ambiente ventilado e a temperatura amena durante todo o velório.",
            "Reservar espaço adequado para a urna, ornamentação e circulação de pessoas.",
            "Em caso de dúvidas ou imprevistos, contatar imediatamente a funerária.",
            "A funerária fará a montagem e a retirada de todos os itens contratados.",
          ],
        }),
        obs(), B("local_data"), ass()];
      break;
    case "orcamento":
      blocos = [B("cabecalho"), titulo("Orçamento de Serviços"),
        campos([
          { chave: "titular_nome", rotulo: "Cliente", largura: 2 },
          { chave: "titular_telefone", rotulo: "Telefone", largura: 1 },
          { chave: "falecido_nome", rotulo: "Falecido(a)", largura: 1 },
        ]),
        itens(true),
        campos([{ chave: "forma_pagamento", rotulo: "Forma de pagamento", largura: 1 }, { chave: "orcamento_validade", rotulo: "Validade do orçamento", largura: 1 }]),
        obs(), B("local_data"), ass("De acordo — Cliente")];
      break;
    case "ordem":
      blocos = [B("cabecalho"), titulo("Ordem de Serviço"),
        campos([
          { chave: "titular_nome", rotulo: "Contratante", largura: 2 },
          { chave: "titular_telefone", rotulo: "Telefone", largura: 1 },
          { chave: "falecido_nome", rotulo: "Falecido(a)", largura: 1 },
        ]),
        falecido(false), B("cerimonia"), secao("Serviços e itens a executar"), itens(false), secao("Checklist da equipe"),
        com(B("checklist") as Extract<Bloco, { tipo: "checklist" }>, {
          itens: ["Remoção", "Higienização / preparo", "Urna instalada", "Ornamentação", "Coroas / flores", "Documentação", "Transporte / cortejo", "Sepultamento / cremação"],
        }),
        obs(), ass("Responsável pela execução", "Cliente / Responsável")];
      break;
  }
  return { ...base, blocos };
}

/** Documento novo, já com o essencial. */
export function modeloEmBranco(titulo = "Novo documento"): Modelo {
  return {
    chave: `doc_${Math.random().toString(36).slice(2, 10)}`,
    titulo,
    descricao: "Documento personalizado",
    camposExtras: [],
    blocos: [
      blocoNovo("cabecalho"),
      { ...(blocoNovo("titulo") as Extract<Bloco, { tipo: "titulo" }>), texto: titulo },
      blocoNovo("falecido"),
      { ...(blocoNovo("texto") as Extract<Bloco, { tipo: "texto" }>), texto: "Escreva aqui o texto do documento. Use {falecido_nome}, {titular_nome} e outros campos para puxar os dados do atendimento." },
      blocoNovo("local_data"),
      blocoNovo("assinaturas"),
    ],
  };
}

/** Chaves de campo usadas nos blocos (para o status "preenchido"). */
export function camposDoModelo(m: Modelo): string[] {
  const out: string[] = [];
  for (const b of m.blocos) {
    if (b.tipo === "campos") for (const i of b.itens) out.push(...i.chave.split("+"));
    if (b.tipo === "caixa") out.push(b.chave);
    if (b.tipo === "titular") out.push("titular_nome", "titular_telefone");
    if (b.tipo === "falecido") out.push("falecido_nome", "falecido_data_obito");
    if (b.tipo === "cerimonia") out.push("capela_local", "sepultamento_local");
    if (b.tipo === "itens") out.push("@itens");
  }
  return [...new Set(out)];
}

/** Transforma um modelo personalizado em definição de documento para as listas do painel. */
export function defDeModelo(m: Modelo, original?: DocDef): DocDef {
  const usados = camposDoModelo(m).filter((k) => k !== "observacoes");
  return {
    key: m.chave as DocKey,
    titulo: m.titulo,
    descricao: original ? `${original.descricao} · personalizado` : m.descricao || "Documento personalizado",
    landscape: m.landscape,
    fields: original?.fields ?? usados.filter((k) => !k.startsWith("@")).slice(0, 12),
    grupos: original?.grupos ?? ["titular", "falecido", "cerimonia"],
    essenciais: original?.essenciais ?? (usados.length ? usados.slice(0, 4) : ["falecido_nome"]),
  };
}

/* ---------- Validação (servidor) ---------- */
const s = (v: unknown, max = 500) => String(v ?? "").slice(0, max);
const CHAVE_CAMPO = /^[a-z0-9_+]{1,80}$/;

export function sanitizarModelo(x: unknown): Modelo | null {
  if (!x || typeof x !== "object") return null;
  const m = x as Record<string, unknown>;
  const chave = s(m.chave, 40);
  if (!EDITAVEIS.includes(chave as DocKey) && !/^doc_[a-z0-9]{4,20}$/.test(chave)) return null;
  const extras: CampoExtra[] = (Array.isArray(m.camposExtras) ? m.camposExtras : [])
    .slice(0, 40)
    .map((c: Record<string, unknown>) => ({
      chave: s(c?.chave, 40),
      rotulo: s(c?.rotulo, 80) || "Campo",
      tipo: (["text", "date", "time", "textarea"].includes(String(c?.tipo)) ? c.tipo : "text") as CampoExtra["tipo"],
    }))
    .filter((c) => /^x_[a-z0-9]{3,20}$/.test(c.chave));
  const blocos: Bloco[] = [];
  for (const raw of (Array.isArray(m.blocos) ? m.blocos : []).slice(0, 60)) {
    const b = raw as Record<string, unknown>;
    const id = s(b?.id, 20) || novoId();
    const tipo = s(b?.tipo, 20) as TipoBloco;
    if (!(tipo in BLOCO_INFO)) continue;
    const lista = (v: unknown, n = 30) => (Array.isArray(v) ? v : []).slice(0, n).map((i) => s(i, 300));
    switch (tipo) {
      case "cabecalho": case "titular": case "cerimonia": case "local_data":
        blocos.push({ id, tipo }); break;
      case "titulo": blocos.push({ id, tipo, texto: s(b.texto, 120), sub: s(b.sub, 160) || undefined }); break;
      case "secao": blocos.push({ id, tipo, texto: s(b.texto, 120) }); break;
      case "texto": {
        const al = ["justificado", "centro", "direita"].includes(String(b.alinhamento)) ? (b.alinhamento as "justificado") : "justificado";
        blocos.push({ id, tipo, texto: s(b.texto, 4000), alinhamento: al }); break;
      }
      case "lista": blocos.push({ id, tipo, itens: lista(b.itens) }); break;
      case "checklist": blocos.push({ id, tipo, itens: lista(b.itens, 40) }); break;
      case "falecido": blocos.push({ id, tipo, completo: b.completo === true }); break;
      case "itens": blocos.push({ id, tipo, valores: b.valores !== false }); break;
      case "caixa": {
        const chave = s(b.chave, 40);
        blocos.push({ id, tipo, chave: CHAVE_CAMPO.test(chave) ? chave : "observacoes", rotulo: s(b.rotulo, 80) }); break;
      }
      case "assinaturas": blocos.push({ id, tipo, a: s(b.a, 80), b: s(b.b, 80) }); break;
      case "espaco": blocos.push({ id, tipo, altura: Math.min(80, Math.max(2, Number(b.altura) || 8)) }); break;
      case "campos": {
        const itens: ItemCampo[] = (Array.isArray(b.itens) ? b.itens : []).slice(0, 30).map((i: Record<string, unknown>) => ({
          chave: CHAVE_CAMPO.test(s(i?.chave, 80)) ? s(i?.chave, 80) : "falecido_nome",
          rotulo: s(i?.rotulo, 80),
          largura: ([1, 2, 3].includes(Number(i?.largura)) ? Number(i?.largura) : 1) as 1 | 2 | 3,
        }));
        blocos.push({ id, tipo, colunas: Number(b.colunas) === 3 ? 3 : 2, itens }); break;
      }
    }
  }
  return {
    chave,
    titulo: s(m.titulo, 80) || "Documento",
    descricao: s(m.descricao, 160),
    landscape: m.landscape === true,
    blocos,
    camposExtras: extras,
  };
}

export type { FieldType };
