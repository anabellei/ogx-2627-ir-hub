# Connecting the Slot Finder (YOP filter) to this hub

The Slot Finder opens this hub's import page in a new tab with the chosen projects in the address, after the `#`.
The admin signs in if needed, checks the preview and presses Save. No password, key or AIESEC token is shared between the sites.

## What to build in the Slot Finder

1. Global Volunteer (programme 7) works as below. For Global Talent (programme 8), see the last section.
2. Add a checkbox to every slot that fits the dates, plus "Select all shown", and a button: **Add to IR Hub (N)**.
3. When pressed, open the hub in a new tab, directly in the click handler so it isn't blocked as a pop-up:

```js
const HUB = 'http://localhost:3001' // change to the hub's Vercel address once it is online
function sendToHub(picked) { // picked: [{ p: project, s: slot }]
  const rows = picked.map(({ p, s }) => ({
    name: p.title, country: p.country, host: p.hostLc, link: p.url,
    deadline: s.close, start_date: s.start, end_date: s.end, // YYYY-MM-DD
    sdg: p.sdg?.goal, fee: p.projectFee, admin_fee: 3000000, // fee: the host's part only
  }))
  window.open(`${HUB}/admin/programs/import#projects=` + encodeURIComponent(JSON.stringify({ v: 1, rows })), '_blank', 'noopener')
}
```

4. Send one row per slot, at most 200 at a time. Tell the person to send the rest in another go.
5. Never include the AIESEC token or any applicant data.

## What the hub does

- Accepts only these fields: name, country, host, link, deadline, start_date, end_date, weeks, sdg, fee, admin_fee, details_url, accommodation, transportation, meals, status, requirement. Anything else is ignored.
- Treats the same link with the same start and end date as the same project, so sending it twice adds nothing.
- `fee` is the host's project fee alone, in whole rupiah, without our administration fee. Send 0 when there is none.
- Leave `fee` out when it's unknown. With `admin_fee`, a new project is then saved with a project fee of 0 and the preview says so. A fee already saved never changes.

## Global Talent

Same address and same button. Put `side: 'gta'` next to `v: 1`, and the hub opens the GTa import page:

```js
JSON.stringify({ v: 1, side: 'gta', rows })
```

Rows use the same fields, without `sdg`, plus these optional ones:

- `field`: `p.field?.name`, for example Marketing
- `work_type`: `physical`, `partly_remote` or `remote`, as AIESEC sends it
- `host`: the company, `p.org`, or the host LC when there's no company
- `admin_fee`: the GTa administration fee. Leave it out when unknown, and the admin fills it in.
- `salary` and `about` (a short description), as text
