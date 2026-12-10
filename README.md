# Bilbo's Marine website

Static site published by Netlify from `public/`.

- Edit page bodies in `src/<page>.html`; the shared header and footer are in `build.py`.
- Run `python3 build.py` to regenerate `public/*.html`, then commit.
- Styles: `public/css/site.css`. Scripts: `public/js/site.js` (pricing, form submit), `public/js/enroll.js` (Vessel Care enrollment).
- Forms (Netlify Forms): `vessel-care-enrollment`, `vessel-care-progress`, `contact`. Form notifications are emailed to the business inbox, where the Bilbo's Marine Command Center picks them up.
- Vessel Care pricing must match the Command Center (Operations → Vessel Care → Tiers).
