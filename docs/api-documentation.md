# API Documentation

Base URL: `http://localhost:5000/api`

Send `Authorization: Bearer <token>` for protected endpoints.

## Authentication
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Registration and login return a bearer token. Customer booking and appointment history require that token.

## Services
- `GET /services`
- `GET /services/:id`
- `POST /services` (ADMIN)
- `PUT /services/:id` (ADMIN)
- `DELETE /services/:id` (ADMIN)

## Offers
- `GET /offers` returns currently active promotional offers.
- `POST /offers/validate` accepts `{ code, serviceIds }` and returns the calculated discount and total.

## Packages
- `GET /packages` returns active bridal and makeup packages with included services, current service subtotal, package savings, and package price.

## Appointments
- `GET /appointments/availability?date=YYYY-MM-DD&staffId=<optional>`
- `POST /appointments`
- `GET /appointments`
- `PUT /appointments/:id`
- `DELETE /appointments/:id`

Availability returns busy intervals as `{ startAt, endAt }` ISO timestamps. Appointment creation accepts either `serviceIds` or `packageId`, plus `appointmentAt` and optional `notes`; package bookings save their included services and package price to the customer appointment history. Individual service bookings may also use `couponCode`; package pricing cannot be combined with offer codes. The API rejects overlapping appointments. Customers can only view, reschedule, or cancel their own appointments.

## Staff
- `GET /staff/public`
- `GET /staff/me` (STAFF)
- `POST /staff/availability` (STAFF)
- `DELETE /staff/availability/:id` (STAFF)
- `GET /staff` (ADMIN)
- `POST /staff` (ADMIN)
- `PUT /staff/:id` (ADMIN)
- `DELETE /staff/:id` (ADMIN)

## Payments
- `POST /payments/create-order`
- `POST /payments/verify`
- `GET /payments/history`

## Admin
- `GET /admin/dashboard`
- `GET /admin/reports`
- `GET /admin/customers`
- `GET /admin/revenue`
