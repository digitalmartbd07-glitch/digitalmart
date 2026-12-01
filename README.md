# DigitalMart BD

Production-ready e-commerce storefront and admin dashboard for DigitalMart BD — laptops, desktop PCs, components, gaming gear and CCTV, with PC/CCTV builder, cart, wishlist, compare, checkout, order tracking and a full store admin.

## Stack

- Next.js 16 (App Router, Turbopack, React 19, TypeScript)
- Tailwind CSS v4
- MongoDB Atlas (users, sessions, orders, coupons, catalogue, content)
- Cloudinary (admin image uploads, optional)
- bcryptjs + HttpOnly session cookies

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run seed:admin           # creates or resets the first admin account
npm run dev                  # http://localhost:3000
```

Required environment variables (`.env.local` locally, Vercel project settings in production):

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB` | Database name (defaults to `digitalmart`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ADMIN_EMAIL` | Email for `npm run seed:admin` (optional) |
| `ADMIN_PASSWORD` | Password for the seeded admin (optional — one is generated and printed) |
| `ADMIN_NAME` | Display name for the seeded admin (optional) |
| `ADMIN_PHONE` | Phone for the seeded admin (optional) |

Never commit `.env.local`. The repository only keeps `.env.example`.

## Accounts and roles

- Customers register at `/register` and can order, track orders, download invoices and manage their profile.
- Staff sign in at `/admin/login` with an email and password stored on the server.
- `admin` can access every section, including store settings, team accounts and customer blocking.
- `editor` can manage orders, products, categories and content, but not settings, speed tools or team accounts.
- Create additional staff from **Admin → Account & security**.

Passwords are hashed with bcrypt; sessions are random tokens stored hashed in MongoDB and delivered as HttpOnly cookies.

## What lives where

| Area | Path |
| --- | --- |
| Storefront | `src/app/(store)` |
| Admin dashboard | `src/app/admin` |
| API routes | `src/app/api` |
| Server data layer | `src/lib/server` |
| Seed helpers | `src/lib/data.ts`, `src/lib/catalog.ts`, `scripts/seed-admin.mjs` |

The catalogue is seeded into MongoDB the first time `/api/catalog` is called, and every admin product/category edit is saved back to the `catalog` collection. Orders decrement stock in the same document, so the storefront and admin always agree.

## Branches and deployment

Two long-lived branches:

- `main` → production deployment
- `develop` → preview deployment (every push creates a Vercel preview URL)

Recommended Vercel setup:

1. Push the repository to GitHub under DigitalMart BD's own account.
2. Import the repo in Vercel and set **Production Branch** to `main`.
3. Add all environment variables for Production, Preview and Development.
4. In MongoDB Atlas, allow Vercel egress (or `0.0.0.0/0` while starting out) and create a dedicated database user for this project.
5. Add the custom domain in Vercel and point DNS through Cloudflare (proxied records; keep SSL mode Full).

Pushing to `main` deploys production; pushing to any other branch (including `develop`) creates a preview deployment.

## Useful scripts

```bash
npm run dev        # local development
npm run build      # production build
npm run lint       # eslint
npm run seed:admin # create/reset the first administrator
```

## Security notes

- Rotate the Atlas and Cloudinary credentials that were used during local setup before going live.
- The seeded admin password is printed once by `npm run seed:admin`; change it from **Account & security** after the first sign-in.
- Keep `.env.local`, Vercel environment variables and database credentials out of GitHub, chat and screenshots.
