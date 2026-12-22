# Architecture

LUXE is a React and Express monorepo. The React frontend communicates only through versioned REST endpoints under `/api`. Express owns authentication, authorization, validation, payment verification, and database access. Prisma uses PostgreSQL through the `pg` driver adapter; connection details are configured with `DATABASE_URL`.

## Runtime flow

- JWT bearer authentication is used for protected customer, staff, and admin resources.
- Role-based middleware restricts mutations and management endpoints.
- Zod validates request bodies and query parameters.
- Database unique constraints and appointment conflict checks prevent duplicate staff/time reservations.
- Razorpay orders and payment signatures are created and verified by the backend.
- External email, WhatsApp, AI, and Cloudinary integrations are represented by environment configuration and must use server-side credentials.
