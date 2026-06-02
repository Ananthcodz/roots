import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitUserSchema1700000000000 implements MigrationInterface {
  name = 'InitUserSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS roots_users`);

    // Enums
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE roots_users.user_status_enum AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE roots_users.gender_enum AS ENUM ('MALE', 'FEMALE', 'OTHERS');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$
    `);

    // roots_users.users
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.users (
        id                BIGSERIAL PRIMARY KEY,
        first_name        TEXT        NOT NULL,
        last_name         TEXT        NOT NULL,
        full_name         TEXT,
        email             TEXT        NOT NULL UNIQUE,
        password_hash     TEXT,
        status            roots_users.user_status_enum NOT NULL DEFAULT 'ACTIVE',
        is_email_verified BOOLEAN     NOT NULL DEFAULT false,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at        TIMESTAMPTZ
      )
    `);

    // roots_users.roles
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.roles (
        id          SERIAL PRIMARY KEY,
        name        TEXT NOT NULL UNIQUE,
        description TEXT
      )
    `);

    // roots_users.user_roles
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.user_roles (
        user_id     BIGINT  NOT NULL REFERENCES roots_users.users(id) ON DELETE CASCADE,
        role_id     INTEGER NOT NULL REFERENCES roots_users.roles(id),
        assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, role_id)
      )
    `);

    // roots_users.profiles
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS roots_users.profiles (
        user_id      BIGINT PRIMARY KEY REFERENCES roots_users.users(id) ON DELETE CASCADE,
        bio          TEXT,
        location     TEXT,
        age          INTEGER,
        gender       roots_users.gender_enum,
        photo_url    TEXT,
        vital_status TEXT,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at   TIMESTAMPTZ
      )
    `);

    // Seed base roles
    await queryRunner.query(`
      INSERT INTO roots_users.roles (name, description)
      VALUES
        ('ADMIN', 'Full platform access'),
        ('HOST',  'Can create and manage events'),
        ('USER',  'Standard registered user')
      ON CONFLICT (name) DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.profiles`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.user_roles`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.roles`);
    await queryRunner.query(`DROP TABLE IF EXISTS roots_users.users`);
    await queryRunner.query(`DROP TYPE IF EXISTS roots_users.gender_enum`);
    await queryRunner.query(`DROP TYPE IF EXISTS roots_users.user_status_enum`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS roots_users CASCADE`);
  }
}
