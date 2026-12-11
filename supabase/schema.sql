-- شغّل هذا الملف في Supabase > SQL Editor

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- (إن كان الجدول موجودًا من قبل: drop table if exists otp_codes;)

-- جهات الاتصال الموثوقة (زر الطوارئ: «ساعدني»)
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  phone text not null,
  relation text,
  created_at timestamptz not null default now()
);

-- الوجهات المحفوظة (خارجية على الخريطة أو داخلية في البيت)
create table if not exists places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  kind text not null default 'outdoor' check (kind in ('outdoor','indoor')),
  address text,
  created_at timestamptz not null default now()
);

-- الوصول يتم فقط من الخادم بمفتاح service_role، لذلك نقفل الجداول أمام المفتاح العام
alter table users enable row level security;
alter table contacts enable row level security;
alter table places enable row level security;

-- صلاحيات الخادم (service_role) على الجداول
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
