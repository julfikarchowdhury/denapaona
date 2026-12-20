# DenaPaona (দেনা পাওনা)

A simple digital credit ledger for small shops in Bangladesh. It installs on a
phone from the browser (PWA) and keeps working without internet.

| Folder | Contents |
|---|---|
| `backend/` | Laravel REST API, MySQL |
| `frontend/` | React, TypeScript and Vite PWA |

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commits and code style.

## Run locally

Needs PHP 8.3+, Composer, Node 22+ and MySQL.

```sh
# Once: create the databases `denapaona` and `denapaona_test`, then
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
cd ../frontend
npm install

# Terminal 1
cd backend
php artisan serve --port=8010

# Terminal 2: http://localhost:5173
cd frontend
npm run dev
```

Install and offline mode need the production build: run `npm run build`, then
`npm run preview`, and open http://localhost:4173. On a real phone they also
need HTTPS.

## Test

```sh
cd backend && php artisan test && vendor/bin/pint --test
cd frontend && npm test && npm run lint && npm run build
```

The backend tests erase the `denapaona_test` database.
