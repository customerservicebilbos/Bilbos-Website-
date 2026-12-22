#!/usr/bin/env python3
"""Builds the static site: each src/<page>.html body gets the shared head, header and footer.
Run: python3 build.py   (writes <page>.html next to this file; Netlify publishes this folder as is)."""
import os, re, html, json, sys, urllib.request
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
    'detailing': ("Boat Detailing & Ceramic Coating, Palm Beach & Broward | Bilbo's Marine", "Clean & Protect, Correct & Protect and Restore & Protect detailing for the hull, topside or full vessel, and ceramic coating. At your marina, dock or lift, Fort Lauderdale to Jupiter.", 'detailing'),
    'bottom-painting': ("Boat Bottom Painting & Haul-Outs, South Florida | Bilbo's Marine", "Antifouling bottom painting, surface preparation, blister repairs and haul-outs with our own trailers and captain service. Fort Lauderdale to Jupiter.", 'bottom-painting'),
    'about': ("Meet Peter Bilbo | Bilbo's Marine", "Bilbo's Marine was founded by Peter Bilbo in Boynton Beach. Vessel Care, detailing and ceramic coating, and bottom painting and haul-outs.", 'about'),
    'contact': ("Contact | Bilbo's Marine", "Call (561) 810-9890 or send a message. Serving boats from Fort Lauderdale to Jupiter.", 'contact'),
    'thanks': ("Thank you | Bilbo's Marine", "We received your message.", ''),
    'terms': ("Vessel Care Membership Terms | Bilbo's Marine", "Membership terms for Bilbo's Marine Vessel Care.", ''),
    'terms-2026-12e': ("Vessel Care Membership Terms (VC-TERMS-2026-12E) | Bilbo's Marine", "Earlier Vessel Care membership terms, kept on record for members who accepted them.", ''),
    'terms-2026-12d': ("Vessel Care Membership Terms (VC-TERMS-2026-12D) | Bilbo's Marine", "Earlier Vessel Care membership terms, kept on record for members who accepted them.", ''),
    'terms-2026-12c': ("Vessel Care Membership Terms (VC-TERMS-2026-12C) | Bilbo's Marine", "Earlier Vessel Care membership terms, kept on record for members who accepted them.", ''),
    'terms-2026-12b': ("Vessel Care Membership Terms (VC-TERMS-2026-12B) | Bilbo's Marine", "Earlier Vessel Care membership terms, kept on record for members who accepted them.", ''),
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
    # verified reviews only: src/data/reviews.json, copied word for word from Google (first name and last initial, month, 5 stars). No file, no section.
    f = os.path.join(ROOT, 'src', 'data', 'reviews.json')
    rv = json.load(open(f)) if os.path.exists(f) else []
    if not rv: return ''
    star = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" fill="currentColor"/></svg>'
    stars = lambda n: '<span class="rv-stars" aria-label="' + str(n) + ' out of 5 stars">' + star * n + '</span>'
    feat = next((r for r in rv if r.get('featured')), rv[0])
    cards = ''.join(f'<figure class="rv-card">{stars(r.get("stars", 5))}<blockquote>{html.escape(r["text"])}</blockquote><figcaption><b>{html.escape(r["name"])}</b><span>{html.escape(r.get("source", "Google review"))}</span></figcaption></figure>' for r in rv if r is not feat)
    return (f'''<section class="band rv-band" id="reviews"><div class="wrap">
<span class="kicker">Reviews</span><h2>Boat owners say it <span>best.</span></h2>
<div class="rv-top"><figure class="rv-feat">{stars(feat.get("stars", 5))}<blockquote>{html.escape(feat["text"])}</blockquote><figcaption><b>{html.escape(feat["name"])}</b><span>{html.escape(feat.get("source", "Google review"))}</span></figcaption></figure>
<div class="rv-sum"><b class="rv-n">★★★★★</b><span>What boat owners say on Google</span><div class="rv-nav"><button type="button" class="rv-btn" data-rv="-1" aria-label="Previous reviews">←</button><button type="button" class="rv-btn" data-rv="1" aria-label="More reviews">→</button></div></div></div>
<div class="rv-strip" tabindex="0" aria-label="More reviews">{cards}</div>
</div></section>
<script>document.querySelectorAll('[data-rv]').forEach(function (b) {{ b.addEventListener('click', function () {{ var s = document.querySelector('.rv-strip'); s.scrollBy({{ left: (s.clientWidth * .8) * +b.dataset.rv, behavior: 'smooth' }}); }}); }});</script>''')
def before_after():
    # real before/after pairs only: assets/photos/ba-<name>-before.jpg and ba-<name>-after.jpg of the same boat. No pairs, no section.
    if not os.path.isdir(PHOTOS): return ''
    names = sorted({f[3:].rsplit('-', 1)[0] for f in os.listdir(PHOTOS) if f.startswith('ba-') and f.rsplit('.', 1)[0].endswith('-before')})
    pairs = []
    for n in names:
        b = next((f for f in os.listdir(PHOTOS) if f.startswith(f'ba-{n}-before.')), None); a = next((f for f in os.listdir(PHOTOS) if f.startswith(f'ba-{n}-after.')), None)
        if b and a: pairs.append((b, a))
    if not pairs: return ''
    out = '<section class="band" style="padding-top:0"><div class="wrap"><span class="kicker">Before and after</span><h2>Our work, on real boats.</h2>'
    for b, a in pairs[:4]: out += f'<div class="ba"><figure><img src="/assets/photos/{b}" alt="Before detailing" loading="lazy" decoding="async"><figcaption>Before</figcaption></figure><figure><img src="/assets/photos/{a}" alt="After detailing" loading="lazy" decoding="async"><figcaption>After</figcaption></figure></div>'
    return out + '</div></section>'
