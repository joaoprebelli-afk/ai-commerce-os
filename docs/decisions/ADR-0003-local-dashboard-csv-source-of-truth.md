# ADR-0003: Local dashboard with CSV source of truth

## Status

Accepted

## Date

2026-08-27

## Context

The business needs a visual localhost dashboard for two operators. The Git repository remains the source of truth, and business data should be persisted in repository files.

The first critical workflow is:

Add Product -> Save -> CSV Updated -> Refresh Dashboard -> Product Appears

## Decision

Build a local React/Vite interface with a local Express API.

The API reads and writes the existing CSV files through repository classes. UI components do not parse CSV directly.

Git status can be displayed as read-only information. Commit and push actions are intentionally not automated in this phase.

## Consequences

- No remote backend, auth, cloud database or deployment is required.
- CSV files remain the source of truth.
- The data access layer can later be replaced by SQLite or another storage without rewriting the whole UI.
- `products.csv` now includes `brand` and `review_count` because the product UI requires them.
