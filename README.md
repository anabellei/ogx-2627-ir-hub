# IR Hub, AIESEC in BINUS

Public site for Global Volunteer (GV, at `/`) and Global Talent (GTa, at `/gta`): projects or internships, prices, timeline, standards and links. One admin area at `/admin` manages both, with a GV/GTa switch in the menu.

## Run it on your computer
1. `npm install`
2. `npm run dev`, then open http://localhost:3000
3. Open `/admin` to create the first owner account

The local database lives in `.data/`. On first start it is filled from `data/seed.json`, a copy of the Google Sheet taken on 27 December 2026. After that, the site's own database is the source; later changes to the sheet are not picked up.

## Put it on Vercel
1. Import the GitHub repository in Vercel. Before deploying, add an environment variable `SETUP_CODE` with a long random value.
2. In the project's Storage tab, create a Neon Postgres database in Singapore and connect it to the project. This sets `DATABASE_URL`.
3. Redeploy, open `/admin/setup`, and create the owner account with that code.

Accounts and changes made on your computer don't carry over to the live site.

## Roles
- Owner: everything, including accounts
- Editor: programs, countries, prices and page content

## Good to know
- GV and GTa share the design, accounts and admin. Projects, countries, prices and texts are separate (the `product` column).
- GTa started without projects. A GTa country gets its tab, map pin and costs when its first internship is added.
- A volunteer project's fee is the host's part only. Our Rp3.000.000 administration fee is separate and only counted on the Cost page. When pasting a sheet with totals, the import takes it out.
- An on-site or partly remote internship without a fee gets the Rp4.000.000 administration fee. Remote ones need the fee filled in.
- Dates in the filter: a project shows when it both starts and ends inside them.
- A program expires the day after its deadline, in Jakarta time.
- Country tabs and map pins come from the Countries page in the admin.
- Map shapes: Natural Earth (public domain). Country facts: the world-countries project (ODbL license).
- Add many projects at once: Programs, then **Paste from a sheet**. The same link with the same dates counts as the same project.
- Connecting the Slot Finder: see `docs/connect-slot-finder.md`.
- Exchange rates (kurs) are rounded and stored in `data/countries.json`, last updated 27 December 2026.
- `npm test` checks the sorting, expiry, form and price logic.
