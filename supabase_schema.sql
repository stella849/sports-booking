-- ============================================================
-- 동네 체육센터 예약 시스템 - Supabase 스키마
-- Supabase Dashboard > SQL Editor 에 전체를 복사해서 실행하세요.
-- ============================================================

-- ── 1. profiles 테이블 (회원 기본 정보 및 수강권 관리) ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  remaining_passes integer not null default 10,
  created_at timestamptz not null default now()
);

-- 이름 / 연락처 컬럼 추가 (기존 테이블에 이미 있으면 무시됨)
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;

-- ── 2. lessons 테이블 (개설된 강좌 일정) ────────────────────────
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  sport_type text not null check (sport_type in ('badminton', 'swimming')),
  title text not null,
  schedule_date timestamptz not null,
  capacity integer not null,
  current_enrolled integer not null default 0,
  created_at timestamptz not null default now()
);

-- ── 3. bookings 테이블 (회원 예약 내역) ─────────────────────────
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);

-- ============================================================
-- 회원가입 시 profiles 자동 생성 트리거
-- auth.users 에 새 유저가 INSERT 되면 profiles 에도 자동으로
-- id / email / full_name / phone / remaining_passes(10) 를 채워 넣는다.
-- full_name, phone은 signUp() 호출 시 options.data로 전달된
-- raw_user_meta_data에서 추출한다.
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, remaining_passes)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    10
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================
-- Row Level Security (RLS) 활성화 및 정책
-- "Run and enable RLS"로 실행했다면 정책이 없는 한 모든 접근이
-- 차단되므로, 아래 정책들로 필요한 접근만 열어준다.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.bookings enable row level security;

-- profiles: 본인 프로필만 조회/수정 가능 (insert는 트리거가 담당)
drop policy if exists "profiles: select own" on public.profiles;
create policy "profiles: select own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id);

-- profiles: 본인 계정 탈퇴 시 프로필 삭제 가능 (bookings는 FK cascade로 함께 삭제됨)
drop policy if exists "profiles: delete own" on public.profiles;
create policy "profiles: delete own"
  on public.profiles for delete
  using (auth.uid() = id);

-- profiles: 탈퇴 후 재로그인 시 클라이언트에서 프로필을 재생성할 수 있도록 허용
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- lessons: 로그인 없이도 누구나 강좌 목록 조회 가능
drop policy if exists "lessons: public read" on public.lessons;
create policy "lessons: public read"
  on public.lessons for select
  using (true);

-- lessons: 로그인한 유저는 예약 시 current_enrolled를 갱신할 수 있음
drop policy if exists "lessons: authenticated update enrollment" on public.lessons;
create policy "lessons: authenticated update enrollment"
  on public.lessons for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

-- bookings: 본인 예약만 조회/생성/취소(수정) 가능
drop policy if exists "bookings: select own" on public.bookings;
create policy "bookings: select own"
  on public.bookings for select
  using (auth.uid() = user_id);

drop policy if exists "bookings: insert own" on public.bookings;
create policy "bookings: insert own"
  on public.bookings for insert
  with check (auth.uid() = user_id);

drop policy if exists "bookings: update own" on public.bookings;
create policy "bookings: update own"
  on public.bookings for update
  using (auth.uid() = user_id);

drop policy if exists "bookings: delete own" on public.bookings;
create policy "bookings: delete own"
  on public.bookings for delete
  using (auth.uid() = user_id);

-- ============================================================
-- 데이터 복구용 (지금 바로 실행)
-- 이전 실행에서 정책 중복 에러로 트랜잭션이 롤백되며 샘플 레슨과
-- 기존 가입자의 profiles row가 함께 사라진 상태를 복구한다.
-- ============================================================

-- lessons가 비어있을 때만 샘플 데이터 재삽입 (중복 삽입 방지)
insert into public.lessons (sport_type, title, schedule_date, capacity, current_enrolled)
select * from (
  values
    ('badminton', '배드민턴 클럽 정규 레슨 (화/목반)', now() + interval '2 days' + time '19:00', 16, 7),
    ('badminton', '배드민턴 초급 클래스 (주말반)', now() + interval '5 days' + time '10:00', 12, 5),
    ('swimming', '주 3회 마스터 수영반 (월/수/금)', now() + interval '1 day' + time '07:00', 12, 8),
    ('swimming', '수영 초급반 (화/목 저녁)', now() + interval '3 days' + time '20:00', 10, 3)
) as sample(sport_type, title, schedule_date, capacity, current_enrolled)
where not exists (select 1 from public.lessons);

-- 트리거 적용 전에 가입한 기존 유저들의 profiles row 백필
insert into public.profiles (id, email, remaining_passes)
select u.id, u.email, 10
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
