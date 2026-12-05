/** Valores padrão usados ao criar uma nova loja / página pública. */
import type { Plano } from "@/db/schema";

export const MENSAGENS_PADRAO: string[] = [
  "Com profundo pesar, nossos sentimentos à família enlutada.",
  "Que Deus conforte seus corações neste momento de dor.",
  "Descanse em paz. Sua memória viverá para sempre em nossos corações.",
  "Saudades eternas. Que a luz divina te acompanhe.",
  "Nossas sinceras condolências e orações a todos os familiares.",
  "Que a paz de Deus envolva toda a família neste momento difícil.",
  "Gratidão por todos os momentos vividos. Até um dia.",
  "Partiu cedo demais, mas deixou amor e boas lembranças.",
  "Em nome de todos os amigos, uma última homenagem com carinho.",
  "Que a saudade se transforme em doces recordações. Descanse em paz.",
];

export const PAGAMENTOS_PADRAO = ["PIX", "Cartão de crédito", "Cartão de débito", "Dinheiro", "Boleto"];

export const PLANOS_PADRAO: Plano[] = [
  {
    nome: "Plano Essencial",
    descricao: "Assistência básica para você e sua família.",
    preco: "Consulte",
    itens: ["Urna padrão", "Translado local", "Documentação"],
  },
  {
    nome: "Plano Família",
    descricao: "Cobertura ampliada com mais tranquilidade.",
    preco: "Consulte",
    itens: ["Urna especial", "Velório completo", "Coroa de flores", "Translado"],
  },
  {
    nome: "Plano Premium",
    descricao: "Atendimento completo e personalizado.",
    preco: "Consulte",
    itens: ["Urna premium", "Tanatopraxia", "Capela exclusiva", "Nota de falecimento"],
  },
];

export const COROAS_PADRAO = [
  { tamanho: "Pequena", valor: 120, quantidade: 5 },
  { tamanho: "Média", valor: 220, quantidade: 5 },
  { tamanho: "Grande", valor: 380, quantidade: 3 },
];
