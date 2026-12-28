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
4. A person runs `npx prisma migrate deploy` against the live database. If the
   migration says the code must be live first, check that it is. Run it with
   `DATABASE_URL` set to the Session pooler URL (port 5432) or the direct
   connection, never the Transaction pooler (6543): migrations need a session.

Don't use `prisma db push` on the live database: it changes the schema without
leaving a migration, which is how the old files drifted.

## How the app connects

The app (Prisma Client, in `lib/prisma.ts`) connects through Supabase's
**Transaction pooler**: port 6543, with `pgbouncer=true` (turns off prepared
statements, which transaction mode doesn't support) and `connection_limit=1`.
Session mode (port 5432) gives every Vercel instance its own slot until it shuts
down, and its 15 slots filled after a couple of builds on 26 and 27 Dec 2026,
taking Explore down.

`DATABASE_URL` in Vercel still holds the Session pooler URL, so
`runtimeDatabaseUrl()` in `lib/prisma.ts` switches a `*.pooler.supabase.com`
URL on port 5432 to 6543 and adds those settings, inside the app (runtime and
`next build`), not the Prisma CLI. Any other URL (localhost, the direct `db.*`
host, another port) is left alone. Once
`DATABASE_URL` in Vercel uses port 6543 with
`?pgbouncer=true&connection_limit=1` for Production and Preview, that switch can
go. The app runs single queries only; interactive transactions, raw SQL or
advisory locks would need checking against transaction mode first.

## Keeping the free database awake

Supabase pauses a free project that gets too few queries over seven days; its
docs say a few requests a day are usually enough.
`.github/workflows/keep-supabase-alive.yml` loads the live Explore page every
six hours. That page reads the trail list from the database on every visit, so
the job needs no keys. It fails if the page is down or comes back without trails.

If the project is paused anyway, open it in the Supabase dashboard and choose
**Resume project** (possible for up to a year). GitHub also switches off
scheduled workflows in a repository with no activity for 60 days; turn them
back on in the Actions tab.

## Planned changes (not done yet)

- Drop `nearestMRT`, `lat` and `lng`: nothing reads them since `lib/trailStarts.ts`
  took over. Drop them a release after that one is live, so a rollback still works.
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

## Backups

Supabase's free plan keeps no backups you can download, so
`.github/workflows/db-backup.yml` makes one every Monday at 2 am Singapore time:

1. `pg_dump` copies two tables by name: `trails` (with its id sequence and RLS
   policy) and Prisma's `_prisma_migrations`.
2. It restores the copy into a throwaway Postgres 17 and checks the trail count
   matches the live table. A backup that can't be restored fails the run, and
   GitHub emails the repo owner.
3. The dump is kept as a workflow artifact for 30 days.

**The backup is public.** The repo is public, so anyone signed in to GitHub can
download the artifact. It only ever holds trail data the site already shows.
**A table with private data (users, emails, saved trips) must never go in this
backup:** don't add it to the `--table` list, don't grant the backup role access
to it, and back it up some other, private way.

**Setup (once, by a person):**

1. In Supabase, open the SQL editor and create a read-only role for the backup.
   Pick a long random password and keep it out of the repo:

   ```sql
   create role hikelah_backup login password 'CHOOSE-A-LONG-RANDOM-PASSWORD' bypassrls;
   grant usage on schema public to hikelah_backup;
   grant select on public.trails, public._prisma_migrations to hikelah_backup;
   grant select on sequence public.trails_id_seq to hikelah_backup;
   ```

   It can read those two tables and nothing else, and can't change anything.
   `bypassrls` lets it read every trail row; RLS limits the site's own roles,
   not this one. New tables are not readable by it unless someone grants them.
2. Open Connect, choose **Session pooler** (GitHub's runners can't reach the
   direct IPv6 address), and copy the URI. Swap the user for
   `hikelah_backup.<project-ref>` and the password for the one you just chose.
3. Add it as the repository secret `BACKUP_DATABASE_URL` (Settings > Secrets
   and variables > Actions). Then run the workflow once from the Actions tab
   to check it.

**Restoring for real:** download the artifact from the run, then

```bash
pg_restore --dbname="$TARGET_DATABASE_URL" --no-owner --no-privileges --clean --if-exists hikelah-trails.dump
```

`--clean` drops and recreates the two tables first, so point it at the right
database and only when the live data is lost.

## Security: Row Level Security

Row Level Security (RLS) is on for `public.trails` and `public._prisma_migrations`
(turned on 25 Dec 2026). The only policy lets anyone read trails:

```sql
CREATE POLICY "Trails are readable by everyone"
  ON public.trails FOR SELECT
  TO anon, authenticated
  USING (true);
```

So Supabase's REST API with the public anon key can read trails but not change
them. The app reads through Prisma with the database connection string, which
RLS doesn't affect. A new table needs RLS turned on in the same migration.
