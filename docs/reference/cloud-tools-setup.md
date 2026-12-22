# Cloud tools for project work

These tools run as cloud services. No Docker is needed on this computer.

## Supabase (already connected)

This project already uses Supabase. The keys are in `.env.local` (never commit it).

- Console: https://supabase.com/dashboard
- Schema: `supabase/schema.sql` (run in SQL Editor)
- Seed data: `supabase/seed.sql` (run in SQL Editor, or `npm run supabase:seed` to rebuild it)
- Source: https://github.com/supabase/supabase
- Full steps: see the "Supabase (optional)" section of `README.md`

Check the live path: `npm run dev`, then look for the badge at the top of the app.
It must say "Live". If it says "Demo", check `.env.local` and `VITE_DEMO_MODE=false`.

## Appwrite Cloud

- Sign up (free plan): https://cloud.appwrite.io/register
- Console: https://cloud.appwrite.io/console
- Docs: https://appwrite.io/docs
- Source: https://github.com/appwrite/appwrite

Steps after sign-up:

1. Create a project. Copy the **Project ID**.
2. Add a Web platform with your site address (for local work: `localhost`).
3. Copy the **API endpoint** (for example `https://<region>.cloud.appwrite.io/v1`).
4. Install the web SDK: `npm install appwrite`.
5. Put the endpoint and project ID in `.env.local`:

   ```text
   VITE_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
   VITE_APPWRITE_PROJECT_ID=<project id>
   VITE_APPWRITE_DATABASE_ID=<database id>
   VITE_APPWRITE_TABLE_ID=<table id>
   ```

6. Open `http://127.0.0.1:5173/appwrite-test` to test the connection and read rows
   from the table. To allow reads for guests, give the table read access for
   `Any` (Role: Any) in the Appwrite console.

Restart `npm run dev` after you change `.env.local`.

## n8n Cloud

- Start the 14-day free trial: https://n8n.io/cloud/ (sign-in: https://app.n8n.cloud/)
- After the trial, n8n Cloud needs a paid plan. The self-hosted version is free,
  but it needs Docker.
- Docs: https://docs.n8n.io
- Source: https://github.com/n8n-io/n8n

Use n8n for scheduled or event-driven jobs, for example a daily restock report,
or a webhook that adds an event to Supabase.

## Reference lists

- `public-apis.md` (this folder): the full list from
  https://github.com/public-apis/public-apis. Free public APIs you can call
  from the app or from n8n.
- https://github.com/topics/boilerplate is a topic page with many starter
  projects. It is not one repo, so it is not saved here.
