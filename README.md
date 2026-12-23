# Beauty-parlour-and-spa

LUXE Beauty & Spa is a premium full-stack salon and spa management application built with React, Express, Prisma, and PostgreSQL.

## Local setup

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

### Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL plus a unique ADMIN_SEED_PASSWORD (12+ characters)
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Create an empty PostgreSQL database named `luxe_beauty_spa` in pgAdmin (right-click **Databases** → **Create** → **Database**) or from PowerShell with `createdb -U postgres luxe_beauty_spa`. Set `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string, for example `postgresql://USER:PASSWORD@localhost:5432/luxe_beauty_spa?schema=public` (URL-encode any special characters in the password). The PostgreSQL migration history is stored in `backend/prisma/migrations-postgresql`; the existing SQLite migrations and `backend/dev.db` are left untouched. This setup starts a fresh PostgreSQL database and seeds it with demo data; it does not copy data from SQLite. Without Razorpay credentials, the payment API uses a clearly labeled development-order mode and must not be used for real transactions.
The seed command also adds three promotional offers (`GLOW10`, `WELLNESS15`, and `SPA20`) and three bridal/makeup packages for the package catalog, booking flow, and customer dashboard.

## Production build

```powershell
cd frontend
npm run build
cd ..\backend
npm run build
npm start
```

### Render (single service)

The backend serves the production frontend from `frontend/dist`, so the app and API can share one Render Web Service. Keep the service root directory blank and set:

- **Build command:** `npm --prefix frontend ci --include=dev && npm --prefix frontend run build && npm --prefix backend ci --include=dev && npm --prefix backend run prisma:generate && npm --prefix backend run prisma:migrate:deploy && npm --prefix backend run prisma:seed && npm --prefix backend run build`
- **Start command:** `npm --prefix backend start`

Set `DATABASE_URL` to the Render PostgreSQL internal URL, `FRONTEND_URL` to this Web Service's URL, `JWT_SECRET` to a unique random secret, and `ADMIN_SEED_PASSWORD` to a unique password of at least 12 characters in the Render dashboard. Do not put secret values in Git. The build runs migrations and seeds demo data; the seed command is safe to rerun. Render's free PostgreSQL database expires after 30 days, so upgrade it or migrate the data before then if you need to keep the app.

## Development admin

The seed creates `admin@luxespa.local`. Set `ADMIN_SEED_PASSWORD` in `backend/.env` to a unique password of at least 12 characters before running the seed. The seed fails if it is missing or too short; no default admin password is stored in the repository.
