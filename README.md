# Plant Visitor Log
**Run on PC:** double-click `start.bat` (needs Node.js LTS). Opens http://localhost:3000. Demo logins: superadmin / gm / incharge1 / admin1, password from `SEED_PASSWORD` in `.env`.
**Deploy on Vercel (free):** 1) Create a free DB at turso.tech, run `turso db create plantlog`, `turso db show plantlog --url`, `turso db tokens create plantlog`. 2) Push this folder to GitHub, import it in Vercel. 3) Add env vars: DATABASE_URL, DATABASE_AUTH_TOKEN, AUTH_SECRET, SEED_PASSWORD, COMPANY_NAME. 4) Deploy. Tables and demo users are created on first login.
**Roles:** superadmin (everything), gm (all plants, acknowledge, reports), incharge (own plant: add, mark out, reports), admin (assigned and self-created plants: add plants and visits, mark out, delete, reports).
