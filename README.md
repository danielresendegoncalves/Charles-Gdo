# Charles - Sistema da Corretora

App web (instalável no celular) com todos os módulos da corretora. Depois do login abre a tela inicial com os módulos:

- **Gestão de Oportunidades** (pronto): retorno dos clientes vindos do GDO da Porto.
- **Equipe e acessos** e **Arquivos** (prontos, só gestores).
- **Treinamentos, RH, Financeiro, Comunicados**: em breve (protótipo mostra o que vai ter).

O subnome embaixo de "Charles" fica em `config.js` (`corretora`).

## Gestão de Oportunidades

- **Gestor master:** vê tudo, transfere clientes, libera a equipe, gera o relatório em PDF e guarda arquivos na nuvem.
- **Colaborador:** vê só os clientes transferidos para ele e registra os retornos.
- Dados, logins e arquivos no Supabase, com regras de acesso (RLS) em `supabase/`.

## Arquivos
- `index.html`, `style.css`, `app.js`: o app
- `config.js`: endereço e chave pública do Supabase
- `manifest.webmanifest`, `sw.js`, ícones: instalação no celular
- `supabase/*.sql`: banco, regras e permissões (rodar em ordem no SQL Editor)
