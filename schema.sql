-- ConnectPH starter schema. Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null default 'New member',
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 5000),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique(requester_id, addressee_id),
  check(requester_id <> addressee_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.friendships enable row level security;
alter table public.reports enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Members can create own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Members can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Posts are publicly readable" on public.posts for select using (true);
create policy "Members can create own posts" on public.posts for insert with check (auth.uid() = user_id);
create policy "Authors can update own posts" on public.posts for update using (auth.uid() = user_id);
create policy "Authors can delete own posts" on public.posts for delete using (auth.uid() = user_id);

create policy "Likes are publicly readable" on public.likes for select using (true);
create policy "Members can like as themselves" on public.likes for insert with check (auth.uid() = user_id);
create policy "Members can remove own likes" on public.likes for delete using (auth.uid() = user_id);

create policy "Comments are publicly readable" on public.comments for select using (true);
create policy "Members can comment as themselves" on public.comments for insert with check (auth.uid() = user_id);
create policy "Authors can delete own comments" on public.comments for delete using (auth.uid() = user_id);

create policy "Members can view relevant friend requests" on public.friendships for select using (auth.uid() = requester_id or auth.uid() = addressee_id);
create policy "Members can send friend requests" on public.friendships for insert with check (auth.uid() = requester_id);
create policy "Recipient can update request" on public.friendships for update using (auth.uid() = addressee_id);

create policy "Members can submit reports" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "Members can view own reports" on public.reports for select using (auth.uid() = reporter_id);

-- Create profile automatically after a new signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', 'New member')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Helpful indexes
create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists posts_user_id_idx on public.posts(user_id);
create index if not exists comments_post_id_idx on public.comments(post_id);
