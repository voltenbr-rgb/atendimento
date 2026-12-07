/**
 * Schema multi-tenant do sistema.
 *
 * funerarias (assinantes) → lojas (unidades) → atendimento / urnas / coroas / pagina_publica
 * Banco: Cloudflare D1 (SQLite). Datas em milissegundos (INTEGER), JSON em TEXT, booleanos em 0/1.
 * Imagens NUNCA são gravadas no banco: apenas a URL/referência do arquivo (tabela `arquivos`, BLOB).
 */
import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { AtendimentoDados } from "@/lib/fields";
import type { Modelo } from "@/lib/modelos";

/** Data/hora com padrão "agora" (gravado em milissegundos). */
const agora = (nome: string) =>
  integer(nome, { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`)
    .$defaultFn(() => new Date());

export type Permissoes = { estoque: boolean; pagina: boolean; perfil: boolean };
export type Plano = { nome: string; descricao: string; preco: string; itens: string[] };

/** Assinante (empresa funerária) */
export const funerarias = sqliteTable("funerarias", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  responsavel: text("responsavel").notNull().default(""),
  telefone: text("telefone").notNull().default(""),
  email: text("email").notNull().default(""),
  /** teste | ativo | bloqueado */
  status: text("status").notNull().default("teste"),
  trialEndsAt: integer("trial_ends_at", { mode: "timestamp_ms" }),
  validoAte: integer("valido_ate", { mode: "timestamp_ms" }),
  maxLojas: integer("max_lojas").notNull().default(1),
  createdAt: agora("created_at"),
});

/** Unidade / loja */
export const lojas = sqliteTable("lojas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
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
  createdAt: agora("created_at"),
});

/** Usuários da equipe (login por nome ou telefone + senha) */
export const usuarios = sqliteTable("usuarios", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  funerariaId: integer("funeraria_id")
    .notNull()
    .references(() => funerarias.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  telefone: text("telefone").notNull(),
  senhaHash: text("senha_hash").notNull(),
  /** supervisor | atendente */
  role: text("role").notNull().default("atendente"),
  lojaIds: text("loja_ids", { mode: "json" }).$type<number[]>().notNull().default([]),
  permissoes: text("permissoes", { mode: "json" })
    .$type<Permissoes>()
    .notNull()
    .default({ estoque: true, pagina: false, perfil: false }),
  ativo: integer("ativo", { mode: "boolean" }).notNull().default(true),
  createdAt: agora("created_at"),
});

/** Configurações do Super ADM (ex.: hash da senha master) */
export const masterConfig = sqliteTable("master_config", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});

/** Repositório de atendimentos (fila circular: máx. 15 por loja e 60 dias) */
export const atendimento = sqliteTable(
  "atendimento",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    lojaId: integer("loja_id")
      .notNull()
      .references(() => lojas.id, { onDelete: "cascade" }),
    numero: integer("numero").notNull(),
    titularNome: text("titular_nome").notNull().default(""),
    falecidoNome: text("falecido_nome").notNull().default(""),
    dados: text("dados", { mode: "json" }).$type<AtendimentoDados>().notNull(),
    createdAt: agora("created_at"),
    updatedAt: agora("updated_at"),
  },
  (t) => [index("atendimento_loja_idx").on(t.lojaId, t.createdAt)],
);

export const urnas = sqliteTable("urnas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lojaId: integer("loja_id")
    .notNull()
    .references(() => lojas.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  valor: real("valor").notNull().default(0),
  descricao: text("descricao").notNull().default(""),
  fotoUrl: text("foto_url").notNull().default(""),
  quantidade: integer("quantidade").notNull().default(0),
  descontoPct: real("desconto_pct").notNull().default(0),
  createdAt: agora("created_at"),
});

export const coroas = sqliteTable("coroas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lojaId: integer("loja_id")
    .notNull()
    .references(() => lojas.id, { onDelete: "cascade" }),
  tamanho: text("tamanho").notNull(),
  valor: real("valor").notNull().default(0),
  quantidade: integer("quantidade").notNull().default(0),
  descontoPct: real("desconto_pct").notNull().default(0),
  ativo: integer("ativo", { mode: "boolean" }).notNull().default(true),
  /** Foto do modelo (opcional) — referência /api/files/... */
  fotoUrl: text("foto_url").notNull().default(""),
  /** artificial | natural */
  tipo: text("tipo").notNull().default("artificial"),
});

/** Configuração da página pública (Instagram / bio) */
export const paginaPublica = sqliteTable("pagina_publica", {
  lojaId: integer("loja_id")
    .primaryKey()
    .references(() => lojas.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull().default(""),
  subtitulo: text("subtitulo").notNull().default(""),
  whatsappCoroas: text("whatsapp_coroas").notNull().default(""),
  whatsappPlanos: text("whatsapp_planos").notNull().default(""),
  planos: text("planos", { mode: "json" }).$type<Plano[]>().notNull().default([]),
  mensagens: text("mensagens", { mode: "json" }).$type<string[]>().notNull().default([]),
  pagamentos: text("pagamentos", { mode: "json" }).$type<string[]>().notNull().default([]),
  ativa: integer("ativa", { mode: "boolean" }).notNull().default(true),
  /** Imagem de capa do topo (opcional) */
  capaUrl: text("capa_url").notNull().default(""),
  /** "logo" = só a logo pequena | "capa" = capa com degradê no topo */
  topoEstilo: text("topo_estilo").notNull().default("logo"),
});

/** Modelos de documento personalizados por unidade (JSON em "dados"; ver src/lib/modelos.ts) */
export const modelosDocumento = sqliteTable(
  "modelos_documento",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    lojaId: integer("loja_id")
      .notNull()
      .references(() => lojas.id, { onDelete: "cascade" }),
    chave: text("chave").notNull(),
    titulo: text("titulo").notNull(),
    dados: text("dados", { mode: "json" }).$type<Modelo>().notNull(),
    ordem: integer("ordem").notNull().default(0),
    updatedAt: agora("updated_at"),
  },
  (t) => [index("modelos_loja_idx").on(t.lojaId)],
);
