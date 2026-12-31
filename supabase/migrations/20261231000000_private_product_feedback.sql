create table public.product_feedback (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 message text not null check (char_length(message) between 1 and 2000 and message ~ '[^[:space:]]'),
 created_at timestamptz not null default now()
);
create index product_feedback_user_idx on public.product_feedback(user_id);
alter table public.product_feedback enable row level security;
revoke all on public.product_feedback from public, anon, authenticated;
grant insert(message) on public.product_feedback to authenticated;
create policy own_feedback_insert on public.product_feedback for insert to authenticated
 with check (user_id = (select auth.uid()));
