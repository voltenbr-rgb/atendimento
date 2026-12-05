-- Foto do modelo de coroa e capa opcional no topo da página pública.
ALTER TABLE coroas ADD COLUMN foto_url TEXT NOT NULL DEFAULT '';
ALTER TABLE pagina_publica ADD COLUMN capa_url TEXT NOT NULL DEFAULT '';
ALTER TABLE pagina_publica ADD COLUMN topo_estilo TEXT NOT NULL DEFAULT 'logo';
