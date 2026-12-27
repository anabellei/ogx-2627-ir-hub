// Run once per server start, inside a transaction. Every statement is safe to repeat.
export const SCHEMA = [
  `create table if not exists users (
    id serial primary key, name text not null, email text not null unique,
    password_hash text not null, role text not null check (role in ('owner','editor')),
    active boolean not null default true, created_at timestamptz not null default now())`,
  `create table if not exists sessions (
    token_hash text primary key, user_id integer not null references users(id) on delete cascade,
    expires_at timestamptz not null)`,
  `create table if not exists login_attempts (
    id serial primary key, ip text not null, email text not null, at timestamptz not null default now())`,
  `create table if not exists programs (
    id serial primary key, country text not null, host text not null default '', name text not null,
    weeks integer, requirement text, details_url text, fee integer not null, link text not null,
    deadline date not null, start_date date, end_date date,
    accommodation boolean not null default false, transportation boolean not null default false,
    meals text not null default 'Not Included', status text not null default 'Slot Available',
    updated_by text not null default 'Imported from sheet',
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
  `alter table programs add column if not exists sdg text not null default ''`,
  `create table if not exists prices (
    id serial primary key, country text not null, visa integer, flight integer, insurance integer,
    fee_low integer, fee_high integer, admin_fee integer not null default 3000000, link text)`,
  `alter table prices add column if not exists visa_note text not null default ''`,
  `create table if not exists entries (
    id serial primary key, section text not null, title text not null, body text not null default '',
    grp text not null default '', url text, date date, position integer not null default 0)`,
  `create table if not exists countries (
    id serial primary key, name text not null unique, intro text not null default '',
    position integer not null default 0, visible boolean not null default true)`,
  // Two programs share these tables: 'gv' (Global Volunteer) and 'gta' (Global Talent).
  ...['programs', 'prices', 'entries', 'countries'].map((t) => `alter table ${t} add column if not exists product text not null default 'gv' check (product in ('gv','gta'))`),
  ...['field', 'work_type', 'salary', 'about'].map((c) => `alter table programs add column if not exists ${c} text not null default ''`),
  `create unique index if not exists countries_product_name on countries (product, name)`,
  `alter table countries drop constraint if exists countries_name_key`,
  `create table if not exists meta (key text primary key, value text not null)`,
]
