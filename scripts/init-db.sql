-- ─────────────────────────────────────────────────────────────────────────────
-- Roots — PostgreSQL schema initialisation
-- Run this ONCE against your database before the first migration.
-- Railway: paste into the Railway PostgreSQL "Query" tab, or run via psql.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Create the three custom schemas (idempotent)
CREATE SCHEMA IF NOT EXISTS users;
CREATE SCHEMA IF NOT EXISTS roots_users;
CREATE SCHEMA IF NOT EXISTS roots_auth;

-- 2. Seed the three base roles (run after migrations have created the table)
-- Uncomment and run this block after your first migration succeeds:
--
-- INSERT INTO users.user_roles_definition (role_name, role_description)
-- VALUES
--   ('ADMIN', 'Full platform access'),
--   ('HOST',  'Can create and manage events'),
--   ('USER',  'Standard registered user')
-- ON CONFLICT (role_name) DO NOTHING;