def length_ctl(m):
    # {{length:id:name:min:max:help}} → the shared boat-length control (big number, − / +, optional slider). The <input> keeps its id and name.
    iid, name, lo, hi, helptext = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
    nm = f' name="{name}"' if name else ''
    return f'''<div class="lenctl" data-min="{lo}" data-max="{hi}">
  <label class="lc-q" for="{iid}">How long is your boat?</label>
  <p class="lc-help" id="{iid}-help">{helptext}</p>
  <div class="lc-row">
    <button type="button" class="lc-btn" data-d="-1" aria-label="One foot shorter" aria-controls="{iid}">&minus;</button>
    <div class="lc-num"><input id="{iid}"{nm} type="number" inputmode="numeric" pattern="[0-9]*" min="{lo}" max="{hi}" step="1" placeholder="&ndash;" autocomplete="off" aria-describedby="{iid}-help"><span aria-hidden="true">feet</span></div>
    <button type="button" class="lc-btn" data-d="1" aria-label="One foot longer" aria-controls="{iid}">+</button>
  </div>
  <input type="range" class="lc-range" min="{lo}" max="{hi}" step="1" value="30" aria-label="Boat length in feet" tabindex="-1">
  <p class="lc-tip">Type the length, use + and &minus;, or slide. Measure from bow to stern; your best estimate is fine.</p>
</div>'''

