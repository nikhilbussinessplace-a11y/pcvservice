# Project memory

## Product intent & audience

- **StayNest** — booking marketplace platform with four categories: Hotels(?), Men's PG, Women's PG, Co-Living, plus a Corporate venue-booking flow.
- Audience: customers (bookers), property owners (listers), corporate clients, venue partners, and internal staff (admin, super admin, support, finance).

## Brand personality & voice

## Visual design & UX direction

- Role-based dashboards: each role lands directly in their own dashboard after sign-in; signed-in staff no longer see the marketing homepage.
- Full navigation wired: homepage, category searches, property/venue detail pages, About Us, List Your Property, Partner With Us — no dead header links.
- Admin surfaces: approve/reject listings with reasons, bookings monitor, commissions; Corporate desk has a 10-status workflow with quotation builder, payment recording, and booking confirmation that reserves venue days and reveals the venue to the customer.
- Super Admin: platform stats, charts, role management, staff account creation, audit logs.
- Property pages show reviewer names on reviews; one review per user per property (update-in-place).
- Vite + React (TypeScript) framework; React error boundary recommended since uncaught render errors blank the whole app.

## Decisions, constraints & rationale

- Backend: Supabase-style with database-level permissions (RLS) and secure server functions.
- **Venue privacy (critical)**: venue real name, exact address and contact details are hidden at the database level from everyone except via secure functions — partners see only their own venues in full, corporate desk sees all in full, customers get the reveal only after a confirmed booking. Any new query returning full venue rows will fail RLS; read-back paths must avoid selecting hidden columns (this broke venue save once, fixed).
- Property owners previously couldn't save/edit listings due to a missing DB permission — fixed; admins can now approve.
- Staff account creation done via a secure server function so admin roles can never be self-assigned (privilege escalation prevention).
- Booking confirmation in corporate flow reserves venue days; corporate desk roles are granted DB permission to mark venue calendar days reserved.
- Joining booking customers via relationship join failed for Super Admin user list, bookings monitor and Finance desk — customer names must be fetched via a working lookup path.
- Historical bug: blank preview page from a misspelled icon import — verify imports when adding icons; keep build clean.
- Venue details page previously misused a React hook on data load — fixed; watch hook rules in loader components.

## Open questions & assumptions

- Demo accounts exist as quick-fill buttons (customer/owner/hotel/corpadmin/superadmin @staynest.demo). Authentication credentials must live in secure storage, never in source; consider documenting rotation.
- Exact hotel category name/flow not yet confirmed.
- No `.bolt/prompt` present yet; no explicit global instructions captured.