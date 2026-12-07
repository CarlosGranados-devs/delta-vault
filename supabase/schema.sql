-- =============================================================================
--  Finanzas Personales · Trading · Inversiones
--  Esquema completo para Supabase (PostgreSQL)
--
--  Ejecutar en: Supabase Dashboard > SQL Editor > New query
--  Es idempotente: puede ejecutarse varias veces sin borrar datos.
--
--  Aislamiento financiero:
--    · Finanzas diarias  -> accounts / transactions
--    · Trading / Parlays -> trading_settings / trading_operations
--    · Inversiones       -> investment_assets / investment_transactions
--  Los saldos de cada módulo se calculan por separado. Las transferencias
--  internas (type = 'transfer') nunca suman como ingreso ni como gasto.
-- =============================================================================

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. PERFILES
-- =============================================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  currency    text not null default 'USD',
  locale      text not null default 'es-SV',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Perfil público de cada usuario autenticado.';

-- =============================================================================
-- 2. CATEGORÍAS (ingresos y gastos)
-- =============================================================================
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 60),
  type        text not null check (type in ('income', 'expense')),
  icon        text not null default 'Tag',
  color       text not null default '#00C087',
  created_at  timestamptz not null default now(),
  constraint categories_user_type_name_unique unique (user_id, type, name)
);

create index if not exists categories_user_idx on public.categories (user_id);

-- =============================================================================
-- 3. CUENTAS DE LIQUIDEZ (físico vs digital)
-- =============================================================================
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

create index if not exists accounts_user_idx on public.accounts (user_id);

-- =============================================================================
-- 4. TARJETAS DE CRÉDITO
--    El saldo consumido se calcula:
--      initial_balance + compras/gastos con tarjeta - pagos de tarjeta
-- =============================================================================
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

create index if not exists credit_cards_user_idx on public.credit_cards (user_id);

-- =============================================================================
-- 5. MOVIMIENTOS
--    type = income      -> suma al saldo de account_id
--    type = expense     -> resta al saldo de account_id (o suma deuda de tarjeta)
--    type = purchase    -> compra; si tiene credit_card_id suma deuda de tarjeta,
--                          si tiene account_id resta del saldo de la cuenta
--    type = transfer    -> transferencia interna. NO es ingreso ni gasto.
--                          · account_id -> to_account_id  (entre cuentas)
--                          · account_id -> credit_card_id (pago de tarjeta)
--                          · account_id null + to_account_id (entrada externa)
--                          · account_id + to_account_id null (salida externa)
-- =============================================================================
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

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists transactions_user_type_idx on public.transactions (user_id, type);
create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists transactions_card_idx on public.transactions (credit_card_id);
create index if not exists transactions_category_idx on public.transactions (category_id);

-- Compatibilidad con instalaciones creadas antes de agregar `origin`.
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
end;
$$;

-- =============================================================================
-- 6. PRÉSTAMOS Y DEUDAS
--    direction = 'lent'     -> "Me deben"
--    direction = 'borrowed' -> "Yo debo"
-- =============================================================================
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

create index if not exists loans_user_idx on public.loans (user_id);

create table if not exists public.loan_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  loan_id    uuid not null references public.loans (id) on delete cascade,
  amount     numeric(14, 2) not null check (amount > 0),
  date       date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

create index if not exists loan_payments_user_idx on public.loan_payments (user_id);
create index if not exists loan_payments_loan_idx on public.loan_payments (loan_id);

