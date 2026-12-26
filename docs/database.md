# Database

HikeLah's data lives in one Supabase PostgreSQL project (HikeLah), table
`trails`, accessed through Prisma (`prisma/schema.prisma`).

## Migrations

Until December 2026 the Prisma migration files described a 2024 table that no
longer exists: the live table was created in March 2026 by two Supabase
migrations (`create_trails_table`, `add_trail_detail_fields`). Prisma had no
record of it.

`prisma/migrations/0_init` is now a baseline that matches the live table
column for column (checked against the live schema on 25 Dec 2026). The live
database has recorded it as applied since that day, so it never needs to run
there. Schema changes, and changes to trail descriptions, follow the normal
flow:

1. Change `prisma/schema.prisma`.
2. `npx prisma migrate dev --create-only --name <change>` against a local or
   throwaway database, and review the SQL.
3. Merge the pull request.
4. A person runs `npx prisma migrate deploy` against the live database.

Don't use `prisma db push` on the live database: it changes the schema without
leaving a migration, which is how the old files drifted.

## Keeping the free database awake

Supabase pauses a free project that nobody uses for a while.
`.github/workflows/keep-supabase-alive.yml` calls its REST API every Monday and
Thursday to prevent that. It needs two repository secrets (Settings > Secrets
and variables > Actions), both found in Supabase under Project Settings > API:

| Secret | Value |
| --- | --- |
| `SUPABASE_URL` | The project URL, `https://<project-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | The public `anon` key, never the `service_role` key |

Without them a run stops at "Missing secrets". GitHub also switches off
scheduled workflows in a repository with no activity for 60 days; turn it back
on in the Actions tab.

## Planned changes (not done yet)

- **One region field.** Replace the five `north`/`south`/`east`/`west`/
  `central` booleans with a `regions` enum array. All code reads regions
  through `lib/regions.ts`, so only that module and the Prisma schema change.
  Do it additively: add the column, backfill from the booleans, switch
  `lib/regions.ts`, then drop the booleans in a later migration.
- **Display data in the database.** Move `public/data/trail-metadata.json`
  (images, guide links, extra pills) into columns or a related table.
- **Trail geometry per trail.** Store each trail's route in the database (or
  PostGIS) so the map loads only what's on screen instead of the whole
  NParks tracks file.

## Security: Row Level Security is off

Supabase reports that Row Level Security (RLS) is disabled on `public.trails`.
Anyone with the project's anon key can read and change every row through
Supabase's REST API. The app itself reads through Prisma with the database
connection string, which RLS doesn't affect.

A person should turn RLS on and allow public reads only:

```sql
ALTER TABLE public.trails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trails are readable by everyone"
  ON public.trails FOR SELECT
  TO anon, authenticated
  USING (true);
```
