-- =============================================================================
-- DeltaVault · Sincronización de Base de Datos
-- =============================================================================
-- Script idempotente para actualizar una base de datos DeltaVault que ya está
-- en uso (creada vía Vercel o anterior). Agrega tablas que falten, habilita
-- RLS, configura Realtime y refresca el cache de Supabase de forma segura.
--
-- ✅ CUIDADO: Este script usa IF NOT EXISTS y ADD COLUMN IF NOT EXISTS,
-- por lo que se puede ejecutar varias veces sin borrar datos ni causar errores.
--
-- 📌 Para aplicarlo: Copiar el contenido y pegarlo en el SQL Editor de Supabase.
-- =============================================================================

-- 1. Habilitar extensión pgcrypto si no existe
create extension if not exists "pgcrypto";

-- 2. Asegurar que todas las tablas existan (CREATE TABLE IF NOT EXISTS)
-- =============================================================================
-- Perfiles
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  currency    text not null default 'USD',
  locale      text not null default 'es-SV',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Categoría de ingresos/gasto
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 60),
  type        text not null check (type in ('income', 'expense')),
  icon        text not null default 'Tag',
  color       text not null default '#00C087',
  created_at  timestamptz not null default now()
);

-- Cuentas de liquidez (físico vs digital)
create table if not exists public.accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null check (char_length(trim(name)) between 1 and 60),
  kind             text not null check (kind in ('cash', 'bank')),
  icon             text not null default 'Wallet',
  color            text not null default '#00C087',
  initial_balance  numeric(14, 2) not null default 0,
  is_archived      boolean not null default false,
  created_at       timestamptz not null default now()
);

-- Tarjetas de crédito
create table if not exists public.credit_cards (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null check (char_length(trim(name)) between 1 and 60),
  credit_limit     numeric(14, 2) not null default 0 check (credit_limit >= 0),
  initial_balance  numeric(14, 2) not null default 0 check (initial_balance >= 0),
  cutoff_day       integer not null default 1 check (cutoff_day between 1 and 31),
  payment_day      integer not null default 15 check (payment_day between 1 and 31),
  color            text not null default '#8B5CF6',
  is_archived      boolean not null default false,
  created_at       timestamptz not null default now()
);

-- Movimientos (ingresos, gastos, compras, transferencias)
create table if not exists public.transactions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type            text not null check (type in ('income', 'expense', 'purchase', 'transfer')),
  amount          numeric(14, 2) not null check (amount > 0),
  date            date not null default current_date,
  account_id      uuid references public.accounts (id) on delete set null,
  to_account_id   uuid references public.accounts (id) on delete set null,
  credit_card_id  uuid references public.credit_cards (id) on delete set null,
  category_id     uuid references public.categories (id) on delete set null,
  note            text,
   is_recurring    boolean not null default false,
  origin          text not null default 'manual' check (origin in ('manual', 'trading', 'card_payment')),
  created_at      timestamptz not null default now(),
  constraint transactions_no_self_transfer check (to_account_id is null or to_account_id <> account_id),
  constraint transactions_payment_target check (not (to_account_id is not null and credit_card_id is not null))
);

-- Préstamos "Me deben" / "Yo debo"
create table if not exists public.loans (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null check (char_length(trim(name)) between 1 and 80),
  direction    text not null check (direction in ('lent', 'borrowed')),
  principal    numeric(14, 2) not null check (principal > 0),
  due_date     date,
  note         text,
  created_at   timestamptz not null default now()
);

create table if not exists public.loan_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  loan_id    uuid not null references public.loans (id) on delete cascade,
  amount     numeric(14, 2) not null check (amount > 0),
  date       date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