-- =============================================================================
-- 7. TRADING / PARLAYS — banca aislada
--
--    Banca actual = initial_bankroll
--                 + suma(trading_operations.pnl)
--                 + ingresos desde cuenta principal
--                 - retiros a cuenta principal
-- =============================================================================
create table if not exists public.trading_settings (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  initial_bankroll numeric(14, 2) not null default 0 check (initial_bankroll >= 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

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

create index if not exists trading_operations_user_date_idx
  on public.trading_operations (user_id, date desc);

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

create index if not exists trading_transfers_user_idx on public.trading_transfers (user_id);

-- Compatibilidad con instalaciones creadas antes de agregar `transaction_id`.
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
end;
$$;

-- =============================================================================
-- 8. INVERSIONES — portafolio aislado
--    type = buy      -> aporte / compra (DCA)
--    type = sell     -> venta
--    type = dividend -> dividendo reinvertido (DRIP): shares y price son las
--                       participaciones y el precio de reinversión
-- =============================================================================
create table if not exists public.investment_assets (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ticker         text not null check (char_length(trim(ticker)) between 1 and 12),
  name           text not null check (char_length(trim(name)) between 1 and 80),
  asset_type     text not null default 'etf' check (asset_type in ('etf', 'stock', 'crypto')),
  current_price  numeric(18, 6) not null default 0 check (current_price >= 0),
  color          text not null default '#00C087',
  created_at     timestamptz not null default now(),
  constraint investment_assets_user_ticker_unique unique (user_id, ticker)
);

create index if not exists investment_assets_user_idx on public.investment_assets (user_id);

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

create index if not exists investment_transactions_user_idx
  on public.investment_transactions (user_id, date desc);
create index if not exists investment_transactions_asset_idx
  on public.investment_transactions (asset_id);

-- =============================================================================
-- 9. PRESUPUESTOS Y METAS DE AHORRO
-- =============================================================================
create table if not exists public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  month        date not null default date_trunc('month', current_date)::date,
  amount_limit numeric(14, 2) not null check (amount_limit > 0),
  created_at   timestamptz not null default now(),
  constraint budgets_user_category_month_unique unique (user_id, category_id, month),
  constraint budgets_month_first_day check (month = date_trunc('month', month)::date)
);

create index if not exists budgets_user_month_idx on public.budgets (user_id, month);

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

create index if not exists savings_goals_user_idx on public.savings_goals (user_id);

-- =============================================================================
-- 10. FUNCIÓN DE ACTUALIZACIÓN DE updated_at
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trading_settings_set_updated_at on public.trading_settings;
create trigger trading_settings_set_updated_at
  before update on public.trading_settings
  for each row execute function public.set_updated_at();

drop trigger if exists savings_goals_set_updated_at on public.savings_goals;
create trigger savings_goals_set_updated_at
  before update on public.savings_goals
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 11. ALTA DE USUARIO: perfil + categorías + banca de trading
-- =============================================================================
create or replace function public.ensure_user_defaults(
  p_user_id uuid,
  p_full_name text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (p_user_id, nullif(trim(p_full_name), ''))
  on conflict (id) do nothing;

  insert into public.trading_settings (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  insert into public.categories (user_id, name, type, icon, color)
  select
    p_user_id,
    defaults.name,
    defaults.type,
    defaults.icon,
    defaults.color
  from (
    values
      ('Regalo',                 'income',  'Gift',            '#A78BFA'),
      ('La U / Mesada',          'income',  'GraduationCap',   '#38BDF8'),
      ('Trabajo',                'income',  'Briefcase',       '#00C087'),
      ('Proyectos / Freelance',  'income',  'Laptop',          '#FBBF24'),
      ('Otros Ingresos',         'income',  'PlusCircle',      '#94A3B8'),
      ('Comida',                 'expense', 'UtensilsCrossed', '#F97316'),
      ('Compras',                'expense', 'ShoppingBag',     '#F43F5E'),
      ('Transporte',             'expense', 'Car',             '#3B82F6'),
      ('Universidad',            'expense', 'GraduationCap',   '#8B5CF6'),
      ('Suscripciones',          'expense', 'Repeat',          '#EC4899'),
      ('Salidas / Ocio',         'expense', 'PartyPopper',     '#F59E0B'),
      ('Ropa / Personal',        'expense', 'Shirt',           '#14B8A6'),
      ('Servicios / Hogar',      'expense', 'Home',            '#06B6D4'),
      ('Otros Gastos',           'expense', 'MoreHorizontal',  '#64748B')
  ) as defaults (name, type, icon, color)
  on conflict (user_id, type, name) do nothing;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_user_defaults(
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill para usuarios que ya existían antes de ejecutar este esquema.
do $$
declare
  u record;
begin
  for u in select id, email, raw_user_meta_data from auth.users
  loop
    perform public.ensure_user_defaults(
      u.id,
      coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
    );
  end loop;
end;
$$;

-- =============================================================================
-- 12. ROW LEVEL SECURITY
-- =============================================================================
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

-- Perfil: la clave primaria es el propio user_id.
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

-- Resto de tablas: todas tienen user_id.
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
end;
$$;

-- =============================================================================
-- 13. PERMISOS
-- =============================================================================
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- =============================================================================
-- 14. VISTAS DE APOYO (opcionales, respetan RLS del usuario)
-- =============================================================================
create or replace view public.v_account_balances
with (security_invoker = true)
as
select
  a.id,
  a.user_id,
  a.name,
  a.kind,
  a.icon,
  a.color,
  a.initial_balance
    + coalesce(sum(case
        when t.type = 'income' and t.account_id = a.id then t.amount
        when t.type in ('expense', 'purchase')
          and t.account_id = a.id
          and t.credit_card_id is null then -t.amount
        when t.type = 'transfer' and t.account_id = a.id then -t.amount
        when t.type = 'transfer' and t.to_account_id = a.id then t.amount
        else 0
      end), 0) as balance
from public.accounts a
left join public.transactions t
  on (t.account_id = a.id or t.to_account_id = a.id)
  and t.user_id = a.user_id
where a.is_archived = false
group by a.id;

create or replace view public.v_credit_card_balances
with (security_invoker = true)
as
select
  c.id,
  c.user_id,
  c.name,
  c.credit_limit,
  c.cutoff_day,
  c.payment_day,
  c.color,
  c.initial_balance
    + coalesce(sum(case
        when t.type in ('expense', 'purchase') and t.credit_card_id = c.id then t.amount
        when t.type = 'transfer' and t.credit_card_id = c.id then -t.amount
        else 0
      end), 0) as used_amount,
  c.credit_limit - (
    c.initial_balance
    + coalesce(sum(case
        when t.type in ('expense', 'purchase') and t.credit_card_id = c.id then t.amount
        when t.type = 'transfer' and t.credit_card_id = c.id then -t.amount
        else 0
      end), 0)
  ) as available_credit
from public.credit_cards c
left join public.transactions t
  on t.credit_card_id = c.id
  and t.user_id = c.user_id
where c.is_archived = false
group by c.id;

comment on view public.v_account_balances is
  'Saldo vivo de cada cuenta. Suma ingresos, resta gastos/compras y aplica transferencias internas.';
comment on view public.v_credit_card_balances is
  'Deuda consumida y crédito disponible calculados desde los movimientos.';

-- =============================================================================
-- 15. REALTIME — sincronización en vivo entre dispositivos
--
--    DeltaVault escucha cambios INSERT / UPDATE / DELETE con un único canal
--    filtrado por user_id. REPLICA IDENTITY FULL permite que los eventos
--    DELETE y UPDATE incluyan los valores anteriores necesarios para que
--    Supabase Realtime aplique RLS correctamente.
-- =============================================================================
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
  -- La publicación existe por defecto en Supabase; se crea si falta.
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
end;
$$;
