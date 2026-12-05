-- Arca Gestão — esquema inicial (Cloudflare D1 / SQLite)
-- Datas em milissegundos desde 1970 (INTEGER); JSON em TEXT; booleanos 0/1.

CREATE TABLE IF NOT EXISTS funerarias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  responsavel TEXT NOT NULL DEFAULT '',
  telefone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'teste',
  trial_ends_at INTEGER,
  valido_ate INTEGER,
  max_lojas INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS lojas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  funeraria_id INTEGER NOT NULL REFERENCES funerarias(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  nome_fantasia TEXT NOT NULL DEFAULT '',
  razao_social TEXT NOT NULL DEFAULT '',
  cnpj TEXT NOT NULL DEFAULT '',
  telefone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  endereco TEXT NOT NULL DEFAULT '',
  cidade TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  atendimento_seq INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS lojas_funeraria_idx ON lojas (funeraria_id);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  funeraria_id INTEGER NOT NULL REFERENCES funerarias(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  senha_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'atendente',
  loja_ids TEXT NOT NULL DEFAULT '[]',
  permissoes TEXT NOT NULL DEFAULT '{"estoque":true,"pagina":false,"perfil":false}',
  ativo INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS usuarios_funeraria_idx ON usuarios (funeraria_id);
CREATE INDEX IF NOT EXISTS usuarios_telefone_idx ON usuarios (telefone);

CREATE TABLE IF NOT EXISTS master_config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS atendimento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL,
  titular_nome TEXT NOT NULL DEFAULT '',
  falecido_nome TEXT NOT NULL DEFAULT '',
  dados TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS atendimento_loja_idx ON atendimento (loja_id, created_at);

CREATE TABLE IF NOT EXISTS urnas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  valor REAL NOT NULL DEFAULT 0,
  descricao TEXT NOT NULL DEFAULT '',
  foto_url TEXT NOT NULL DEFAULT '',
  quantidade INTEGER NOT NULL DEFAULT 0,
  desconto_pct REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS urnas_loja_idx ON urnas (loja_id);

CREATE TABLE IF NOT EXISTS coroas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  tamanho TEXT NOT NULL,
  valor REAL NOT NULL DEFAULT 0,
  quantidade INTEGER NOT NULL DEFAULT 0,
  desconto_pct REAL NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS coroas_loja_idx ON coroas (loja_id);

CREATE TABLE IF NOT EXISTS pagina_publica (
  loja_id INTEGER PRIMARY KEY REFERENCES lojas(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL DEFAULT '',
  subtitulo TEXT NOT NULL DEFAULT '',
  whatsapp_coroas TEXT NOT NULL DEFAULT '',
  whatsapp_planos TEXT NOT NULL DEFAULT '',
  planos TEXT NOT NULL DEFAULT '[]',
  mensagens TEXT NOT NULL DEFAULT '[]',
  pagamentos TEXT NOT NULL DEFAULT '[]',
  ativa INTEGER NOT NULL DEFAULT 1
);
