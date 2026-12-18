-- Charles - Gestão de Oportunidades
-- Estrutura do banco, regras de acesso (RLS), tempo real e arquivos.
-- Rode uma vez no Supabase: SQL Editor > New query > colar tudo > Run.

-- ============ PERFIS ============
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text,
  papel text not null default 'colaborador' check (papel in ('gestor','colaborador')),
  ativo boolean not null default false,
  criado_em timestamptz not null default now()
);

-- Funções de apoio (security definer evita recursão nas regras)
create or replace function public.eh_gestor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and papel = 'gestor' and ativo);
$$;

create or replace function public.eh_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and ativo);
$$;

-- Ao criar um login: o primeiro usuário vira gestor master ativo;
-- os demais entram como colaborador aguardando liberação do gestor.
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  select not exists (select 1 from perfis) into primeiro;
  insert into perfis (id, nome, email, papel, ativo)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)), new.email,
          case when primeiro then 'gestor' else 'colaborador' end, primeiro);
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
for each row execute function public.novo_usuario();

-- ============ CLIENTES ============
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  telefone text default '',
  cpf text default '',
  email text default '',
  segmento text default '',
  origem text default '',
  tag text default '',
  obs text default '',
  atendente_id uuid references public.perfis(id) on delete set null,
  datacrazy_id text,
  porto_status text,
  criado_em timestamptz not null default now(),
  criado_por uuid references public.perfis(id) on delete set null
);
create index if not exists clientes_atendente on public.clientes(atendente_id);

-- ============ ANOTAÇÕES (retornos) ============
create table if not exists public.notas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  autor_id uuid references public.perfis(id) on delete set null,
  autor_nome text default '',
  resultado text not null check (resultado in ('ok','bad','wait','back')),
  motivo text default '',
  texto text default '',
  criado_em timestamptz not null default now(),
  sinc_porto timestamptz
);
create index if not exists notas_cliente on public.notas(cliente_id);

-- ============ REGRAS DE ACESSO ============
alter table public.perfis enable row level security;
alter table public.clientes enable row level security;
alter table public.notas enable row level security;

drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select
  using (id = auth.uid() or public.eh_gestor());
drop policy if exists perfis_gestor_altera on public.perfis;
create policy perfis_gestor_altera on public.perfis for update
  using (public.eh_gestor()) with check (public.eh_gestor());

-- Clientes: gestor vê e altera tudo; colaborador ativo só os transferidos para ele.
drop policy if exists clientes_ver on public.clientes;
create policy clientes_ver on public.clientes for select
  using (public.eh_gestor() or (public.eh_ativo() and atendente_id = auth.uid()));
drop policy if exists clientes_criar on public.clientes;
create policy clientes_criar on public.clientes for insert
  with check (public.eh_gestor() or (public.eh_ativo() and atendente_id = auth.uid()));
drop policy if exists clientes_alterar on public.clientes;
create policy clientes_alterar on public.clientes for update
  using (public.eh_gestor() or (public.eh_ativo() and atendente_id = auth.uid()))
  with check (public.eh_gestor() or atendente_id = auth.uid());
drop policy if exists clientes_apagar on public.clientes;
create policy clientes_apagar on public.clientes for delete
  using (public.eh_gestor());

-- Anotações: colaborador vê e registra só nos clientes dele; gestor tudo.
drop policy if exists notas_ver on public.notas;
create policy notas_ver on public.notas for select
  using (public.eh_gestor() or exists (
    select 1 from public.clientes c where c.id = cliente_id and c.atendente_id = auth.uid() and public.eh_ativo()));
drop policy if exists notas_criar on public.notas;
create policy notas_criar on public.notas for insert
  with check (autor_id = auth.uid() and (public.eh_gestor() or exists (
    select 1 from public.clientes c where c.id = cliente_id and c.atendente_id = auth.uid() and public.eh_ativo())));
drop policy if exists notas_gestor_altera on public.notas;
create policy notas_gestor_altera on public.notas for update
  using (public.eh_gestor()) with check (public.eh_gestor());
drop policy if exists notas_gestor_apaga on public.notas;
create policy notas_gestor_apaga on public.notas for delete
  using (public.eh_gestor());

-- ============ TEMPO REAL ============
do $$ begin
  begin alter publication supabase_realtime add table public.clientes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.notas; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.perfis; exception when duplicate_object then null; end;
end $$;

-- ============ ARQUIVOS DOS GESTORES (nuvem) ============
insert into storage.buckets (id, name, public) values ('arquivos','arquivos', false)
on conflict (id) do nothing;

drop policy if exists arquivos_gestor_ver on storage.objects;
create policy arquivos_gestor_ver on storage.objects for select
  using (bucket_id = 'arquivos' and public.eh_gestor());
drop policy if exists arquivos_gestor_enviar on storage.objects;
create policy arquivos_gestor_enviar on storage.objects for insert
  with check (bucket_id = 'arquivos' and public.eh_gestor());
drop policy if exists arquivos_gestor_apagar on storage.objects;
create policy arquivos_gestor_apagar on storage.objects for delete
  using (bucket_id = 'arquivos' and public.eh_gestor());
