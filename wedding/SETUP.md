# Wedding site setup

The site is plain HTML/CSS/JS served by GitHub Pages at `www.camillemoore.org/wedding/`. Two things need hooking up:

1. **The RSVP form**: a Google Form embedded on `rsvp.html`.
2. **The character database**: a tiny Cloudflare Worker + D1 database that stores everyone's pixel characters and their speech-bubble lines.

Until both are set up, the site still works: the RSVP page shows a "coming soon" box and the creator saves characters only in that visitor's browser (demo mode). The home page shows the couple plus some placeholder guests (`DEMO_GUESTS` in `js/config.js`) until real guests arrive.

All settings live in **`js/config.js`**.

```
wedding/
  index.html  travel.html  things-to-do.html  rsvp.html
  css/style.css
  js/config.js            <- edit me
  js/sprite/*.js          the character art engine
  js/sim.js               the clubhouse simulation
  js/creator.js           the character creator
  js/api.js  js/site.js
  worker/                 the Cloudflare Worker (not served by GitHub Pages)
```

---

## 1. Google Form RSVP

### Build the form

1. Go to <https://forms.google.com> and click **Blank form**.
2. Give it a title (e.g. "Stewart & Camille RSVP") and add your questions. Some ideas:
   - Full name (Short answer, required)
   - Email (Short answer, or use **Settings → Responses → Collect email addresses**)
   - Will you be there? (Multiple choice: Joyfully accept / Regretfully decline)
   - Which events? (Checkboxes: Friday welcome drinks / Saturday wedding / Sunday brunch)
   - Plus-one name (Short answer)
   - Meal choice, one per person (Multiple choice)
   - Dietary restrictions or allergies (Paragraph)
   - Kids attending? How many? (Short answer with number validation)
   - Song that will get you on the dance floor (Short answer)
   - Advice or a note for the couple (Paragraph)
3. **Lots of questions per guest?** Split them into sections so it doesn't feel endless: click the **Add section** icon (two stacked rectangles) in the floating toolbar. You can also send people down different paths. For example, on the "Will you be there?" question, click **⋮ → Go to section based on answer** so "decline" skips straight to the end.
4. Optional: **Settings → Responses → Allow response editing** lets guests change their answers later.
5. Optional: in the **Responses** tab, click **Link to Sheets** to collect everything in a Google Sheet.

### Embed it

1. In the form editor click **Send** (top right).
2. Click the **`< >`** (embed HTML) tab.
3. You'll see something like:
   ```html
   <iframe src="https://docs.google.com/forms/d/e/1FAIpQLSc.../viewform?embedded=true" width="640" height="2345" frameborder="0" ...>
   ```
4. Copy **only the `src` URL** (everything between the quotes after `src=`) into `js/config.js`:
   ```js
   FORM_EMBED_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSc.../viewform?embedded=true',
   FORM_HEIGHT: 2345,   // use the height Google suggests
   ```
5. If the form has an inner scrollbar on the RSVP page, increase `FORM_HEIGHT`. With sections, each page of the form has a different height, so pick the tallest one, plus a bit.
6. Commit and push. GitHub Pages updates in a minute or two.

When a guest submits, Google reloads the iframe, and the page notices this. It then throws confetti and points the guest to the character creator.

---

## 2. Character database (Cloudflare Workers + D1)

This stores only the characters: a name, the look (a short list of integers like `[1,5,2,0,…]`, since all the artwork lives in this repo) and the speech-bubble lines. Emails are **not** stored. Only a salted SHA-256 hash is kept, so the email works purely as a "password" for editing. The free Cloudflare plan is far more than enough.

