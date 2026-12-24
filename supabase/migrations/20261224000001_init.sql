-- XKoro backend schema
-- profiles: satu baris bagi setiap pengguna (Google / GitHub OAuth melalui Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  provider text,
  master_prompt text not null default '',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Perbualan baharu',
  mode text not null default 'fast' check (mode in ('fast', 'pro')),
  sub_mode text not null default 'fast' check (sub_mode in ('fast', 'thinking')),
  model text not null default 'nvidia/nemotron-3.5-super-vl:free',
  reasoning_effort text check (reasoning_effort in ('low', 'high', 'max')),
  skills text[] not null default '{}',
  preview_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null default '',
  reasoning text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists chats_user_updated_idx on public.chats (user_id, updated_at desc);
create index if not exists messages_chat_created_idx on public.messages (chat_id, created_at asc);

alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

create policy "profiles_select_own" on public.profiles for select using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "chats_select_own" on public.chats for select using ((select auth.uid()) = user_id);
create policy "chats_insert_own" on public.chats for insert with check ((select auth.uid()) = user_id);
create policy "chats_update_own" on public.chats for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "chats_delete_own" on public.chats for delete using ((select auth.uid()) = user_id);

create policy "messages_select_own" on public.messages for select using ((select auth.uid()) = user_id);
create policy "messages_insert_own" on public.messages for insert with check ((select auth.uid()) = user_id and exists (select 1 from public.chats c where c.id = chat_id and c.user_id = (select auth.uid())));
create policy "messages_delete_own" on public.messages for delete using ((select auth.uid()) = user_id);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists chats_touch on public.chats;
create trigger chats_touch before update on public.chats for each row execute function public.touch_updated_at();
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Cipta profil automatik selepas log masuk pertama
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url, provider)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'user_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data->>'avatar_url',
    new.raw_app_meta_data->>'provider'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
