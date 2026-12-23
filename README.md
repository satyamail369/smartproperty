# SmartProperty – Phase 1 foundation

A Next.js + TypeScript + Tailwind + Supabase foundation for a real estate marketplace. This phase includes the responsive marketplace shell, database-backed listing discovery, Supabase email/password authentication, protected account entry, and client-side property calculators. It intentionally does not claim that later owner/agent/admin workflows, plot SVG editor, maps or Razorpay are already complete.

## Requirements
- Node.js 20.9+
- A Supabase project
- npm

## Run locally
1. Create a Supabase project at https://supabase.com.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. In Supabase Storage, run the storage setup SQL at the bottom of `supabase/schema.sql`, or create the buckets manually as described there.
4. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and anon/publishable key. Do not expose the service-role key in browser code.
5. Install and run:

```bash
npm install
npm run dev
```

6. Open http://localhost:3000.

## Included routes
- `/` homepage with live featured listings from Supabase
- `/properties` database-backed property search filters
- `/login` and `/register` Supabase Auth
- `/account` protected account landing page
- `/my-properties` owner listing management
- `/properties/[id]` full property detail and photo gallery
- `/properties/[id]/edit` edit pending, draft or rejected listings
- `/admin/properties` admin approval and rejection queue
- `/sell` authenticated property submission form with image uploads
- `/calculators` property cost, EMI, rental yield and appreciation calculators

## Supabase configuration
Enable email/password authentication. For development, configure the Supabase Auth site URL as `http://localhost:3000` and add your production Vercel URL after deployment. Email confirmation behavior is controlled in Supabase Auth settings.

Run the SQL script before opening the marketplace. The public listing query intentionally returns only `active` listings. New property records should be created with `pending` status and activated only after review in the admin phase.

## Deploy to Vercel
1. Push this project to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
4. Deploy. Add the deployed URL to Supabase Auth → URL Configuration → Site URL and Redirect URLs.
5. Redeploy after changing environment variables.

## Security notes
- Browser code uses only the Supabase anon/publishable key; RLS is mandatory.
- Never put `SUPABASE_SERVICE_ROLE_KEY`, Razorpay secrets or webhook secrets in `NEXT_PUBLIC_*` variables.
- This phase does not yet implement Razorpay, maps, document review or privileged admin mutations. Those require server-side authorization and verification in their respective phases.
- Listing owners must not be told their documents are legally verified merely because files were uploaded. Verification status is an administrative workflow, not a legal opinion.

## Phase plan
1. Foundation (this package)
2. Property CRUD, details, images and advanced search
3. Customer portal, favourites, comparison, enquiries and site visits
4. Owner and agent dashboards
5. SVG plot layouts, map integration, verification and advanced calculators
6. Admin dashboard and reporting
7. Razorpay subscriptions and featured listings
8. End-to-end tests, security review and production deployment

## Phase 2 – property management

This release adds:
- Authenticated property submission with validation and up to 8 photos (5 MB each).
- Property detail pages with photo gallery, location, amenities and key specifications.
- Advanced search by city, locality, listing type, category, property type, price, area and bedrooms.
- Owner's **My Properties** page with edit and delete actions for draft, pending and rejected listings.
- Admin approval/rejection queue at `/admin/properties`.

### Apply the Phase 2 database and storage migration

After running `supabase/schema.sql`, run `supabase/phase2-migration.sql` in Supabase → SQL Editor. It creates the public `property-images` bucket and owner-folder upload/delete policies, plus admin review policies. Do not create a public bucket for legal ownership documents.

To make your own account an administrator, first register and then run this SQL in Supabase SQL Editor, replacing the email:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');
```

Then sign out and sign in again. Admin approval page: `/admin/properties`.

### Phase 2 workflow

1. A signed-in owner opens **Post Property** and submits the listing.
2. The listing is stored with `pending` status and is not publicly searchable yet.
3. Photos are stored in `property-images/<owner-user-id>/<property-id>/...`.
4. The owner tracks the listing in `/my-properties`; draft, pending and rejected listings can be edited or deleted.
5. An administrator reviews the listing at `/admin/properties` and approves or rejects it.
6. Approved listings become `active` and appear in public search and detail pages.

The admin `is_verified` field remains false on normal approval: marketplace approval is not a legal verification of title or ownership.

## Phase 3 – Buyer & Seller Portal

Run `supabase/phase3-migration.sql` in Supabase SQL Editor after the Phase 1 schema and Phase 2 migration. It adds saved properties, buyer enquiries and site-visit requests with row-level security.

New routes:
- `/dashboard` – buyer and seller activity, listings, enquiries and site visits
- `/saved` – saved active properties
- `/compare` – compare up to four active properties

Property detail pages now include save, send enquiry and request site visit controls. Sellers can respond to enquiries and accept/reject/propose visit times from the dashboard. The database keeps profile details private; buyer/seller communication is via the enquiry and visit notes.

After applying the SQL, run `npm install` and `npm run dev`. Test with two separate accounts: Account A lists and gets a property approved; Account B saves it, sends an enquiry and requests a visit; Account A responds from `/dashboard`.