You need [Node.js](https://nodejs.org) 18+ and a free [Cloudflare account](https://dash.cloudflare.com/sign-up).

### Step by step

Run everything from the `wedding/worker/` folder:

```sh
cd wedding/worker
```

1. **Log in to Cloudflare** (this opens a browser window):
   ```sh
   npx wrangler login
   ```

2. **Create the database:**
   ```sh
   npx wrangler d1 create wedding-guests
   ```
   This prints a block including `database_id = "xxxxxxxx-xxxx-…"`. Copy that id into `wrangler.toml`, replacing `REPLACE_ME`.

3. **Create the table:**
   ```sh
   npx wrangler d1 execute wedding-guests --remote --file=schema.sql
   ```

4. **Add two secrets.** Each command prompts you to paste a value. Use long random strings, e.g. from `openssl rand -hex 24`.
   ```sh
   npx wrangler secret put EMAIL_SALT     # mixed into the email hash. Set it once and never change it, or old emails stop matching
   npx wrangler secret put ADMIN_TOKEN    # lets you hide characters (see below)
   ```

5. **Check the allowed origins** in `wrangler.toml`. `ALLOWED_ORIGINS` must include the address people visit the site at (it already has `https://www.camillemoore.org` and `https://camillemoore.org`).

6. **Deploy:**
   ```sh
   npx wrangler deploy
   ```
   It prints your Worker's URL, e.g. `https://wedding-guests.<your-subdomain>.workers.dev`.

7. **Test it:** open `https://wedding-guests.<your-subdomain>.workers.dev/api/guests` in a browser. You should see `{"guests":[]}`.

8. **Point the site at it.** In `js/config.js`:
   ```js
   API_BASE: 'https://wedding-guests.<your-subdomain>.workers.dev',
   ```
   Commit and push. Now characters saved on the RSVP page appear for everyone on the home page. The placeholder demo guests disappear as soon as the first real guest saves.

### Day-to-day

- **Guests edit their character** by typing the same email on the RSVP page and clicking **Load my character**.
- **Plus-ones**: each email can save up to two characters (the "+ Add my plus-one" tab).
- **See everyone** (including hidden):
  ```sh
  curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" https://wedding-guests.<sub>.workers.dev/api/admin/characters
  ```
- **Hide a character** (e.g. a typo, or something silly) by its `id`:
  ```sh
  curl -X POST -H "Authorization: Bearer YOUR_ADMIN_TOKEN" -H "Content-Type: application/json" \
       -d '{"id": 12, "hidden": true}' https://wedding-guests.<sub>.workers.dev/api/admin/hide
  ```
  Send `"hidden": false` to bring it back.
- **Back up the data**: `npx wrangler d1 export wedding-guests --remote --output=backup.sql`
- **Look at the raw table**: `npx wrangler d1 execute wedding-guests --remote --command="SELECT id, name, lines FROM characters"`

### Things to know

- **Editing is protected by the email only.** Anyone who knows a guest's email could edit that guest's character. For a wedding site that's a reasonable trade-off (the stakes are a pixel hat), but don't put anything private in the speech bubbles. If it becomes a problem, hide the character and ask the guest to re-save.
- **Spam**: the API checks every field (names ≤ 24 characters, ≤ 8 lines of ≤ 140 characters, integer-only looks) and only accepts requests from your site's origin in browsers. If you ever see junk, add a Cloudflare rate-limiting rule for `/api/party` (Dashboard → your domain or Worker → Security → WAF → Rate limiting rules), and hide the junk rows.
- **Adding new costumes later**: append new options to the end of a list in `js/sprite/*.js`. Never reorder or delete options, because saved characters store each choice by its position in the list. New *categories* must be appended to the end of `S.KEYS` in `js/sprite/render.js`.

---

## 3. Personalizing

- **The couple's characters**: open the RSVP page, build your look, click **Copy look code**, and paste the result over the `look: {…}` of `Stewart` or `Camille` in `HOSTS` in `js/config.js`. Change their `lines` too.
- **Text**: everything with *Lorem ipsum* or *TBA* in `index.html`, `travel.html`, `things-to-do.html` and `rsvp.html` is waiting for real details (schedule, hotels, address, RSVP deadline, dress code, registry).
- **Date**: `DATE` in `js/config.js` drives the countdown.

## Previewing locally

```sh
cd wedding
python3 -m http.server 8765
# open http://localhost:8765
```
`http://localhost:8765` is already in `ALLOWED_ORIGINS`, so a local preview can use the live Worker too.
