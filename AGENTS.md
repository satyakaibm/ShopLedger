# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and body-parser for JSON requests.
- Plain HTML, CSS, and browser JavaScript in `public/`, served by `server.js`.
- Synchronous JSON persistence in `data/db.json`.

## Module map

- `routes/customers.js` lists customers and recent settlements and records Khata payments.
- `routes/orders.js` lists, retrieves, places, and cancels orders.
- `routes/products.js` lists and filters products and lists active coupons.
- `routes/reports.js` serves dashboard and GST reconciliation reports, pricing previews, and admin exports.
- `lib/coupons.js` normalizes and validates coupon codes and calculates discounts.
- `lib/dates.js` formats and normalizes dates and calculates fiscal years.
- `lib/inventory.js` looks up products, checks sellable stock, deducts stock, releases reservations, and summarizes inventory.
- `lib/invoice.js` recalculates invoice figures and renders printable HTML.
- `lib/ledger.js` tracks Khata charges, credit limits, debit reversals, and settlements.
- `lib/orders.js` creates, retrieves, lists, and cancels order records.
- `lib/pricing.js` calculates checkout totals, apportions coupon discounts, and computes GST per line.
- `lib/reports.js` aggregates dashboard figures and compares saved order figures with recalculated invoice figures.
- `lib/store.js` reads and writes the JSON database and maintains the audit log.
- `lib/tax.js` resolves item GST rates and splits GST into CGST and SGST.

## Commands

- Start the app from the repo root with `node server.js` or `npm start`.
- Run tests from the repo root with `node --test`. The repo currently has no test files, and `npm test` is a failing placeholder.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module or modules the ticket covers.
3. Use in-memory data in tests. Never read or write `data/db.json` from tests.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The printable invoice total and GST breakdown do not match what the customer was billed. Checkout saves its calculated figures, while the invoice recalculates them using different GST and coupon rules.

Allowed implementation files are `lib/invoice.js` and, only if truly needed, `lib/tax.js`.
