# Local Dashboard

## Purpose

The dashboard is the first operational interface for the business.

It runs on localhost and uses repository CSV files as the source of truth.

## How to start

Install dependencies once:

```bash
npm install
```

Run local development mode:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

Production-like local mode:

```bash
npm run build
npm start
```

Open:

```text
http://127.0.0.1:8787
```

## How to stop

Use `Ctrl+C` in the terminal running the dashboard.

## Architecture

```text
UI
-> React/Vite app
-> Express localhost API
-> repository/data access layer
-> CSV files in data/
```

CSV parsing and writing live in `server/repositories/`.

UI components must call API endpoints. They should not parse CSV directly.

## Persistence

Business data is persisted in repository files.

Current source of truth:

```text
data/*.csv
```

The dashboard must not duplicate business data in localStorage, IndexedDB or a remote database.

## Add product

1. Open `Products`.
2. Click `Add Product`.
3. Fill product information from Shopee or another platform.
4. Click `Save`.
5. The API generates `product_id`.
6. The API sets `discovered_date`.
7. The API sets initial lifecycle/status to `DISCOVERED`.
8. The API writes the product to `data/products.csv`.
9. The API records the initial lifecycle event in `data/product_lifecycle_events.csv`.

## Edit product

Product edits update the existing stable `product_id` row in `data/products.csv`.

Names are never used as primary keys.

## Lifecycle change

Changing product status updates the current product row and appends an event to:

```text
data/product_lifecycle_events.csv
```

History should not be overwritten.

## Git sync

The dashboard currently shows Git status as read-only information.

Commit and push remain manual.

Recommended workflow:

```bash
git pull
npm run dev
git status
git diff
git add .
git commit -m "Update operating data"
git push
```

## Collaboration

Do not edit the same CSV on two computers at the same time without syncing.

If Git reports a conflict, do not resolve it silently. Stop, inspect the conflict, decide which rows to keep, then commit the resolved file.

## Current limitations

- No authentication.
- No remote backend.
- No cloud database.
- No automatic Git commit or push.
- No Shopee API integration.
- No scraping.
- No automatic publishing.
- Product management is the most complete workflow.
- Other modules are read-oriented foundations for the next phase.
