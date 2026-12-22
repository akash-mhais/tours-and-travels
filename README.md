# Shirdi Tours & Travels — booking platform

Customer website, booking engine and admin dashboard for a Shirdi travel agency that runs its own cars and drivers.

Next.js (App Router) · TypeScript · Tailwind · PostgreSQL · Prisma

## Run it locally

```bash
npm install
npm run setup      # creates .env with random secrets (never overwrites an existing one)
npm run db:deploy  # applies migrations
npm run db:seed    # loads sample places, packages, routes, vehicles and the admin user
npm run dev        # http://localhost:3000
```

No PostgreSQL install is needed for development: with `EMBEDDED_PG=1` (the default in `.env`) every `npm run` command starts a bundled PostgreSQL 17 for as long as it runs, storing data in `PG_DATA_DIR`.

Admin dashboard: `/admin`. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

## Before going live

1. **Database** — set `EMBEDDED_PG=0` and point `DATABASE_URL` at a managed PostgreSQL (the `btree_gist` extension must be available; the first migration enables it).
2. **Company details** — Admin → Settings: name, phone, WhatsApp, address, booking policy. The seeded values are placeholders.
3. **Rates and data** — everything seeded is sample data: per-km rates, package prices, distances, coordinates, vehicles and drivers. Review each in the admin before taking bookings.
4. **Google Maps** — set `GOOGLE_MAPS_SERVER_KEY` (Routes API) so route geometry comes from Google, and optionally `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` + `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` for a Google base map under the animated route. Then set `ALLOW_OSRM_FALLBACK=0`; without a Google key, geometry is fetched from the public OSRM demo server, which is for development only.
5. **Photos** — the seeded places and packages use openly licensed photographs from Wikimedia Commons (listed in `prisma/photos.ts`, credited on each page and on `/credits`). The files are in `public/photos`, so the site serves them itself; replace them with your own photos in Admin → Destinations / Packages whenever you like. Keep the credit, licence and source link with any photo you did not take yourself. A place with no photo falls back to its built-in illustration. Set the Cloudinary variables to enable uploads.
6. Set `NEXT_PUBLIC_SITE_URL`, a strong `AUTH_SECRET`, and change the admin password.

## How it is put together

| Area | Where |
| --- | --- |
| Schema, migrations, seed | `prisma/` |
| Customer pages | `src/app/(site)/` |
| Admin dashboard | `src/app/admin/`, `src/components/admin/`, `src/lib/admin/` |
| REST API (fare estimate, create booking, track booking) | `src/app/api/` |
| Fare rules (pure functions) | `src/lib/fare.ts` — database lookups in `src/lib/fare-server.ts` |
| Booking validation and creation | `src/lib/booking.ts` |
| Route geometry and caching | `src/lib/routing.ts` → `route_geometries` table |
| Animated route map | `src/components/RouteMap.tsx` |

**Pricing is data, not code.** Fares come from vehicle-category rates, per-route fares, rental plan prices, package prices (with seasonal rows) and pricing rules, all editable in the admin.

**A booking request is not a confirmed booking.** Customers submit a request (status *Pending*); staff confirm it, assign a vehicle and driver, and move it through *Confirmed → Driver assigned → In progress → Completed*. The database refuses overlapping assignments of the same vehicle or driver (exclusion constraints in the first migration).

**Directions are fetched once.** The server asks the routing provider for each stop sequence one time, stores the polyline, and the browser animates it locally — no map API calls per visitor.

## Scripts

`dev`, `build`, `start`, `lint`, `typecheck`, `db:migrate`, `db:deploy`, `db:seed`, `db:reset`, `db:studio`

## Putting it online (Vercel)

The site needs a server and a PostgreSQL database, so it cannot run on GitHub Pages. On Vercel:

1. Import this repository as a new project (framework: Next.js; leave the build settings alone).
2. Add a Postgres database from the project's **Storage** tab (Neon). It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for you.
3. Add three environment variables: `AUTH_SECRET` (a long random string, 32+ characters), `ADMIN_EMAIL` and `ADMIN_PASSWORD` (the first admin sign-in).
4. Deploy. Vercel runs `npm run vercel-build`, which creates the tables, loads the sample catalogue into the empty database, creates the first administrator, and builds the site.

Later deployments leave the catalogue alone, so changes made in the admin are kept. Without step 3 the public site still works, but nobody can sign in to `/admin`.
