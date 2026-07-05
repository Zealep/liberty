-- Liberty — esquema inicial (Clientes + Préstamos)
-- Portado de las entidades JPA del backend Spring Boot (Customer, Loan, Installment, Payment).

-- ───────────────────────── Enums ─────────────────────────
create type customer_state    as enum ('ACTIVE', 'INACTIVE');
create type loan_status        as enum ('ACTIVE', 'CLOSED', 'CANCELLED', 'DEFAULTED', 'REFINANCED');
create type installment_status as enum ('PENDING', 'PAID', 'LATE');
create type interest_type      as enum ('SIMPLE', 'FRENCH');

-- ─────────────────────── Clientes ────────────────────────
create table customers (
  id              bigint generated always as identity primary key,
  first_name      text not null,
  last_name       text not null,
  document_number text not null,
  email           text,
  phone           text,
  state           customer_state not null default 'ACTIVE',
  created_at      timestamptz not null default now()
);

-- ─────────────────────── Préstamos ───────────────────────
create table loans (
  id                    bigint generated always as identity primary key,
  customer_id           bigint not null references customers (id) on delete restrict,
  principal             numeric(14, 2) not null,
  monthly_interest_rate numeric(8, 4) not null,
  term_months           integer not null,
  interest_type         interest_type not null,
  is_short_term         boolean not null default false,
  status                loan_status not null default 'ACTIVE',
  disbursement_date     date not null,
  short_term_end_date   date,
  send_notification     text not null default 'N',
  created_at            timestamptz not null default now()
);
create index loans_customer_id_idx on loans (customer_id);

-- ─────────────────────── Cuotas ──────────────────────────
create table installments (
  id                bigint generated always as identity primary key,
  loan_id           bigint not null references loans (id) on delete cascade,
  number            integer not null,
  due_date          date not null,
  amount            numeric(14, 2) not null,
  interest          numeric(14, 2) not null,
  principal_part    numeric(14, 2) not null,
  remaining_balance numeric(14, 2) not null,
  status            installment_status not null default 'PENDING'
);
create index installments_loan_id_idx on installments (loan_id);

-- ─────────────────────── Pagos ───────────────────────────
create table payments (
  id               bigint generated always as identity primary key,
  installment_id   bigint not null references installments (id) on delete cascade,
  payment_date     date not null,
  amount           numeric(14, 2) not null,
  reference_number text,
  payment_method   text not null,
  notes            text,
  created_at       timestamptz not null default now()
);
create index payments_installment_id_idx on payments (installment_id);

-- ─────────────────────── RLS ─────────────────────────────
-- Modelo single-tenant: cualquier usuario autenticado tiene acceso total
-- (replica el login único del backend original). Si en el futuro se requiere
-- multi-usuario, añadir una columna owner_id y escopar las políticas por auth.uid().
alter table customers    enable row level security;
alter table loans        enable row level security;
alter table installments enable row level security;
alter table payments     enable row level security;

create policy "authenticated full access" on customers
  for all to authenticated using (true) with check (true);
create policy "authenticated full access" on loans
  for all to authenticated using (true) with check (true);
create policy "authenticated full access" on installments
  for all to authenticated using (true) with check (true);
create policy "authenticated full access" on payments
  for all to authenticated using (true) with check (true);
