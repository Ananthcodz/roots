.DEFAULT_GOAL := help
.PHONY: help setup infra infra-down infra-clean migrate seed dev dev-auth dev-user dev-gateway build lint test clean

# ─── COLOUR HELPERS ────────────────────────────────────────────────────────────
CYAN  := \033[36m
RESET := \033[0m

# ─── COMMANDS ──────────────────────────────────────────────────────────────────

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "$(CYAN)%-20s$(RESET) %s\n", $$1, $$2}'

# ── First-time setup ───────────────────────────────────────────────────────────

setup: ## Complete first-time dev setup (copy .env → start infra → migrate → seed)
	@[ -f .env ] || cp .env.example .env && echo ".env created from .env.example"
	@$(MAKE) infra
	@echo "Waiting for Postgres to be healthy..."
	@until docker exec roots_postgres_dev pg_isready -U postgres -d roots > /dev/null 2>&1; do sleep 1; done
	@$(MAKE) migrate
	@$(MAKE) seed
	@echo ""
	@echo "✅  Dev environment ready."
	@echo "    Postgres   → localhost:5432  (postgres/postgres, db: roots)"
	@echo "    RabbitMQ   → localhost:5672  | UI: http://localhost:15672  (guest/guest)"
	@echo "    Run 'make dev' to start all services."

# ── Infrastructure ─────────────────────────────────────────────────────────────

infra: ## Start Postgres + RabbitMQ in the background
	docker compose -f docker-compose.dev.yml up -d
	@echo "Infrastructure starting..."
	@until docker exec roots_postgres_dev pg_isready -U postgres -d roots > /dev/null 2>&1; do \
		echo "  waiting for Postgres..."; sleep 2; done
	@echo "Postgres ready."

infra-down: ## Stop infrastructure (volumes kept)
	docker compose -f docker-compose.dev.yml down

infra-clean: ## Stop infrastructure and delete all data volumes (full reset)
	docker compose -f docker-compose.dev.yml down -v
	@echo "Volumes removed — next 'make infra' will recreate schemas from init-db.sql"

# ── Database ───────────────────────────────────────────────────────────────────

migrate: ## Run pending migrations for all services
	@echo "Running user-service migrations..."
	pnpm migration:run:user-service
	@echo "Running auth-service migrations..."
	pnpm migration:run:auth-service

seed: ## Seed initial roles into the database
	@echo "Seeding roles..."
	@docker exec roots_postgres_dev psql -U postgres -d roots -c \
		"INSERT INTO roots_users.roles (name, description) VALUES \
		('ADMIN', 'Full platform access'), \
		('HOST',  'Can create and manage events'), \
		('USER',  'Standard registered user') \
		ON CONFLICT (name) DO NOTHING;" \
		&& echo "Roles seeded." || echo "Seed skipped (roles already exist)."

# ── Development ────────────────────────────────────────────────────────────────

dev: ## Start all three services with hot-reload (requires infra running)
	pnpm nx run-many -t serve --parallel=3

dev-auth: ## Start only auth-service (port 3002)
	pnpm nx serve auth-service

dev-user: ## Start only user-service (port 3001)
	pnpm nx serve user-service

dev-gateway: ## Start only api-gateway (port 3000)
	pnpm nx serve api-gateway

# ── Build ──────────────────────────────────────────────────────────────────────

build: ## Build all services for production
	pnpm nx run-many -t build --configuration=production --parallel=3

# ── Quality ────────────────────────────────────────────────────────────────────

lint: ## Lint all projects
	pnpm nx run-many -t lint --parallel=3

test: ## Run all tests
	pnpm nx run-many -t test --parallel=3

# ── Cleanup ────────────────────────────────────────────────────────────────────

clean: ## Stop infra, remove node_modules, dist, and nx cache
	$(MAKE) infra-down
	rm -rf node_modules dist .nx/cache
	@echo "Clean complete. Run 'pnpm install && make setup' to start fresh."
