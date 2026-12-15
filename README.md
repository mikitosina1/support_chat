# SupportChat

An independently maintained Laravel support-chat module for authenticated users and administrators. It provides versioned APIs, a React admin interface, a host-rendered chat widget, translations, and broadcast events.

## Features

- User chat session and room creation/resolution.
- Admin room list, conversation view, and close action.
- Message history, sending, delivery, and read state.
- Private room channel authorization and `NewMessage` broadcast event.
- React admin interface plus the Blade widget and module assets.

## API

User endpoints use `/api/v1/support-chat` and require `auth:sanctum`. Admin endpoints use `/api/v1/admin/support-chat` and require `auth:sanctum` plus `is_admin`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/support-chat/session` | Current chat session |
| `GET` | `/api/v1/support-chat/rooms/current` | Get or initialize the current room |
| `POST` | `/api/v1/support-chat/rooms` | Create a room |
| `PATCH` | `/api/v1/support-chat/rooms/{room}/resolve` | Resolve a room |
| `GET`, `POST` | `/api/v1/support-chat/rooms/{room}/messages` | List or send messages |
| `PATCH` | `/api/v1/support-chat/rooms/{room}/messages/delivered` | Mark messages delivered |
| `PATCH` | `/api/v1/support-chat/rooms/{room}/messages/read` | Mark messages read |
| `GET` | `/api/v1/support-chat/translations` | Widget translations |
| `GET` | `/api/v1/admin/support-chat/rooms` | List rooms |
| `GET` | `/api/v1/admin/support-chat/rooms/{room}` | Show a room and its messages |
| `PATCH` | `/api/v1/admin/support-chat/rooms/{room}/close` | Close a room |
| `GET`, `POST` | `/api/v1/admin/support-chat/rooms/{room}/messages` | List or send messages |
| `PATCH` | `/api/v1/admin/support-chat/rooms/{room}/messages/delivered` | Mark messages delivered |
| `PATCH` | `/api/v1/admin/support-chat/rooms/{room}/messages/read` | Mark messages read |

The host registers the module's channel authorization from `routes/channels.php` as part of its broadcasting setup. Inspect effective API routes with `php artisan route:list --path=api/v1/support-chat` and `php artisan route:list --path=api/v1/admin/support-chat`.

## Install in a host

Clone this repository into `Modules/SupportChat`. The host must use Laravel 13, PHP 8.4, and `nwidart/laravel-modules` 12, and provide Sanctum plus the module's Composer dependencies. Install from the host root so its Composer merge plugin and dependency constraints are used.

```sh
git clone https://github.com/mikitosina1/support_chat.git Modules/SupportChat
ddev composer install
ddev artisan module:enable SupportChat
ddev artisan migrate
ddev npm install
ddev npm run build
```

Configure the host broadcaster as Reverb and set the matching `REVERB_*` values in `.env`. DDEV starts Reverb as a web-container daemon and exposes it through its configured ports. The API and widget use polling where implemented; broadcasting events are available for real-time clients. Do not use the archived BeyondCode WebSockets server.

## Development

Feature tests are under `Tests/Feature`. Run them from the host application so they use the host bootstrap, database, and authentication configuration. Check `composer.json` and `module.json` for dependency and provider metadata.