PAYOFF = """<section class="band payoff" id="payoff"><div class="wrap">
<span class="kicker">Member benefits</span><h2>Membership pays off.</h2>
<p class="lead">Every new member's first month is free. After that, members pay less per wash than a one-time wash and save on detailing. Pay for six months or the year and you save more: Gold yearly is our best value.</p>
<div class="po-grid">
<div class="po"><b class="po-big">1 month free</b><h3>Your first month</h3><p>Two months of boat care, pay for one. Your first payment covers your second month.</p><p class="po-who">Every new member, every plan</p></div>
<div class="po"><b class="po-big">50% off</b><h3>Referral rewards</h3><p>Refer a friend and get a credit of half a month, up to $200, once they've been a paying member for 60 days. They get their first month free and skip the waitlist.</p><p class="po-who">All members</p></div>
<div class="po"><b class="po-big">Up to 40%</b><h3>Preferred wash pricing</h3><p>$8, $7 or $6 per foot per wash, against $10 for a one-time Classic wash.</p><p class="po-who">Every plan, any billing</p></div>
<div class="po"><b class="po-big">Up to 13 months</b><h3>Pay up front</h3><p>One payment for six months (7 months of care) or the year (13 months of care). Six months: Gold saves 8%, Silver 5%. A year: Gold 15%, Silver 10%.</p><p class="po-who">Silver and Gold</p></div>
<div class="po po-gold"><b class="po-big">Up to 10%</b><h3>Off eligible detailing</h3><p>Clean &amp; Protect, Correct &amp; Protect or Restore &amp; Protect: 5% for every member (monthly members after 60 days, prepaid right away), 7.5% with Silver yearly, 10% with Gold yearly.</p><p class="po-who">All members</p></div>
<div class="po po-gold"><b class="po-big">Up to 7.5%</b><h3>Off ceramic coating</h3><p>Lock in the finish: 7.5% off with Gold, 5% with Silver.</p><p class="po-who">Yearly members</p></div>
</div>
<p class="fine">Detailing and ceramic coating savings apply to eligible services for active members in good standing; prepaid members save right away, monthly members after 60 days of paid membership. Ceramic coating savings are for yearly members. Referral rewards apply after your friend's second payment, up to $200 each. They don't apply to subcontractor services, hauling, parts or specialty work, and can't be combined with other promotions. See the <a href="/terms">membership terms</a>.</p>
</div></section>"""
CARE = """<section class="band care" id="customer-care"><div class="wrap care-wrap">
<div class="care-copy">
<span class="kicker">Customer Care</span><h2>Exceptional care. Effortless communication.</h2>
<p class="lead">Managing your boat's maintenance has never been easier. Whether you need to reschedule a wash, make a special request or check on an upcoming service, our dedicated Customer Care line is just a text away.</p>
<ul class="care-list">
<li><b>Manage upcoming appointments</b></li><li><b>Request scheduling changes</b></li><li><b>Share special cleaning requests</b></li><li><b>Get a reminder before each wash</b></li><li><b>Get a note when your wash is done</b></li><li><b>Ask questions about your membership</b></li><li><b>Talk directly with Bilbo's Marine</b></li>
</ul>
<div class="care-line"><span class="care-l">Customer Care line</span><a class="care-num" href="sms:+17283006612">(728) 300-6612</a>
<div class="care-btns"><a class="btn btn-navy" href="sms:+17283006612">Text Customer Care</a><a class="btn btn-ghost-dark" href="tel:+17283006612">Call</a><a class="btn btn-ghost-dark" href="/bilbos-marine-customer-care.vcf" download>Save our number</a></div>
<p class="care-note">No app, no account and no password. Just text us like you would a friend, and we'll get back to you.</p></div>
</div>
<figure class="care-phone" aria-label="Example text conversation with Customer Care">
<figcaption>Example conversation</figcaption>
<div class="cp-head"><span class="cp-av" aria-hidden="true">B</span><span><b>Bilbo's Marine Customer Care</b><small>(728) 300-6612</small></span></div>
<div class="cp-body">
<p class="cp-in">Hey Sarah, we'll be out tomorrow to take care of your Grady-White as part of your Vessel Care membership. If there's anything you'd like us to pay extra attention to, just let us know!</p>
<p class="cp-out">Hi! Could we move it? We're taking the boat out tomorrow.</p>
<p class="cp-in">Of course! We can come Friday or Monday. Which works better for you?</p>
<p class="cp-out">Friday please. And could you give the cockpit cushions some extra attention?</p>
<p class="cp-in">Perfect, we've moved your Vessel Care wash to Friday and noted the cushions. Everything is taken care of on our end, and we'll send you a reminder before your appointment.</p>
<p class="cp-out">Amazing, thank you!</p>
</div></figure>
</div></section>"""
def fill(body):
    body = re.sub(r'\{\{length:([\w-]+):([\w-]*):(\d+):(\d+):([^}]*)\}\}', length_ctl, body)
    body = re.sub(r'\{\{photo:([\w-]+):has\}\}', lambda m: ' has-photo' if has_photo(m.group(1)) else '', body)
    body = re.sub(r'\{\{photo:([\w-]+):([^}]*)\}\}', lambda m: photo(m.group(1), m.group(2)), body)
    body = body.replace('{{payoff}}', PAYOFF).replace('{{care}}', CARE)
    return body.replace('{{reviews}}', reviews()).replace('{{beforeafter}}', before_after())

def head(title, desc, name='index'):
    url = SITE + ('/' if name == 'index' else '/' + name)
    return f'''<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><script>try{{if(sessionStorage.getItem('bm-wl')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('wl-on')}}catch(e){{}}</script><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:site_name" content="Bilbo's Marine">
<meta name="theme-color" content="#EAF6FC">
<link rel="icon" href="/assets/favicon.png">
<link rel="preload" href="/fonts/dmsans.woff" as="font" type="font/woff" crossorigin>
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/css/site.css">
''' + (f'<script type="application/ld+json">{json.dumps(BIZ)}</script>\n<meta name="facebook-domain-verification" content="s2asobcb4rk0pwt09bfz5etb9e7tbw">' if name == 'index' else '') + '''
</head><body>'''

