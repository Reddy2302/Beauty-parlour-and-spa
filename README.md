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

Deploy the frontend to Vercel and the backend to Render. Set the environment variables from `.env.example`, configure `DATABASE_URL` with your managed PostgreSQL connection string, and configure `FRONTEND_URL` with the deployed frontend origin.

## Development admin

The seed creates `admin@luxespa.local`. Set `ADMIN_SEED_PASSWORD` in `backend/.env` to a unique password of at least 12 characters before running the seed. The seed fails if it is missing or too short; no default admin password is stored in the repository.
