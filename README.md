# StayNest

A multi-category accommodation and corporate training venue booking platform.
Customers discover verified PGs, co-living spaces and (anonymously listed)
corporate training venues; owners and hotel partners manage their inventory;
category admins and a super admin run the marketplace.

## Stack

- React (JSX only) + Vite + Tailwind CSS v4 + React Router + Lucide icons
- Supabase: Auth, PostgreSQL (RLS), Storage, Edge Functions
- Schema lives in `supabase/migrations/` (applied through the Supabase MCP tool)
- Demo data is seeded by the `seed-demo` edge function (already deployed and run)

## Setup

1. Supabase env vars are pre-configured in `.env`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
2. `npm install`
3. `npm run dev`

## Demo accounts

Password for every demo account: `StayNest!2026x`

| Role | Email | Lands on |
| --- | --- | --- |
| Customer | `customer@staynest.demo` | Customer dashboard (bookings, corporate inquiries, quotations) |
| PG Owner | `owner@staynest.demo` | Owner dashboard (properties, rooms, tenants, rent, reports) |
| Co-Living Owner | `coliving@staynest.demo` | Same owner dashboard, co-living pricing |
| Hotel Partner | `hotel@staynest.demo` | Venue partner dashboard (venues, calendar, revenue) |
| Corporate Admin | `corpadmin@staynest.demo` | Corporate desk (inquiry workflow, quotations, confirmations) |
| Super Admin | `superadmin@staynest.demo` | Super admin (stats, roles, staff creation, audit logs) |

The login page has quick-fill buttons for each demo account.

## Key behaviours

- **Role-based routing**: after sign-in users land on the dashboard for their
  role. Roles are stored in protected `app_metadata` (admin/staff) or mirrored
  into `user_roles` (owners/customers); public sign-up is limited to
  customer / PG owner / co-living owner / hotel partner.
- **Venue confidentiality**: the database hides venue name, exact address and
  contacts from public queries (column-level grants). A security-definer
  function reveals them only to the inquiry owner after the booking is
  `confirmed` / `completed`.
- **Overlap prevention**: a Postgres exclusion constraint rejects overlapping
  room bookings; the UI surfaces a friendly message.
- **Payments**: records only (Razorpay-ready). No payment is ever faked as
  complete without a gateway transaction.
