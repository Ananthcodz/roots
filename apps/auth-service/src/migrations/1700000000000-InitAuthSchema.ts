import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitAuthSchema1700000000000 implements MigrationInterface {
  name = 'InitAuthSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS roots_users`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS roots_auth`);

    // Enums
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE roots_users.user_details_status_enum AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE roots_users.profiles_gender_enum AS ENUM ('MALE', 'FEMALE', 'OTHERS');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$
    `);

    // roots_users.user_details (shared with user-service)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.user_details (
        id                            BIGSERIAL PRIMARY KEY,
        email                         TEXT        NOT NULL UNIQUE,
        password_hash                 TEXT,
        first_name                    TEXT,
        last_name                     TEXT,
        full_name                     TEXT,
        status                        roots_users.user_details_status_enum NOT NULL DEFAULT 'ACTIVE',
        is_email_verified             BOOLEAN     NOT NULL DEFAULT false,
        failed_login_attempts         INTEGER     NOT NULL DEFAULT 0,
        locked_until                  TIMESTAMPTZ,
        email_verification_token      TEXT,
        email_verification_expires_at TIMESTAMPTZ,
        created_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at                    TIMESTAMPTZ
      )
    `);

    // roots_users.user_roles_definition (shared with user-service)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.user_roles_definition (
        id          SERIAL PRIMARY KEY,
        name        TEXT NOT NULL UNIQUE,
        description TEXT
      )
    `);

    // roots_users.user_roles (shared with user-service)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.user_roles (
        user_id     BIGINT  NOT NULL REFERENCES roots_users.user_details(id) ON DELETE CASCADE,
        role_id     INTEGER NOT NULL REFERENCES roots_users.user_roles_definition(id),
        assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, role_id)
      )
    `);

    // roots_users.profiles (shared with user-service)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.profiles (
        user_id      BIGINT PRIMARY KEY REFERENCES roots_users.user_details(id) ON DELETE CASCADE,
        bio          TEXT,
        location     TEXT,
        age          INTEGER,
        gender       roots_users.profiles_gender_enum,
        photo_url    TEXT,
        vital_status TEXT,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at   TIMESTAMPTZ
      )
    `);

    // roots_auth.refresh_tokens
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_auth.refresh_tokens (
        id          BIGSERIAL PRIMARY KEY,
        token       TEXT        NOT NULL UNIQUE,
        family_id   UUID        NOT NULL,
        device_info TEXT,
        ip_address  VARCHAR(45),
        is_revoked  BOOLEAN     NOT NULL DEFAULT false,
        expires_at  TIMESTAMPTZ NOT NULL,
        user_id     BIGINT      NOT NULL REFERENCES roots_users.user_details(id) ON DELETE CASCADE,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON roots_auth.refresh_tokens(user_id)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family_id ON roots_auth.refresh_tokens(family_id)
    `);

    // roots_auth.password_resets
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_auth.password_resets (
        id         BIGSERIAL PRIMARY KEY,
        token      TEXT        NOT NULL UNIQUE,
        is_used    BOOLEAN     NOT NULL DEFAULT false,
        expires_at TIMESTAMPTZ NOT NULL,
        user_id    BIGINT      NOT NULL REFERENCES roots_users.user_details(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // roots_auth.oauth_providers
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_auth.oauth_providers (
        id           BIGSERIAL PRIMARY KEY,
        provider     TEXT   NOT NULL,
        provider_uid TEXT   NOT NULL,
        user_id      BIGINT NOT NULL REFERENCES roots_users.user_details(id) ON DELETE CASCADE,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(provider, provider_uid)
      )
    `);

    // Seed base roles
    await queryRunner.query(`
      INSERT INTO roots_users.user_roles_definition (name, description)
      VALUES
        ('ADMIN', 'Full platform access'),
        ('HOST',  'Can create and manage events'),
        ('USER',  'Standard registered user')
      ON CONFLICT (name) DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS roots_auth.oauth_providers`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_auth.password_resets`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_auth.refresh_tokens`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.profiles`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.user_roles`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.user_roles_definition`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.user_details`);
    await queryRunner.query(`DROP TYPE IF EXISTS roots_users.profiles_gender_enum`);
    await queryRunner.query(`DROP TYPE IF EXISTS roots_users.user_details_status_enum`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS roots_auth CASCADE`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS roots_users CASCADE`);
  }
}
