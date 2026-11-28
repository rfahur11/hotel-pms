# Demo & Client Deployment Runbook (`*.weboz.my.id`)

## Architecture
- **1 Shared PostgreSQL 16 Server**: Each hotel demo uses its own isolated logical database (`hotel_a`, `hotel_b`, ...).
- **1 Isolated Next.js Container per Hotel**: Built from `Dockerfile` (`output: "standalone"`), ~100 MB RAM per instance.
- **Caddy Reverse Proxy**: Routes `hotel-a.weboz.my.id` -> `hotel-a-app:3000` with automatic HTTPS.

## Spin Up a New Hotel Demo (30 Seconds)

1. **Create Database**:
   ```sql
   CREATE DATABASE hotel_a;
   ```

2. **Build Image Once**:
   ```bash
   docker build -t hotel-pms:latest .
   ```

3. **Run Migrations & Branded Seed**:
   ```bash
   DATABASE_URL="postgresql://hotel_user:hotel_pass@postgres:5432/hotel_a" \
   HOTEL_NAME="Hotel A" \
   HOTEL_TAGLINE="Comfort stays in the heart of Bandung." \
   HOTEL_THEME="tropical-resort" \
   npx drizzle-kit migrate && npx tsx src/db/seed.ts
   ```

4. **Start Container**:
   ```bash
   docker run -d --name hotel-a-app --network weboz-net \
     -e DATABASE_URL="postgresql://hotel_user:hotel_pass@postgres:5432/hotel_a" \
     -e AUTH_SECRET="<32-byte-random-hex>" \
     -e PAYMENT_WEBHOOK_SECRET="<webhook-secret>" \
     -e NEXT_PUBLIC_APP_URL="https://hotel-a.weboz.my.id" \
     hotel-pms:latest
   ```

5. **Add Subdomain to Caddyfile & Reload**:
   Copy block from `deploy/Caddyfile.example` and run `caddy reload`.
