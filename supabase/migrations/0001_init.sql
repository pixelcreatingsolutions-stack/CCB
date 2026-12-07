-- Escala de Porteiros: estrutura inicial

create extension if not exists "pgcrypto";

create table if not exists porteiros (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  sexo char(1) not null check (sexo in ('M', 'F')),
  telefone text,
  apenas_domingo boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists eventos (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  tipo text not null check (tipo in ('quinta_noite', 'domingo_manha', 'domingo_noite', 'ensaio')),
  unique (data, tipo)
);

create table if not exists escalas (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null unique references eventos (id) on delete cascade,
  homem_id uuid references porteiros (id) on delete set null,
  mulher_id uuid references porteiros (id) on delete set null,
  lembrete_enviado boolean not null default false
);

-- Um registro por mês publicado (mes no formato YYYY-MM)
create table if not exists publicacoes (
  mes text primary key,
  publicado_em timestamptz not null default now()
);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  porteiro_id uuid not null references porteiros (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);

create table if not exists config (
  chave text primary key,
  valor jsonb not null
);

create index if not exists eventos_data_idx on eventos (data);

-- Todo acesso aos dados passa pelo servidor (service role); clientes anônimos não leem nada.
alter table porteiros enable row level security;
alter table eventos enable row level security;
alter table escalas enable row level security;
alter table publicacoes enable row level security;
alter table push_subscriptions enable row level security;
alter table config enable row level security;

insert into porteiros (nome, sexo, apenas_domingo) values
  ('Marcio', 'M', true),
  ('Silvio', 'M', false),
  ('Elizeu', 'M', false),
  ('Carlos', 'M', false),
  ('Gercilio', 'M', true),
  ('Silvia', 'F', false),
  ('Joanita', 'F', false),
  ('Izabel', 'F', false),
  ('Eduarda', 'F', false)
on conflict (nome) do nothing;

insert into config (chave, valor) values
  ('pares_preferenciais', '[["Gercilio", "Silvia"]]'::jsonb),
  ('mulher_ensaio', '"Eduarda"'::jsonb)
on conflict (chave) do nothing;
