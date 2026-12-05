-- Imagens (logos e fotos de urnas) guardadas no próprio D1, já comprimidas (máx. ~700 KB).
CREATE TABLE IF NOT EXISTS arquivos (
  nome TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  dados BLOB NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