def header(active):
    links = ''.join(f'<a href="/{k}"{" aria-current=\"page\"" if k == active else ""}>' + (f'<span class="nl">{l}</span><span class="ns" aria-hidden="true">{sh}</span>' if sh else l) + '</a>' for k, l, sh in NAV)
    return f'''<div class="wl" id="wl" aria-hidden="true"><svg class="wl-wave wl-top" viewBox="0 0 1440 90" preserveAspectRatio="none"><path d="M0 46 C 180 10 360 10 540 46 S 900 82 1080 46 S 1440 10 1440 10 V90 H0 Z"/><path d="M1440 46 C 1620 10 1800 10 1980 46 S 2340 82 2520 46 S 2880 10 2880 10 V90 H1440 Z"/></svg><div class="wl-body"><img src="/assets/mark-white.png" alt="" width="96" height="96"><img src="/assets/wordmark-white.svg" alt="" width="200" height="66"></div><svg class="wl-wave wl-bot" viewBox="0 0 1440 90" preserveAspectRatio="none"><path d="M0 46 C 180 10 360 10 540 46 S 900 82 1080 46 S 1440 10 1440 10 V90 H0 Z"/><path d="M1440 46 C 1620 10 1800 10 1980 46 S 2340 82 2520 46 S 2880 10 2880 10 V90 H1440 Z"/></svg></div><header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark-white.png" alt="" width="56" height="56"><img class="wm" src="/assets/wordmark-white.svg" alt="Bilbo's Marine" width="170" height="56"></a>
<button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
<nav>{links}<a class="mm" href="/manage">Manage my service</a><a class="btn btn-navy" href="/vessel-care#join">Join Vessel Care</a></nav>
</div></header>'''

FOOTER = '''<footer class="ftr"><div class="wrap">
<div class="cols">
<div><a class="logo ft-logo" href="/" aria-label="Bilbo's Marine home"><img src="/assets/mark-white.png" alt="" width="60" height="60"><img class="wm" src="/assets/wordmark-white.svg" alt="Bilbo's Marine" width="182" height="60"></a><p>Your boat. Always taken care of.<br>Serving boats from Fort Lauderdale to Jupiter.</p></div>
<div><h4>What we do</h4><ul><li><a href="/vessel-care">Vessel Care membership</a></li><li><a href="/detailing">Detailing &amp; Ceramic Coating</a></li><li><a href="/bottom-painting">Bottom Painting &amp; Haul-Outs</a></li><li><a href="/manage">Manage my service</a></li></ul></div>
<div><h4>Contact</h4><ul><li>Customer Care (text): <a href="sms:+17283006612">(728) 300-6612</a></li><li><a href="tel:+15618109890">(561) 810-9890</a></li><li><a href="mailto:customerservice@bilbosmarine.com">customerservice@bilbosmarine.com</a></li><li>555 W Ocean Ave, Unit 5<br>Boynton Beach, FL 33426</li><li><a href="https://www.facebook.com/bilbosboatdetailing" rel="noopener">Facebook</a></li></ul></div>
</div>
<div class="legal"><span>&copy; <span data-year>2026</span> Bilbo's Marine</span><span><a href="/terms">Membership terms</a> &nbsp;·&nbsp; <a href="/cancel">Cancel membership</a> &nbsp;·&nbsp; <a href="/privacy">Privacy and text messaging</a></span></div>
</div></footer>
<a class="m-cta" href="/vessel-care#join" id="mcta">Claim my free month</a>'''

