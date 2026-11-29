# Buku Kas — Anggaran Rumah Tangga

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/rommya85/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/rommya85/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Entry for the make.fun bounty [Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457).

## What it is

**Buku Kas** is a household budget site for one Indonesian family, September–November
2026 — a ledger book brought to the browser. It runs entirely offline from static files: no
network requests, no account, no server. All data lives in the browser's localStorage
on the device that opens it, kept separately per month.

## What it does

- **Ringkasan (dashboard)** — total income, total spending, and money left this month;
  a donut chart of spending by category; the five budgets closest to their limit;
  the five most recent transactions; a compact savings-goals card.
- **Tujuan (savings goals)** — the money the budget is *for*: Dana Darurat, Pendidikan
  Anak, Liburan Keluarga, DP Motor Baru — each with a progress bar, a target date,
  and a computed "sisihkan RpX/bulan" figure (remaining target divided by months left).
  Deposit money into a goal, add a new goal, or delete one (with confirmation). Goals
  span months and live in the same localStorage store as the months.
- **Pindah bulan** — a month switcher in the header moves between September, October,
  and November 2026. Every view, every total, and every budget follows the month
  on screen; each month keeps its own transactions and budgets, and switching
  months never loses data. Data from the single-month v1 migrates into November
  automatically on first load.
- **Transaksi** — the full ledger: filter by income/expense, by category, or by search
  text; add, edit, and delete any transaction (with a delete confirmation). The
  date picker and every new transaction stay inside the month on screen.
- **Anggaran** — a monthly spending limit per category with a progress bar; categories
  over budget are flagged red; every limit is editable in place.
- **Laporan** — savings rate, average daily spending, biggest category, a bar chart of
  spending per category, the five biggest expenses, and the month's income — plus a
  month-over-month comparison: income, spending, and money left beside last month's,
  with the change in Rupiah and percent.

Seed data is three realistic months for a Jakarta household: September (Rp16.800.000 in,
Rp8.865.000 out), October (Rp17.950.000 in, Rp9.908.000 out), and November
(Rp18.350.000 in, Rp13.455.000 out, Rp4.895.000 left — with Makan di Luar and Hiburan
already over budget, so the over-budget states are real, not staged) — plus four savings
goals totalling Rp24.250.000 saved toward Rp52.000.000 (Dana Darurat 62%, Pendidikan Anak
25%, Liburan Keluarga 40%, DP Motor Baru 90%). Everything is editable; "Kembalikan data
contoh" in the sidebar restores the seed for all three months and all goals.

## Run it

```bash
node serve.ts        # then open http://localhost:8080
```

Or open `app/index.html` directly in a browser. The entry program (`main.ts`, Node 22)
copies `app/` and `screenshots/` to `/output` and writes `dossier.json`.

## Files

- `app/index.html` — the site's structure (five views, hash routing)
- `app/style.css` — the ledger design system (system fonts only, responsive to phones)
- `app/main.js` — state, month navigation, goals, routing, rendering, charts, CRUD, localStorage
- `app/data.js` — seed data: categories, budgets, and transactions for September, October, and November 2026, plus four savings goals
- `screenshots/` — real renders of the site running
- `vendor/makefun-frontend.ts` — vendored make.fun library, unchanged from the kit

## License

MIT — see [LICENSE](LICENSE).
