# Arca Gestão

Painel multi-tenant para funerárias: cadastro de empresas, gestão de documentos, estoque de urnas e coroas, atendimentos e página pública.

## Stack

- Next.js 16 rodando em **Cloudflare Workers** (adaptador `@opennextjs/cloudflare`)
- Banco **Cloudflare D1** `atendimento` (SQLite), via Drizzle ORM — binding `DB`
- Imagens comprimidas guardadas no próprio D1 (tabela `arquivos`) — não usa R2

## Primeira configuração

1. Defina o segredo das sessões (use um texto longo e aleatório):
   ```bash
   npx wrangler secret put SESSION_SECRET
   ```
2. As tabelas do D1 já foram criadas (`migrations/`). Para novas migrações:
   ```bash
   npm run db:migrate
   ```

## Comandos

```bash
npm install
cp .dev.vars.example .dev.vars   # só na primeira vez
npm run db:migrate:local         # cria as tabelas no D1 local
npm run dev                      # desenvolvimento
npm run preview                  # testa como na Cloudflare
npm run deploy                   # publica
```

## Painel Master

Acesso pelo rodapé da página inicial. **Troque a senha padrão no primeiro acesso.**
