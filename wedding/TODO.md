# Wedding site: things to do

A checklist of what's left. The step-by-step details are in [SETUP.md](SETUP.md).

## 1. Hook up the RSVP form (SETUP.md §1)
- [ ] Build the Google Form at <https://forms.google.com>. Use sections so the long question list is split into pages.
- [ ] Go to **Send → `< >`**, copy only the `src` URL, and paste it into `FORM_EMBED_URL` in `js/config.js`.
- [ ] Set `FORM_HEIGHT` to the height Google suggests, and increase it if the form scrolls inside its box.
- [ ] Optional: link the responses to a Google Sheet.

## 2. Set up the character database (SETUP.md §2)
Run these from `wedding/worker/`. You'll need Node 18+ and a free Cloudflare account.
- [ ] `npx wrangler login`
- [ ] `npx wrangler d1 create wedding-guests`, then paste the printed `database_id` into `wrangler.toml`
- [ ] `npx wrangler d1 execute wedding-guests --remote --file=schema.sql`
- [ ] `npx wrangler secret put EMAIL_SALT`. Use a long random string, e.g. from `openssl rand -hex 24`, and never change it.
- [ ] `npx wrangler secret put ADMIN_TOKEN`. Use another long random string and keep it somewhere safe.
- [ ] `npx wrangler deploy`
- [ ] Open `https://wedding-guests.<subdomain>.workers.dev/api/guests` and check that it shows `{"guests":[]}`.
- [ ] Put that Worker URL into `API_BASE` in `js/config.js`.

## 3. Personalize
- [ ] Make your own characters on the RSVP page, click **Copy look code**, and paste each one into `HOSTS` in `js/config.js`. Change your lines there too.
- [ ] Replace the *lorem ipsum* and *TBA* text:
  - [ ] Our story and photo (`index.html`)
  - [ ] Schedule times and locations (`index.html`)
  - [ ] FAQ: RSVP deadline, dress code, kids, registry (`index.html`)
  - [ ] Hotels and room blocks with "Book now" links (`travel.html`)
  - [ ] Venue street address (`travel.html`)
  - [ ] Food and drink picks (`things-to-do.html`)
  - [ ] RSVP deadline (`rsvp.html`)
- [ ] Check the ceremony time in `DATE` in `js/config.js`. It drives the countdown.

## 4. Check and publish
- [ ] Preview locally: run `cd wedding && python3 -m http.server 8765`, then open <http://localhost:8765>.
- [ ] Click through every page on desktop and on a phone. Make a test character, then reload it with the same email.
- [ ] Commit and push. GitHub Pages updates `www.camillemoore.org/wedding/` within a few minutes.
- [ ] Delete your test character using the admin `hide` command in SETUP.md.

## Later
- [ ] Back up the guest data now and then with `npx wrangler d1 export wedding-guests --remote --output=backup.sql`.
- [ ] If spam ever shows up, add a Cloudflare rate-limit rule for `/api/party`.
- [ ] When adding new costumes, only **append** to the option lists. Never reorder them, or saved characters will change.
