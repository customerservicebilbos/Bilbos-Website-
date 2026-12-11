#!/usr/bin/env python3
"""Builds the static site: each src/<page>.html body gets the shared head, header and footer.
Run: python3 build.py   (writes <page>.html next to this file; Netlify publishes this folder as is)."""
import os, re, html, json
ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://bilbosmarine.com'
PHOTOS = os.path.join(ROOT, 'public', 'assets', 'photos')
BIZ = {"@context": "https://schema.org", "@type": "LocalBusiness", "name": "Bilbo's Marine", "url": SITE, "telephone": "+1-561-810-9890",
       "email": "customerservice@bilbosmarine.com", "logo": SITE + "/assets/mark.png",
       "address": {"@type": "PostalAddress", "streetAddress": "555 W Ocean Ave, Unit 5", "addressLocality": "Boynton Beach", "addressRegion": "FL", "postalCode": "33426", "addressCountry": "US"},
       "areaServed": ["Broward County, FL", "Palm Beach County, FL"], "sameAs": ["https://www.facebook.com/bilbosboatdetailing"],
       "description": "Vessel Care boat maintenance memberships, boat detailing and ceramic coating, and bottom painting and haul-outs from Fort Lauderdale to Jupiter."}
PAGES = {
    'index': ("Boat Maintenance Membership, Palm Beach & Broward | Bilbo's Marine", "Bilbo's Marine: Vessel Care maintenance memberships, detailing and ceramic coating, and bottom painting and haul-outs from Fort Lauderdale to Jupiter. Your boat. Always taken care of.", ''),
    'vessel-care': ("Vessel Care Boat Wash Membership, South Florida | Bilbo's Marine", "Recurring professional boat washes at your marina, dock or lift from Fort Lauderdale to Jupiter. See your monthly price by length and join online. Month to month.", 'vessel-care'),
    'detailing': ("Boat Detailing & Ceramic Coating, Palm Beach & Broward | Bilbo's Marine", "Professional boat detailing, polishing, oxidation removal, paint correction, gelcoat restoration and ceramic coating at your marina, dock or lift. Fort Lauderdale to Jupiter.", 'detailing'),
    'bottom-painting': ("Boat Bottom Painting & Haul-Outs, South Florida | Bilbo's Marine", "Antifouling bottom painting, surface preparation, blister repairs and haul-outs with our own trailers and captain service. Fort Lauderdale to Jupiter.", 'bottom-painting'),
    'about': ("Meet Peter Bilbo | Bilbo's Marine", "Bilbo's Marine was founded by Peter Bilbo in Boynton Beach. Vessel Care, detailing and ceramic coating, and bottom painting and haul-outs.", 'about'),
    'contact': ("Contact | Bilbo's Marine", "Call (561) 810-9890 or send a message. Serving boats from Fort Lauderdale to Jupiter.", 'contact'),
    'thanks': ("Thank you | Bilbo's Marine", "We received your message.", ''),
    'terms': ("Vessel Care Membership Terms | Bilbo's Marine", "Membership terms for Bilbo's Marine Vessel Care.", ''),
    'manage': ("Manage My Service | Bilbo's Marine", "Vessel Care members: move a wash, update billing, change your plan or cancel.", ''),
    'cancel': ("Cancel Vessel Care | Bilbo's Marine", "Cancel your Vessel Care membership online. No penalty.", ''),
    'privacy': ("Privacy and Text Messaging | Bilbo's Marine", "How Bilbo's Marine uses your information and service text messages.", ''),
}
NAV = [('vessel-care', 'Vessel Care', ''), ('detailing', 'Detailing &amp; Ceramic Coating', 'Detailing &amp; Ceramic'), ('bottom-painting', 'Bottom Painting &amp; Haul-Outs', 'Bottom Painting'), ('about', 'About', ''), ('contact', 'Contact', '')]

def photo(slot, alt):
    # real photos only: assets/photos/<slot>.jpg (or .webp). Nothing is shown until Bryce provides one.
    for ext in ('webp', 'jpg', 'jpeg'):
        if os.path.exists(os.path.join(PHOTOS, slot + '.' + ext)):
            return f'<img class="ph" src="/assets/photos/{slot}.{ext}" alt="{html.escape(alt)}" fetchpriority="{"high" if slot == "hero" else "auto"}" loading="{"eager" if slot == "hero" else "lazy"}" decoding="async">'
    return ''
