-- ─────────────────────────────────────────────────────────────────────────────
-- Roots — PostgreSQL schema initialisation
-- Run this ONCE against your database before the first migration.
-- Railway: paste into the Railway PostgreSQL "Query" tab, or run via psql.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Create the two custom schemas (idempotent)
CREATE SCHEMA IF NOT EXISTS roots_auth;
CREATE SCHEMA IF NOT EXISTS roots_users;

-- 2. Seed the three base roles (run after migrations have created the table)
-- This is also done automatically by the InitAuthSchema/InitUserSchema migrations,
-- so this block is only needed if you ever need to re-seed manually:
--
-- INSERT INTO roots_users.user_roles_definition (name, description)
-- VALUES
--   ('ADMIN', 'Full platform access'),
--   ('HOST',  'Can create and manage events'),
--   ('USER',  'Standard registered user')
-- ON CONFLICT (name) DO NOTHING;
