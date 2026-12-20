begin;

create table public.yb_workers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.yb_projects(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 150),
  role text not null check (role in ('worker','master','contractor','other')),
  specialty text not null default '' check (char_length(specialty) <= 150),
  phone text not null default '' check (char_length(phone) <= 30),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (project_id,id)
);

create table public.yb_attendance (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  worker_id uuid not null,
  work_date date not null,
  status text not null check (status in ('present','half','absent','leave')),
  daily_wage_tomans bigint not null check (daily_wage_tomans >= 0),
  description text not null default '' check (char_length(description) <= 2000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (project_id,worker_id) references public.yb_workers(project_id,id) on delete restrict,
  unique (project_id,worker_id,work_date)
);

create table public.yb_payroll_transactions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  worker_id uuid not null,
  request_id uuid not null,
  period_year integer not null check (period_year between 1 and 3000),
  period_month integer not null check (period_month between 1 and 12),
  kind text not null check (kind in ('advance','payment','additional','deduction')),
  amount_tomans bigint not null check (amount_tomans > 0),
  transaction_date date not null,
  payment_method text not null default '' check (payment_method in ('','cash','bank')),
  reference text not null default '' check (char_length(reference) <= 150),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (project_id,worker_id) references public.yb_workers(project_id,id) on delete restrict,
  unique (project_id,request_id)
);

alter table public.yb_workers enable row level security;
alter table public.yb_attendance enable row level security;
alter table public.yb_payroll_transactions enable row level security;
revoke all on public.yb_workers, public.yb_attendance, public.yb_payroll_transactions from public, anon, authenticated;
grant select, insert, update on public.yb_workers to authenticated;
grant select, insert on public.yb_attendance, public.yb_payroll_transactions to authenticated;

create policy yb_workers_owner_select on public.yb_workers for select to authenticated using (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_workers_owner_insert on public.yb_workers for insert to authenticated with check (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_workers_owner_update on public.yb_workers for update to authenticated using (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid()))) with check (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_attendance_owner_select on public.yb_attendance for select to authenticated using (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_attendance_owner_insert on public.yb_attendance for insert to authenticated with check (created_by=(select auth.uid()) and exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_transactions_owner_select on public.yb_payroll_transactions for select to authenticated using (exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy yb_transactions_owner_insert on public.yb_payroll_transactions for insert to authenticated with check (created_by=(select auth.uid()) and exists (select 1 from public.yb_projects p where p.id=project_id and p.owner_id=(select auth.uid())));

commit;
