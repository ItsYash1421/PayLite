# Deploy

## Database: Neon

Production data lives on Neon, Lakebase Postgres 18, in project `blue-butterfly-96362980` on branch `production` (`br-cool-dew-biaqxopf`), region `ap-southeast-1` (Singapore). The schema is created by the backend's Flyway migrations, never by hand.

The backend connects to the branch's **direct** endpoint, not the `-pooler` one. Flyway's migrations need a session, and the backend keeps its own HikariCP pool, so PgBouncer in front of it would add nothing.

| Setting | Value |
| --- | --- |
| `NEON_DATABASE_URL` | `jdbc:postgresql://<direct host>/neondb?sslmode=require` |
| `NEON_DATABASE_USER` | the branch's owner role |
| `NEON_DATABASE_PASSWORD` | that role's password |

These live only in the repo's gitignored `.env` (placeholders in `.env.example`). Get the connection string from the Neon console (**Connect**, with connection pooling off), or from the Neon MCP server's `get_connection_string`, and split it into the three values.

### Run the backend against Neon

```bash
cd backend
set -a; source ../.env; set +a
DATABASE_URL="$NEON_DATABASE_URL" POSTGRES_USER="$NEON_DATABASE_USER" POSTGRES_PASSWORD="$NEON_DATABASE_PASSWORD" \
  java -jar target/genzpay-backend-0.1.0-SNAPSHOT.jar
```

On first start Flyway applies all migrations (V1 to V21, about 17 s from India); later starts find the schema up to date.

### Checked on 16 December 2026

- All 21 migrations applied and the backend started on Neon.
- 200 wallet payments through the API from a laptop in India: all succeeded, every journal balanced and all postings summed to 0.
- Round trip from India to the Singapore endpoint is about 86 ms, so a payment took a median of 2.5 s from the laptop. The backend must run in the same region as the database: there each of a payment's roughly 30 statements costs about a millisecond.

### Before changing the schema

Test a new migration on a Neon branch of `production` first: create a branch, point `NEON_DATABASE_URL` at its direct endpoint, start the backend once so Flyway runs, check it, then delete the branch.
