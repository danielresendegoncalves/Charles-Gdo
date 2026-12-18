# Charles - Gestão de Oportunidades

App web (instalável no celular) para a equipe registrar o retorno dos clientes vindos do GDO da Porto.

- **Gestor master:** vê tudo, transfere clientes, libera a equipe, gera o relatório em PDF e guarda arquivos na nuvem.
- **Colaborador:** vê só os clientes transferidos para ele e registra os retornos.
- Dados, logins e arquivos no Supabase, com regras de acesso (RLS) em `supabase/`.

## Arquivos
- `index.html`, `style.css`, `app.js`: o app
- `config.js`: endereço e chave pública do Supabase
- `manifest.webmanifest`, `sw.js`, ícones: instalação no celular
- `supabase/*.sql`: banco, regras e permissões (rodar em ordem no SQL Editor)
