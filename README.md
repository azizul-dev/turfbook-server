# TurfBook — Server

REST API for **TurfBook**, a turf booking platform for Dhaka. Built with Express 5, MongoDB (Mongoose), JWT and Stripe.

**[Live site](https://turfbook-client-six.vercel.app)** · **[Live API](https://turfbook-server-sigma.vercel.app)** · **[Frontend repo](https://github.com/azizul-dev/turfbook-client)**

Demo accounts (password `Demo@123`): customer `tanvir@gmail.com`, owner `rakib.owner@turfbook.com`, admin `admin@turfbook.com`.

## Run locally

```bash
npm install
cp .env.example .env   # then fill in the values
npm run seed           # demo users, turfs, bookings and payments (password: Demo@123)
npm run dev            # http://localhost:5050
```

## How a request is protected

```text
request → verifyToken → verifyRole("owner") / verifyAdmin → validate(zod schema) → controller
```

1. **verifyToken** (`src/middleware/auth.js`) reads the JWT from the httpOnly `token` cookie and checks its signature and expiry. Then it loads the user from MongoDB, so a blocked user or a changed role takes effect at once.
2. **verifyRole / verifyAdmin** checks the user's role. Wrong role = `403`.
3. **validate** checks the body with zod. Unknown fields such as `ownerId`, `amount` or `role` are dropped.
4. The **controller** runs the business rules, such as ownership checks and the status flow.

## Where the token is stored, and why

The JWT is stored in an **httpOnly, sameSite=lax cookie**, which is also `secure` in production.

- JavaScript can't read the cookie, so an XSS attack can't steal it. A token in `localStorage` could be stolen.
- The frontend calls the API through its own domain (Next.js rewrites), so the cookie stays first-party and `sameSite=lax` blocks cross-site form posts.
- The token holds only `{ id, role }` and expires after 7 days.

## Business rules

- **No double booking.** A unique partial index on `{ turfId, date, startHour }` covers every booking that is not cancelled. Even two requests in the same millisecond can't both win.
- **Status flow:** `pending → paid → approved → completed`, or `cancelled`. The server allows only these moves:
  - The customer can cancel a `pending` or `paid` booking before the game starts. A paid booking is refunded through Stripe.
  - The owner can change `paid` to `approved` or `cancelled` (reject, with a refund), and `approved` to `completed` once the game hour is over.
- **Payment is verified on the server.** Checkout holds the slot with a `pending` booking for 30 minutes and creates a Stripe Checkout session. The price comes from the database. After payment, `/payments/verify` asks Stripe whether the session was really paid in full before the booking becomes `paid`.
- **Ownership:** owners change only their own turfs and bookings. A turf with paid or approved bookings can't be deleted.
- **Admin** can change roles and block users, but never their own account.
- **One unpaid slot per player.** Starting a new checkout closes the player's older unpaid one, so nobody can hold many slots without paying. Pressing "Back" on Stripe frees the slot at once.

## Other protections

- **helmet** adds security headers (HSTS, no sniffing, no framing) and hides `X-Powered-By`.
- **Rate limit:** 10 wrong login/register tries per 15 minutes per IP.
- **NoSQL injection:** zod only accepts plain strings and numbers, so objects like `{ "$ne": null }` are rejected.
- **Errors** never show stack traces. Unexpected errors return a plain "Something went wrong" message.
- **Image links** must start with `https://`.

## API

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/google` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/turfs?search=&category=&area=&sort=&page=` | Public |
| GET | `/api/turfs/areas`, `/api/turfs/:id`, `/api/turfs/:id/booked-slots` | Public |
| GET | `/api/turfs/mine`, `/api/turfs/mine/:id` | Owner |
| POST, PUT, DELETE | `/api/turfs`, `/api/turfs/:id` | Owner (own turfs) |
| GET | `/api/bookings/my` | Customer |
| PATCH | `/api/bookings/:id/cancel` | Customer (own booking) |
| GET | `/api/bookings/owner`, `/api/bookings/owner/stats` | Owner |
| PATCH | `/api/bookings/:id/status` | Owner (own turf) |
| POST | `/api/payments/checkout`, `/api/payments/verify` | Customer |
| GET | `/api/payments/my` | Customer |
| GET | `/api/admin/stats`, `/api/admin/users`, `/api/admin/bookings`, `/api/admin/payments` | Admin |
| PATCH | `/api/admin/users/:id/role`, `/api/admin/users/:id/status` | Admin |

## Folder structure

```text
src/
├── config/        # env variables, database connection
├── models/        # User, Turf, Booking, Payment (Mongoose schemas)
├── middleware/    # verifyToken, verifyRole, validate, error handler
├── validations/   # zod schemas (same rules as the frontend forms)
├── controllers/   # what each route does
├── routes/        # URL → middleware → controller
├── utils/         # token, Stripe, Dhaka time helpers
├── seed/          # demo data + seed script
├── app.js         # Express app
└── index.js       # starts the server locally
```
