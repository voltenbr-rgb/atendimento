/**
 * Schema multi-tenant do sistema.
 *
 * funerarias (assinantes) → lojas (unidades) → atendimento / urnas / coroas / pagina_publica
 * Imagens NUNCA são gravadas no banco: apenas a URL/referência do arquivo já comprimido.
 */
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { AtendimentoDados } from "@/lib/fields";

export type Permissoes = { estoque: boolean; pagina: boolean; perfil: boolean };
export type Plano = { nome: string; descricao: string; preco: string; itens: string[] };

/** Assinante (empresa funerária) */
export const funerarias = pgTable("funerarias", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  responsavel: text("responsavel").notNull().default(""),
  telefone: text("telefone").notNull().default(""),
  email: text("email").notNull().default(""),
  /** teste | ativo | bloqueado */
  status: text("status").notNull().default("teste"),
  trialEndsAt: timestamp("trial_ends_at"),
  validoAte: timestamp("valido_ate"),
  maxLojas: integer("max_lojas").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Unidade / loja */
export const lojas = pgTable("lojas", {
  id: serial("id").primaryKey(),
  funerariaId: integer("funeraria_id")
    .notNull()
    .references(() => funerarias.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  nomeFantasia: text("nome_fantasia").notNull().default(""),
  razaoSocial: text("razao_social").notNull().default(""),
  cnpj: text("cnpj").notNull().default(""),
  telefone: text("telefone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  endereco: text("endereco").notNull().default(""),
  cidade: text("cidade").notNull().default(""),
  logoUrl: text("logo_url").notNull().default(""),
  /** token público usado nos links /p/[slug] e /c/[slug] */
  slug: text("slug").notNull().unique(),
  /** contador sequencial de atendimentos da loja */
  atendimentoSeq: integer("atendimento_seq").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Usuários da equipe (login por nome ou telefone + senha) */
export const usuarios = pgTable("usuarios", {
  id: serial("id").primaryKey(),
  funerariaId: integer("funeraria_id")
    .notNull()
    .references(() => funerarias.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  telefone: text("telefone").notNull(),
  senhaHash: text("senha_hash").notNull(),
  /** supervisor | atendente */
  role: text("role").notNull().default("atendente"),
  lojaIds: jsonb("loja_ids").$type<number[]>().notNull().default([]),
  permissoes: jsonb("permissoes")
    .$type<Permissoes>()
    .notNull()
    .default({ estoque: true, pagina: false, perfil: false }),
  ativo: boolean("ativo").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Configurações do Super ADM (ex.: hash da senha master) */
export const masterConfig = pgTable("master_config", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});

/** Repositório de atendimentos (fila circular: máx. 15 por loja e 60 dias) */
export const atendimento = pgTable(
  "atendimento",
  {
    id: serial("id").primaryKey(),
    lojaId: integer("loja_id")
      .notNull()
      .references(() => lojas.id, { onDelete: "cascade" }),
    numero: integer("numero").notNull(),
    titularNome: text("titular_nome").notNull().default(""),
    falecidoNome: text("falecido_nome").notNull().default(""),
    dados: jsonb("dados").$type<AtendimentoDados>().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("atendimento_loja_idx").on(t.lojaId, t.createdAt)],
);

export const urnas = pgTable("urnas", {
  id: serial("id").primaryKey(),
  lojaId: integer("loja_id")
    .notNull()
    .references(() => lojas.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  valor: doublePrecision("valor").notNull().default(0),
  descricao: text("descricao").notNull().default(""),
  fotoUrl: text("foto_url").notNull().default(""),
  quantidade: integer("quantidade").notNull().default(0),
  descontoPct: doublePrecision("desconto_pct").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const coroas = pgTable("coroas", {
  id: serial("id").primaryKey(),
  lojaId: integer("loja_id")
    .notNull()
    .references(() => lojas.id, { onDelete: "cascade" }),
  tamanho: text("tamanho").notNull(),
  valor: doublePrecision("valor").notNull().default(0),
  quantidade: integer("quantidade").notNull().default(0),
  descontoPct: doublePrecision("desconto_pct").notNull().default(0),
  ativo: boolean("ativo").notNull().default(true),
});

/** Configuração da página pública (Instagram / bio) */
export const paginaPublica = pgTable("pagina_publica", {
  lojaId: integer("loja_id")
    .primaryKey()
    .references(() => lojas.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull().default(""),
  subtitulo: text("subtitulo").notNull().default(""),
  whatsappCoroas: text("whatsapp_coroas").notNull().default(""),
  whatsappPlanos: text("whatsapp_planos").notNull().default(""),
  planos: jsonb("planos").$type<Plano[]>().notNull().default([]),
  mensagens: jsonb("mensagens").$type<string[]>().notNull().default([]),
  pagamentos: jsonb("pagamentos").$type<string[]>().notNull().default([]),
  ativa: boolean("ativa").notNull().default(true),
});
