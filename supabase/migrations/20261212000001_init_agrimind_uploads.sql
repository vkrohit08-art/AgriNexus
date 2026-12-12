-- AgriMind: Persistent storage for user-uploaded CSV market records and upload logs.
-- Baseline simulated datasets remain loaded from CSVs in Agri/ on backend startup.

create table if not exists public.uploaded_market_records (
  id bigint generated always as identity primary key,
  record_date date not null,
  market text not null,
  commodity text not null,
  min_price_rs_per_quintal numeric(12, 2),
  max_price_rs_per_quintal numeric(12, 2),
  modal_price_rs_per_quintal numeric(12, 2),
  arrival_quantity numeric(14, 3),
  arrival_unit text default 'tonnes',
  data_status text not null default 'UPLOADED_USER_DATA',
  source_filename text,
  created_at timestamptz not null default now(),
  constraint uploaded_market_records_unique_key unique (record_date, market, commodity)
);

create index if not exists idx_uploaded_market_records_lookup
  on public.uploaded_market_records (commodity, market, record_date);

create table if not exists public.upload_history (
  id bigint generated always as identity primary key,
  filename text not null,
  rows_received integer not null,
  rows_ingested integer not null,
  invalid_dates_dropped integer not null default 0,
  duplicates_removed integer not null default 0,
  has_prices boolean not null default false,
  has_arrivals boolean not null default false,
  data_status text not null default 'UPLOADED_USER_DATA',
  created_at timestamptz not null default now()
);

-- Enable RLS on all exposed public tables (backend accesses via service_role / direct Postgres)
alter table public.uploaded_market_records enable row level security;
alter table public.upload_history enable row level security;
