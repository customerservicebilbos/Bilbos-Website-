#!/usr/bin/env python3
"""Builds the static site: each src/<page>.html body gets the shared head, header and footer.
Run: python3 build.py   (writes <page>.html next to this file; Netlify publishes this folder as is)."""
import os, re, html
ROOT = os.path.dirname(os.path.abspath(__file__))
PAGES = {
    'index': ("Bilbo's Marine | Vessel Care, Detailing & Bottom Painting, South Florida", "Bilbo's Marine: Vessel Care maintenance memberships, detailing and ceramic coating, and bottom painting and haul-outs from Fort Lauderdale to Jupiter. Your boat. Always taken care of.", ''),
    'vessel-care': ("Vessel Care Membership | Bilbo's Marine", "Professional recurring maintenance washes for your boat. Choose Silver, Gold or Platinum, see your price by length, and pick your first wash date online.", 'vessel-care'),
    'detailing': ("Boat Detailing & Ceramic Coating | Bilbo's Marine", "Professional boat detailing, polishing, oxidation removal, paint correction, gelcoat restoration and ceramic coating at your marina, dock or lift. Fort Lauderdale to Jupiter.", 'detailing'),
    'bottom-painting': ("Bottom Painting & Haul-Outs | Bilbo's Marine", "Antifouling bottom painting, surface preparation, blister repairs and haul-outs with our own trailers and captain service. Fort Lauderdale to Jupiter.", 'bottom-painting'),
    'about': ("Meet Peter Bilbo | Bilbo's Marine", "Bilbo's Marine was founded by Peter Bilbo in Boynton Beach. Vessel Care, detailing and ceramic coating, and bottom painting and haul-outs.", 'about'),
    'contact': ("Contact | Bilbo's Marine", "Call (561) 810-9890 or send a message. Serving boats from Fort Lauderdale to Jupiter.", 'contact'),
    'thanks': ("Thank you | Bilbo's Marine", "We received your message.", ''),
    'terms': ("Vessel Care Membership Terms | Bilbo's Marine", "Membership terms for Bilbo's Marine Vessel Care.", ''),
    'manage': ("Manage My Service | Bilbo's Marine", "Vessel Care members: move a wash, update billing, change your plan or cancel.", ''),
    'cancel': ("Cancel Vessel Care | Bilbo's Marine", "Cancel your Vessel Care membership online. No penalty.", ''),
    'privacy': ("Privacy and Text Messaging | Bilbo's Marine", "How Bilbo's Marine uses your information and service text messages.", ''),
}
NAV = [('vessel-care', 'Vessel Care'), ('detailing', 'Detailing & Ceramic'), ('bottom-painting', 'Bottom Painting'), ('about', 'About'), ('contact', 'Contact')]

def head(title, desc):
    return f'''<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website">
<meta name="theme-color" content="#0B2337">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
</head><body>'''

def header(active):
    links = ''.join(f'<a href="/{k}"{" aria-current=\"page\"" if k == active else ""}>{l}</a>' for k, l in NAV)
    return f'''<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark.png" alt="" width="50" height="50"><img class="wm" src="/assets/wordmark.png" alt="Bilbo's Marine" width="237" height="30"></a>
<button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
<nav>{links}<a class="call" href="tel:+15618109890">(561) 810-9890</a><a class="btn btn-navy" href="/vessel-care#join">Join Vessel Care</a></nav>
</div></header>'''

FOOTER = '''<footer class="ftr"><div class="wrap">
<div class="cols">
<div><a class="logo ft-logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark-white.png" alt="" width="52" height="52"><img class="wm" src="/assets/wordmark-white.png" alt="Bilbo's Marine" width="221" height="28"></a><p>Your boat. Always taken care of.<br>Serving boats from Fort Lauderdale to Jupiter.</p></div>
<div><h4>What we do</h4><ul><li><a href="/vessel-care">Vessel Care membership</a></li><li><a href="/detailing">Detailing &amp; Ceramic Coating</a></li><li><a href="/bottom-painting">Bottom Painting &amp; Haul-Outs</a></li><li><a href="/manage">Manage my service</a></li></ul></div>
<div><h4>Contact</h4><ul><li><a href="tel:+15618109890">(561) 810-9890</a></li><li><a href="mailto:customerservice@bilbosmarine.com">customerservice@bilbosmarine.com</a></li><li>555 W Ocean Ave, Unit 5<br>Boynton Beach, FL 33426</li><li><a href="https://www.facebook.com/bilbosboatdetailing" rel="noopener">Facebook</a></li></ul></div>
</div>
<div class="legal"><span>&copy; <span data-year>2026</span> Bilbo's Marine</span><span><a href="/terms">Membership terms</a> &nbsp;·&nbsp; <a href="/cancel">Cancel membership</a> &nbsp;·&nbsp; <a href="/privacy">Privacy and text messaging</a></span></div>
</div></footer>
<a class="m-cta" href="/vessel-care#pricing" id="mcta">See my monthly pricing</a>'''

def build():
    for name, (title, desc, active) in PAGES.items():
        src = open(os.path.join(ROOT, 'src', name + '.html')).read()
        m = re.search(r'<!--scripts-->(.*)$', src, re.S); scripts = m.group(1) if m else ''; body = src[:m.start()] if m else src
        out = head(title, desc) + header(active) + '<main>' + body + '</main>' + FOOTER + '<script src="/js/site.js"></script>' + scripts + '</body></html>\n'
        open(os.path.join(ROOT, 'public', name + '.html'), 'w').write(out)
    print('built', len(PAGES), 'pages')

if __name__ == '__main__':
    build()