# ---- the one source of truth for membership rules (Command Center: web/shared/membership-rules.json) ----
RULES_SRC = os.path.join(ROOT, 'src', 'data', 'membership-rules.json')
RULES_LIVE = 'https://bilbos-marine-command-center.web.app/shared/membership-rules.json'
CODE_LIVE = 'https://bilbos-marine-command-center.web.app/shared/vessel-care.js'
def cc_code():
    """The Command Center's own membership code (web/shared/vessel-care.js), copied as is, so the sign-up summary shows the
    same free-wash dates, payment coverage and next billing date the Command Center will use."""
    cc = os.environ.get('BM_CC_DIR') or os.path.join(os.path.dirname(ROOT), 'bilbos-command-center')
    local = os.path.join(cc, 'web', 'shared', 'vessel-care.js')
    if os.path.exists(local): code = open(local).read()
    else:
        try: code = urllib.request.urlopen(CODE_LIVE, timeout=20).read().decode('utf8')
        except Exception as e: sys.exit('build stopped: cannot read the Command Center membership code (' + str(e) + ').')
    open(os.path.join(ROOT, 'public', 'js', 'vessel-care.js'), 'w').write('/* copied by build.py from the Command Center (web/shared/vessel-care.js): do not edit here */\n' + code)
def rules():
    """Refuse to build unless the website's copy equals the Command Center's: the checkout beside this repo
    (BM_CC_DIR to point elsewhere) or, without one, the published copy."""
    mine = json.load(open(RULES_SRC))
    cc = os.environ.get('BM_CC_DIR') or os.path.join(os.path.dirname(ROOT), 'bilbos-command-center')
    local = os.path.join(cc, 'web', 'shared', 'membership-rules.json')
    if os.path.exists(local): theirs, where = json.load(open(local)), local
    else:
        try: theirs, where = json.load(urllib.request.urlopen(RULES_LIVE, timeout=20)), RULES_LIVE
        except Exception as e: sys.exit('build stopped: cannot read the Command Center rules (' + str(e) + '). Set BM_CC_DIR to a Command Center checkout.')
    if mine != theirs: sys.exit('build stopped: src/data/membership-rules.json differs from ' + where + '. Copy the Command Center file here; never edit prices on the website.')
    return mine
def check_pages(R):
    """Words on the pages that state a rule must agree with it."""
    cap = R['referral']['month50']['cap']; bad = []
    for name in PAGES:
        t = open(os.path.join(ROOT, 'public', name + '.html')).read()
        for m in re.finditer(r'50% off your next (?:monthly payment|month)[^$<]{0,12}up to \$(\d+)', t):
            if int(m.group(1)) != cap: bad.append(name + ': referral cap $' + m.group(1))
        if 'VC-TERMS-' in t and R['terms']['current'] not in t and name == 'terms': bad.append('terms page does not show ' + R['terms']['current'])
        if name.startswith('terms-'): continue   # earlier terms are kept exactly as accepted
        if 6 not in R['terms']['versions'][R['terms']['current']].get('prepaidTerms', []):   # six months is offered again from 12F
            for w in ('6 months', '6-month'):
                if w in t: bad.append(name + ': still mentions "' + w + '"')
        for w in ('prorated refund',): 
            if w in t: bad.append(name + ': still mentions "' + w + '"')
    if bad: sys.exit('build stopped: pages disagree with the membership rules: ' + '; '.join(bad))

def build():
    R = rules(); cc_code()
    open(os.path.join(ROOT, 'public', 'js', 'rules.js'), 'w').write('/* generated by build.py from src/data/membership-rules.json (the Command Center\'s rules): do not edit */\nwindow.BM_RULES = ' + json.dumps(R, separators=(',', ':')) + ';\n')
    for name, (title, desc, active) in PAGES.items():
        src = open(os.path.join(ROOT, 'src', name + '.html')).read()
        m = re.search(r'<!--scripts-->(.*)$', src, re.S); scripts = m.group(1) if m else ''; body = src[:m.start()] if m else src
        out = head(title, desc, name) + header(active) + '<main>' + fill(body) + '</main>' + FOOTER + '<script src="/js/rules.js"></script><script src="/js/site.js"></script><script src="/js/fx.js" defer></script>' + scripts + '</body></html>\n'
        open(os.path.join(ROOT, 'public', name + '.html'), 'w').write(out)
    urls = [n for n in PAGES if n not in ('thanks',) and not n.startswith('terms-')]
    open(os.path.join(ROOT, 'public', 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{"/" if n == "index" else "/" + n}</loc></url>' for n in urls) + '</urlset>\n')
    open(os.path.join(ROOT, 'public', 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /thanks\nSitemap: {SITE}/sitemap.xml\n')
    check_pages(R)
    print('built', len(PAGES), 'pages; membership rules', R['terms']['current'], 'match the Command Center')

if __name__ == '__main__':
    build()
