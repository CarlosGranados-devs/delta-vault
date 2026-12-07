-- =============================================================================
--  DeltaVault · Realtime
--  Ejecutar en: Supabase Dashboard > SQL Editor > New query
--
--  Este script es idempotente. Se usa para habilitar la sincronización en vivo
--  en una base de datos que ya tenía el esquema creado antes de Realtime.
--  (El archivo `schema.sql` ya incluye esta misma sección al final.)
--
--  Añade todas las tablas de datos del usuario a la publicación
--  `supabase_realtime` y activa REPLICA IDENTITY FULL para que los eventos
--  INSERT, UPDATE y DELETE incluyan los datos anteriores.
--
--  Después de ejecutarlo, Supabase Realtime entrega los cambios a
--  `RealtimeSyncProvider` (canal `deltavault-realtime`, filtrado por user_id).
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