-- Banca aislada: configuración de trading
create table if not exists public.trading_settings (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  initial_bankroll numeric(14, 2) not null default 0 check (initial_bankroll >= 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Operaciones de trading/parlays
create table if not exists public.trading_operations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date         date not null default current_date,
  kind         text not null default 'trading' check (kind in ('trading', 'parlay')),
  description  text,
  stake        numeric(14, 2) not null default 0 check (stake >= 0),
  pnl          numeric(14, 2) not null default 0,
  created_at   timestamptz not null default now()
);

-- Transferencias entre banca y trading principal
create table if not exists public.trading_transfers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  direction   text not null check (direction in ('to_main', 'from_main')),
  amount          numeric(14, 2) not null check (amount > 0),
  account_id      uuid references public.accounts (id) on delete set null,
  transaction_id  uuid references public.transactions (id) on delete set null,
  date            date not null default current_date,
  note            text,
  created_at      timestamptz not null default now()
);

-- Activos de inversión (ETF, acciones, crypto)
create table if not exists public.investment_assets (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ticker         text not null check (char_length(trim(ticker)) between 1 and 12),
  name           text not null check (char_length(trim(name)) between 1 and 80),
  asset_type     text not null default 'etf' check (asset_type in ('etf', 'stock', 'crypto')),
  current_price  numeric(18, 6) not null default 0 check (current_price >= 0),
  color          text not null default '#00C087',
  created_at     timestamptz not null default now()
);

-- Transacciones de inversión (compras, ventas, dividendos DRIP)
create table if not exists public.investment_transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_id    uuid not null references public.investment_assets (id) on delete cascade,
  type        text not null check (type in ('buy', 'sell', 'dividend')),
  shares      numeric(18, 6) not null check (shares > 0),
  price       numeric(18, 6) not null check (price >= 0),
  date        date not null default current_date,
  note        text,
  created_at  timestamptz not null default now()
);

-- Presupuestos mensuales por categoría
create table if not exists public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  month        date not null default date_trunc('month', current_date)::date,
  amount_limit numeric(14, 2) not null check (amount_limit > 0),
  created_at   timestamptz not null default now()
);

-- Metas de ahorro
create table if not exists public.savings_goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name            text not null check (char_length(trim(name)) between 1 and 80),
  target_amount   numeric(14, 2) not null check (target_amount > 0),
  current_amount  numeric(14, 2) not null default 0 check (current_amount >= 0),
  target_date     date,
  color           text not null default '#00C087',
  icon            text not null default 'Target',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 3. Añadir columnas que puedan faltar en instalaciones previas
-- (usamos IF NOT EXISTS para no romper nada si ya existen)

-- Asegurar columna `origin` en transactions (compatibilidad previa a la v1.1.0)
alter table public.transactions
  add column if not exists origin text not null default 'manual';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.transactions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%origin%'
  ) then
    alter table public.transactions
      add constraint transactions_origin_check
      check (origin in ('manual', 'trading', 'card_payment'));
  end if;
end
$$;

-- Asegurar columna `transaction_id` en trading_transfers (compatibilidad previa)
alter table public.trading_transfers
  add column if not exists transaction_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.trading_transfers'::regclass
      and contype = 'f'
      and pg_get_constraintdef(oid) like '%transaction_id%'
  ) then
    alter table public.trading_transfers
      add constraint trading_transfers_transaction_id_fkey
      foreign key (transaction_id) references public.transactions (id)
      on delete set null;
  end if;
end
$$;

-- Asegurar columna `updated_at` en trading_settings (usado por el trigger)
alter table public.trading_settings
  add column if not exists updated_at timestamptz not null default now();

-- Asegurar columnas en investment_assets (algunas instalaciones pueden careceras de ticker/asset_type)
alter table public.investment_assets
  add column if not exists ticker text not null check (char_length(trim(ticker)) between 1 and 12) default 'etf';

alter table public.investment_assets
  add column if not exists asset_type text not null default 'etf' check (asset_type in ('etf', 'stock', 'crypto'));

alter table public.investment_assets
  add column if not exists current_price numeric(18, 6) not null default 0 check (current_price >= 0);

-- Asegurar columna `updated_at` en investment_assets
alter table public.investment_assets
  add column if not exists updated_at timestamptz not null default now();

-- Asegurar columna `updated_at` en investment_transactions
alter table public.investment_transactions
  add column if not exists updated_at timestamptz not null default now();

