.PHONY: setup setup-ddev autoload build migrate routes

setup: setup-ddev

setup-ddev: autoload migrate build

autoload: ## Refresh the host application's Composer autoloader
	ddev composer dump-autoload

migrate: ## Run host and enabled module migrations
	ddev artisan migrate

build: ## Build the host frontend and regenerate enabled module entries
	ddev npm run build

routes: ## List registered SupportChat API routes
	ddev artisan route:list --path=api/v1/support-chat
	ddev artisan route:list --path=api/v1/admin/support-chat
