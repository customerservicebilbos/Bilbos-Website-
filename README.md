# Bilbo's Marine website

Static site published by Netlify from `public/`.

- Edit page bodies in `src/<page>.html`; the shared header and footer are in `build.py`.
- Run `python3 build.py` to regenerate `public/*.html`, then commit.
- Styles: `public/css/site.css`. Scripts: `public/js/site.js` (pricing, form submit), `public/js/enroll.js` (Vessel Care enrollment).
- Forms (Netlify Forms): `vessel-care-enrollment`, `vessel-care-progress`, `contact`. Form notifications are emailed to the business inbox, where the Bilbo's Marine Command Center picks them up.
- Vessel Care pricing must match the Command Center (Operations → Vessel Care → Tiers).

## Submission recovery (netlify/functions/recover-submissions.mjs)
Runs every 10 minutes on Netlify and screens submissions Netlify's spam filter held back (last 7 days).
Those that pass screening are marked as verified, so Netlify emails them and the Command Center processes them
with its normal customer verification. Uncertain ones stay in spam and are listed once in a short report sent
through the contact form. The hidden payload and timing are spam-screening signals, not proof of identity.
Health: a "working" report every Monday and Thursday, a "failing" report twice a day while it can't work
(e.g. expired or revoked token). The Command Center alerts if reports stop for 5 days.
Scope: this site and its six approved forms only; four Netlify API calls only (read site, list forms, list
submissions, mark verified). Requires the Netlify environment variable NETLIFY_API_TOKEN (Functions scope,
secret). The token is never in this repository, the website, logs or reports. RECOVERY_MODE=report = dry run.
