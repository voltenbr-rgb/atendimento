# Arca Gestão

Painel multi-tenant para funerárias: cadastro de empresas, gestão de documentos, estoque de urnas e coroas, atendimentos e página pública.

## Stack

- Next.js 16 rodando em **Cloudflare Workers** (adaptador `@opennextjs/cloudflare`)
- Banco **Cloudflare D1** `atendimento` (SQLite), via Drizzle ORM — binding `DB`
- Imagens no **Cloudflare R2** `atendimento-arquivos` — binding `ARQUIVOS`

## Primeira configuração

1. Ative o R2 no painel da Cloudflare e crie o bucket:
   ```bash
   npx wrangler r2 bucket create atendimento-arquivos
   ```
2. Defina o segredo das sessões (use um texto longo e aleatório):
   ```bash
   npx wrangler secret put SESSION_SECRET
   ```
3. As tabelas do D1 já foram criadas (`migrations/0001_inicial.sql`). Para novas migrações:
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