def has_photo(slot): return any(os.path.exists(os.path.join(PHOTOS, slot + '.' + e)) for e in ('webp', 'jpg', 'jpeg'))
def reviews():
    # verified reviews only: src/data/reviews.json = [{"text", "name", "source", "url"}] copied from Google or Facebook. No file, no section.
    f = os.path.join(ROOT, 'src', 'data', 'reviews.json'); work = sorted(x for x in os.listdir(PHOTOS) if x.startswith('work-')) if os.path.isdir(PHOTOS) else []
    rv = json.load(open(f)) if os.path.exists(f) else []
    if not rv and not work: return ''
    out = '<section class="band"><div class="wrap"><span class="kicker">Our work</span><h2>Real boats. Real reviews.</h2>'
    if work: out += '<div class="gallery">' + ''.join(f'<img src="/assets/photos/{w}" alt="Boat maintained by Bilbo\'s Marine" loading="lazy" decoding="async">' for w in work[:6]) + '</div>'
    if rv: out += '<div class="reviews">' + ''.join(f'<figure><blockquote>{html.escape(r["text"])}</blockquote><figcaption>{html.escape(r["name"])} · <a href="{html.escape(r.get("url", "#"))}" rel="noopener">{html.escape(r.get("source", "Google review"))}</a></figcaption></figure>' for r in rv[:6]) + '</div>'
    return out + '</div></section>'
def fill(body):
    body = re.sub(r'\{\{photo:([\w-]+):has\}\}', lambda m: ' has-photo' if has_photo(m.group(1)) else '', body)
    body = re.sub(r'\{\{photo:([\w-]+):([^}]*)\}\}', lambda m: photo(m.group(1), m.group(2)), body)
    return body.replace('{{reviews}}', reviews())

def head(title, desc, name='index'):
    url = SITE + ('/' if name == 'index' else '/' + name)
    return f'''<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:site_name" content="Bilbo's Marine">
<meta name="theme-color" content="#0B2337">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
''' + (f'<script type="application/ld+json">{json.dumps(BIZ)}</script>' if name == 'index' else '') + '''
</head><body>'''

def header(active):
    links = ''.join(f'<a href="/{k}"{" aria-current=\"page\"" if k == active else ""}>' + (f'<span class="nl">{l}</span><span class="ns" aria-hidden="true">{sh}</span>' if sh else l) + '</a>' for k, l, sh in NAV)
    return f'''<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark.png" alt="" width="50" height="50"><img class="wm" src="/assets/wordmark.png" alt="Bilbo's Marine" width="237" height="30"></a>
<button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
<nav>{links}<a class="mm" href="/manage">Manage my service</a><a class="btn btn-navy" href="/vessel-care#join">Join Vessel Care</a></nav>
</div></header>'''

FOOTER = '''<footer class="ftr"><div class="wrap">
<div class="cols">
<div><a class="logo ft-logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark-white.png" alt="" width="52" height="52"><img class="wm" src="/assets/wordmark-white.png" alt="Bilbo's Marine" width="221" height="28"></a><p>Your boat. Always taken care of.<br>Serving boats from Fort Lauderdale to Jupiter.</p></div>
<div><h4>What we do</h4><ul><li><a href="/vessel-care">Vessel Care membership</a></li><li><a href="/detailing">Detailing &amp; Ceramic Coating</a></li><li><a href="/bottom-painting">Bottom Painting &amp; Haul-Outs</a></li><li><a href="/manage">Manage my service</a></li></ul></div>
<div><h4>Contact</h4><ul><li><a href="tel:+15618109890">(561) 810-9890</a></li><li><a href="mailto:customerservice@bilbosmarine.com">customerservice@bilbosmarine.com</a></li><li>555 W Ocean Ave, Unit 5<br>Boynton Beach, FL 33426</li><li><a href="https://www.facebook.com/bilbosboatdetailing" rel="noopener">Facebook</a></li></ul></div>
</div>
<div class="legal"><span>&copy; <span data-year>2026</span> Bilbo's Marine</span><span><a href="/terms">Membership terms</a> &nbsp;·&nbsp; <a href="/cancel">Cancel membership</a> &nbsp;·&nbsp; <a href="/privacy">Privacy and text messaging</a></span></div>
</div></footer>
<a class="m-cta" href="/vessel-care#join" id="mcta">See my monthly pricing</a>'''

def build():
    for name, (title, desc, active) in PAGES.items():
        src = open(os.path.join(ROOT, 'src', name + '.html')).read()
        m = re.search(r'<!--scripts-->(.*)$', src, re.S); scripts = m.group(1) if m else ''; body = src[:m.start()] if m else src
        out = head(title, desc, name) + header(active) + '<main>' + fill(body) + '</main>' + FOOTER + '<script src="/js/site.js"></script>' + scripts + '</body></html>\n'
        open(os.path.join(ROOT, 'public', name + '.html'), 'w').write(out)
    urls = [n for n in PAGES if n not in ('thanks',)]
    open(os.path.join(ROOT, 'public', 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{"/" if n == "index" else "/" + n}</loc></url>' for n in urls) + '</urlset>\n')
    open(os.path.join(ROOT, 'public', 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /thanks\nSitemap: {SITE}/sitemap.xml\n')
    print('built', len(PAGES), 'pages')

if __name__ == '__main__':
    build()
