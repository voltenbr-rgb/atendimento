-- Modelos de documento personalizados por unidade (somente acrescenta; não altera dados existentes).
CREATE TABLE IF NOT EXISTS modelos_documento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loja_id INTEGER NOT NULL REFERENCES lojas(id) ON DELETE CASCADE,
  chave TEXT NOT NULL,
  titulo TEXT NOT NULL,
  dados TEXT NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  UNIQUE (loja_id, chave)
);
