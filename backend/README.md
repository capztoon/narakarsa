# Backend

The Express API provides JSON authentication endpoints backed by PostgreSQL and Prisma.

## Configuration

Set these variables in `backend/.env` (do not commit that file):

- `DATABASE_URL`: PostgreSQL connection string.
- `NEON_AUTH_BASE_URL`: the Auth URL shown in Neon Console. The backend derives Neon's `/.well-known/jwks.json` endpoint from this URL.
- `FRONTEND_ORIGIN` or `FRONTEND_URL`: allowed frontend URL; defaults to `http://localhost:3000`.
- `PORT`: API port; defaults to `4000`.
- `AWS_REGION`: S3 region, required when using storage.
- `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`: set both for explicit S3 credentials; otherwise the AWS SDK credential provider chain is used.
- `AWS_ENDPOINT_URL_S3`: optional endpoint for S3-compatible storage.
- `AWS_S3_BUCKET`: optional bucket name; defaults to `assets`.
- `AWS_PUBLIC_BASE_URL`: optional public base URL for bucket objects. When set, image reads use permanent public URLs instead of signed URLs. The bucket/provider must separately allow public reads; otherwise the URLs will not be accessible.

Keep database and S3 credentials in the backend environment only. The frontend needs the backend base URL (`NARAKARSA_API_URL` is preferred; `NEXT_PUBLIC_API_URL` is a fallback), plus the same `NEON_AUTH_BASE_URL`.
Next.js also requires `NEON_AUTH_COOKIE_SECRET` in `frontend/.env` (at least 32 characters); keep it server-only and never prefix either Neon variable with `NEXT_PUBLIC_`.

Install dependencies and generate Prisma Client:

```sh
npm install
npm run db:generate
```

The Prisma schema describes the application tables. Custom SQL migrations maintain the rating and schedule check constraints and the `users.updated_at` trigger from the SQL schema. Registration migrations add customer profile fields and pending vendor applications. The vendor-role migration creates `VENDOR` and maps existing vendor applications/businesses to that role. The Neon Auth migration links application profiles to Neon user IDs and removes the old password and one-time-token storage from `public`; it does not modify Neon's managed `neon_auth` schema. Prisma manages the `_prisma_migrations` table itself; do not add it to `schema.prisma`.

The `20261231100000_live_app_content` migration adds post categories, comments, reactions, saved posts, follows, notifications, and inbox conversations/messages. It creates schema only and inserts no demo or seed content. Apply it to the intended database with `npm run db:deploy` before deploying the feed, connections, activity, or inbox endpoints. Existing posts and orders are preserved.

For an already-populated database, first verify that its tables match the baseline. Then mark the baseline as applied once:

```sh
npx prisma migrate resolve --applied 20261124121000_existing_schema_baseline
```

This records migration history only; it does not create, drop, or modify application tables or data. The following deployment applies any later migrations, including the guarded SQL migration for database constraints and the timestamp trigger. It is safe whether those objects already exist or not.

Do not use `prisma migrate reset` on a database containing data. For a new empty database, run `npm run db:deploy` to create the schema, then `npm run db:seed` to add the required `CUSTOMER` and `VENDOR` roles. The seed can be run more than once.

Start the API with:

```sh
npm run dev
```

## Authentication

Neon Managed Better Auth handles registration, password storage, email OTP verification, password reset, and sessions. The Next.js app proxies the Auth API through `/api/auth`; its server-side SDK keeps the session in secure HTTP-only cookies. The Express API validates Neon access tokens using the `/.well-known/jwks.json` endpoint derived from `NEON_AUTH_BASE_URL` and maps the token subject to `users.neon_auth_user_id`.

The backend's `POST /api/auth/register-profile` and `POST /api/auth/vendor-register-profile` endpoints create only Narakarsa application data. They verify the submitted Neon user ID and email against `neon_auth.user` before linking the profile. Customer and vendor registrations receive distinct roles; a vendor application starts in `PENDING` status.

The `GET /api/auth/me` endpoint requires `Authorization: Bearer <Neon access token>` and returns the linked application profile and role. `GET /api/profiles/:username` returns public profile content; customer posts and About are public, while customer Info is returned only to the profile owner and vendor accounts. Other customer accounts and anonymous visitors do not receive those fields. `PATCH /api/profiles/:username` lets the profile owner update their name, username, phone number, biography, and customer or vendor details. Login email remains managed by Neon Auth.

Account deletion uses Neon Auth to remove login access, then anonymizes the Narakarsa profile while retaining order and payment history. Customer addresses and authored posts are deleted; vendor services are closed and deactivated so existing order records remain intact. The frontend stores only saved-account identity labels in localStorage; switching accounts requires signing in again.

Apply pending migrations with `npm run db:deploy` before using the updated profile endpoints. Do not deploy migrations without confirming the target database. Existing application records are preserved, but accounts are not migrated from the former custom password system; only profiles linked to Neon Auth identities can sign in.

Profile images use the configured S3-compatible bucket. Authenticated requests can read the current user's profile image URLs with `GET /api/storage/profile` and upload an avatar or cover with `PUT /api/storage/profile/avatar` or `PUT /api/storage/profile/cover`. Uploads send the image bytes directly with a `Content-Type` of `image/jpeg`, `image/png`, or `image/webp`; images are limited to 5 MB and uploads are rate limited. The backend stores the object key in the user's existing `avatar_url` or `banner_url` field and returns a URL from `AWS_PUBLIC_BASE_URL` when configured; otherwise it returns a signed read URL valid for 15 minutes. The frontend proxies these requests through its HttpOnly session cookie.

## Customer order workflow

The order flow is exposed through `/api/orders`: catalog discovery, payment methods, and checkout are customer-only; `GET /mine` returns the signed-in customer's orders or the orders for a signed-in vendor's business. `GET /categories` returns active catalog categories. The Next.js app proxies these requests and supplies the Neon access token.

Apply the `20261230120000_order_workflow` migration before using these endpoints. It adds product/service classification and a JSON form schema to `services`, groups a checkout containing multiple vendor orders, and seeds event types, pending statuses, and the initial transfer/cash payment methods. Existing catalog entries default to `SERVICE`; set `item_type` to `PRODUCT` for goods. Checkout validates catalog-specific form answers, calculates prices from the database, and stores fulfillment and appointment choices with each order. Payment methods are recorded as pending selections only; no payment gateway is connected.

Each catalog's optional `services.form_schema` is an array of field definitions. Supported types are `text`, `textarea`, `number`, `date`, `time`, `select`, and `checkbox`. For example:

```json
[
  { "name": "colorTheme", "label": "Tema warna", "type": "text", "required": true },
  {
    "name": "menu",
    "label": "Pilihan menu",
    "type": "select",
    "required": true,
    "options": ["Nasi", "Pasta"]
  }
]
```

The event name/date/time/location fields are shared across a multi-vendor checkout; fields in `form_schema` are answered separately for each catalog. The frontend proxies these requests through its HttpOnly session cookie.
