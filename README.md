# Bilbo's Marine website

Static site published by Netlify from `public/`.

- Edit page bodies in `src/<page>.html`; the shared header and footer are in `build.py`.
- Run `python3 build.py` to regenerate `public/*.html`, then commit.
- Styles: `public/css/site.css`. Scripts: `public/js/site.js` (pricing, form submit), `public/js/enroll.js` (Vessel Care enrollment).
- Forms (Netlify Forms): `vessel-care-enrollment`, `vessel-care-progress`, `contact`. Form notifications are emailed to the business inbox, where the Bilbo's Marine Command Center picks them up.
- Vessel Care pricing must match the Command Center (Operations → Vessel Care → Tiers).

## Submission recovery (netlify/functions/recover-submissions.mjs)
Runs every 10 minutes on Netlify. Looks at submissions Netlify's spam filter held back in the last 7 days:
clearly legitimate ones (sent by our page scripts with a matching payload and human timing, or contact
messages with several independent signs of a real local boat customer) are marked as verified, so Netlify
emails them as usual. Uncertain ones stay in spam and are listed once in a short report sent through the
contact form. Spam stays put. Requires the Netlify environment variable NETLIFY_API_TOKEN (Functions scope,
marked secret). Set RECOVERY_MODE=report to log decisions without changing anything.