-- Asegurar columna `updated_at` en budgets
alter table public.budgets
  add column if not exists updated_at timestamptz not null default now();

-- Asegurar columna `updated_at` en savings_goals
alter table public.savings_goals
  add column if not exists updated_at timestamptz not null default now();

-- 4. Habilitar Row Level Security (RLS) en todas las tablas
-- Usamos DROP POLICY IF EXISTS + CREATE POLICY para ser totalmente idempotente

alter table public.profiles                enable row level security;
alter table public.categories              enable row level security;
alter table public.accounts                enable row level security;
alter table public.credit_cards            enable row level security;
alter table public.transactions            enable row level security;
alter table public.loans                   enable row level security;
alter table public.loan_payments           enable row level security;
alter table public.trading_settings        enable row level security;
alter table public.trading_operations      enable row level security;
alter table public.trading_transfers       enable row level security;
alter table public.investment_assets       enable row level security;
alter table public.investment_transactions enable row level security;
alter table public.budgets                 enable row level security;
alter table public.savings_goals           enable row level security;

-- Perfil: políticas propias
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;

create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy profiles_update_own on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy profiles_delete_own on public.profiles
  for delete to authenticated using (auth.uid() = id);

-- Políticas propias para todas las tablas de datos (usando user_id)
do $$
declare
  t text;
  tables text[] := array[
    'categories',
    'accounts',
    'credit_cards',
    'transactions',
    'loans',
    'loan_payments',
    'trading_settings',
    'trading_operations',
    'trading_transfers',
    'investment_assets',
    'investment_transactions',
    'budgets',
    'savings_goals'
  ];
begin
  foreach t in array tables
  loop
    -- Select
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);

    execute format(
      'create policy %I on public.%I for select to authenticated using (auth.uid() = user_id)',
      t || '_select_own', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      t || '_insert_own', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t || '_update_own', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (auth.uid() = user_id)',
      t || '_delete_own', t
    );
  end loop;
end
$$;

-- 5. Configurar REPLICA IDENTITY FULL para Supabase Realtime
-- Esto permite que los eventos INSERT, UPDATE y DELETE incluyan los datos
-- antiguos necesarios para que RLS funcione correctamente en tiempo real.

do $$
declare
  tbl    text;
  tables text[] := array[
    'categories',
    'accounts',
    'credit_cards',
    'transactions',
    'loans',
    'loan_payments',
    'trading_settings',
    'trading_operations',
    'trading_transfers',
    'investment_assets',
    'investment_transactions',
    'budgets',
    'savings_goals'
  ];
begin
  -- Crear la publicación si no existe
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach tbl in array tables loop
    execute format('alter table public.%I replica identity full', tbl);

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        tbl
      );
    end if;
  end loop;
end
$$;

-- 6. Crear/actualizar trigger set_updated_at en trading_settings
drop trigger if exists trading_settings_set_updated_at on public.trading_settings;
create trigger trading_settings_set_updated_at
  before update on public.trading_settings
  for each row execute function public.set_updated_at();

-- 7. Notificar a Supabase que el esquema cambió (limpia el cache al instante)
-- Este es el paso más importante: le dice a Supabase que recargue su metadato
NOTIFY pgrst, 'reload schema';

-- 8. Otorgar permisos completos a authenticated role (ya tienen acceso por defecto,
-- pero aseguramos que funcione después de los cambios)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- =============================================================================
-- FIN DEL SCRIPT
-- =============================================================================
-- Después de ejecutar este script en el SQL Editor de Supabase:
-- 1. Ve a Configuración > API y verifica que la "anon key" tenga permisos de
--    acceso a todas las tablas (ya se hace con el grant de arriba).
-- 2. Reinicia la aplicación Next.js: detén el servidor y ejecuta `npm run dev`
-- 3. La primera carga puede tardar unos segundos mientras Supabase actualiza
--    su cache interno. Si persiste el error, ve a Supabase Dashboard > Settings
--    > API y cambia ligeramente la "anon key" para forzar un refresh completo.
-- =============================================================================
