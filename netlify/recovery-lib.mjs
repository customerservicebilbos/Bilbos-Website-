// Website submission recovery: decides what to do with a submission Netlify's spam filter held back.
//   recover : passes spam screening -> mark as verified, Netlify emails it as usual; the Command Center then applies
//             its normal customer verification (the payload and timing are screening signals, not identity)
//   review  : can't vouch for it either way -> left in spam, listed once in a short report to Bryce
//   spam    : spam -> left where it is
// Complete fields and a valid phone number alone never make a submission "recover".

export const FORMS = {
  'vessel-care-enrollment': { v: ['BMVC1'], structured: true },
  'vessel-care-progress': { v: ['BMVP1'], structured: true, quiet: true },   // background progress beacons: never worth a report
  'vessel-care-cancel': { v: ['BMVX1'], structured: true },
  'detailing-estimate': { v: ['BMQE1'], structured: true },
  'bottom-paint-estimate': { v: ['BMQE1'], structured: true },
  contact: { v: ['BMQW1'], structured: false }   // one-time wash requests carry a payload; ordinary messages don't
};
const SERVICES = ['vessel care membership', 'one-time wash', 'detailing & ceramic coating', 'bottom painting & haul-outs', 'general question'];
const FL_AREA = ['239', '305', '321', '324', '352', '386', '407', '448', '561', '645', '656', '689', '727', '728', '754', '772', '786', '813', '850', '863', '904', '941', '954'];
const MARINE = /\b(boat|boats|vessel|yacht|wash|washing|detail|detailing|ceramic|coating|wax|polish|oxid\w*|gelcoat|hull|topside|bottom|paint|antifoul\w*|haul|haul-?out|marina|slip|dock|lift|trailer|center console|sportfish\w*|cruiser|pontoon|sailboat|catamaran|membership|vessel care|quote|estimate|ft|feet|foot|\d{2}\s?'|bilbo)\b/i;
const LINK = /(https?:\/\/|www\.|<a\s|\[url|\[link|href=|\b[a-z0-9-]+\.(com|net|org|io|co|ru|cn|xyz|info|biz|top|site|online|shop|store|link|click)\b(?!@))/i;
const PITCH = /\b(seo|search engine|backlink|rank(ing)? (your|on)|first page of google|google (maps|business)|web ?design|website (design|redesign|traffic)|digital marketing|marketing (agency|services)|social media (management|marketing)|lead generation|more leads|guest post|link building|business (loan|funding|financing)|merchant (cash|services)|working capital|credit card processing|crypto|bitcoin|forex|investment opportunity|casino|viagra|cialis|loan approval|unsubscribe|opt[- ]out|virtual assistant|outsourc\w+|offshore team|app development|video (explainer|marketing)|ai (chatbot|agent) for your)\b/i;
const BOT_UA = /(bot|crawl|spider|curl|wget|python|httpclient|okhttp|java\/|go-http|axios|node-fetch|headless|phantom|selenium|puppeteer|playwright|scrapy|postman|libwww)/i;

const digits = (x) => String(x || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
export function phoneOk(p) {
  const d = digits(p); if (d.length !== 10) return false;
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) return false;
  if (/^.(11)/.test(d) || /^\d{3}(11)/.test(d.slice(3))) return false;   // N11 codes
  if (/^(\d)\1+$/.test(d) || d.slice(3, 6) === '555' || d === '1234567890') return false;
  return true;
}
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(e || '').trim());
const foreign = (t) => { const s = String(t || ''); const nonLatin = (s.match(/[Ѐ-ӿ֐-ۿ฀-๿぀-ヿ一-鿿가-힯]/g) || []).length; return nonLatin > 5 && nonLatin > s.length * 0.2; };
const same = (a, b, k) => k === 'phone' ? digits(a) === digits(b) : String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

function payloadOf(d) { try { const p = JSON.parse(String(d.payload || '')); return p && typeof p === 'object' ? p : null; } catch (e) { return null; } }

// sub: a Netlify submission (data = the form's fields plus ip, user_agent, referrer). ctx: { siteHosts, now, mx(domain) -> Promise<bool> }
export async function classify(sub, ctx) {
  const form = sub.form_name || ''; const spec = FORMS[form]; const d = sub.data || {};
  const created = Date.parse(sub.created_at) || ctx.now; const why = [];
  const ua = String(d.user_agent || ''); const text = [d.message, d.notes, d.reason, d.address, d.boat_make, d.city, d.name, d.first_name, d.last_name, d.referred_by].filter(Boolean).join(' \n ');
  if (!spec) return { decision: 'spam', why: ['not one of our forms'] };
  if (String(d['bot-field'] || '').trim()) return { decision: 'spam', why: ['hidden bot trap filled in'] };
  if (ua && BOT_UA.test(ua)) return { decision: 'spam', why: ['sent by an automated program'] };
  if (LINK.test(text)) return { decision: 'spam', why: ['contains a web link'] };
  if (PITCH.test(text)) return { decision: 'spam', why: ['sales pitch or solicitation'] };
  if (foreign(text)) return { decision: 'spam', why: ['written mostly in another script'] };
  const p = payloadOf(d);

  if (spec.structured || (p && spec.v.includes(p.v))) {
    // Structured forms are only ever sent by our page scripts, which build a payload that mirrors the form fields
    if (!p) return { decision: 'spam', why: ['no payload: not sent by our page'] };
    if (!spec.v.includes(p.v)) return { decision: 'spam', why: ['payload of the wrong kind for this form'] };
    const sent = Date.parse(p.submitted_at);
    if (!sent || Math.abs(created - sent) > 15 * 60000) return { decision: 'spam', why: ['send time doesn\'t match (replayed or forged)'] };
    const doubts = [];
    for (const k of ['phone', 'email', 'first_name', 'last_name', 'length', 'tier', 'submitted_at', 'package', 'area', 'reason']) {
      if (d[k] != null && p[k] != null && String(d[k]) !== '' && !same(d[k], p[k], k)) doubts.push('form and payload disagree (' + k + ')');
    }
    const start = Date.parse(p.started_at || p.at || '');
    if (start && sent - start < 8000) doubts.push('filled in faster than a person could (' + Math.round((sent - start) / 1000) + 's)');
    if (!ua) doubts.push('no browser information');
    const ph = p.phone || d.phone; const em = p.email || d.email;
    if (p.v !== 'BMVP1' && p.contact_on_file !== 'yes' && !(phoneOk(ph) || (p.v === 'BMVX1' && emailOk(em)))) doubts.push('phone number isn\'t a working US number');
    if (em && !emailOk(em)) doubts.push('email address isn\'t valid');
    if (doubts.length) return { decision: spec.quiet ? 'spam' : 'review', why: doubts };
    return { decision: 'recover', why: ['passed spam screening: page payload matches the form, human timing (screening only, not identity)'] };
  }

  // Ordinary contact messages: several independent signs of a real local customer are needed
  const msg = String(d.message || '').trim();
  if (!msg && !d.service) return { decision: 'spam', why: ['empty message'] };
  if (msg.length > 3000) return { decision: 'spam', why: ['message far too long'] };
  if (!phoneOk(d.phone) && !emailOk(d.email)) return { decision: 'spam', why: ['no valid phone or email'] };
  const signs = []; let score = 0;
  const ref = String(d.referrer || ''); if (ref && ctx.siteHosts.some((h) => ref.includes(h))) { score++; signs.push('sent from our contact page'); }
  const marine = MARINE.test(msg);
  if (marine) { score += 2; signs.push('asks about boat services'); }
  if (phoneOk(d.phone)) { score++; signs.push('working US phone'); if (FL_AREA.includes(digits(d.phone).slice(0, 3))) { score++; signs.push('Florida number'); } }
  if (SERVICES.includes(String(d.service || '').toLowerCase())) { score++; signs.push('picked a service'); }
  if (emailOk(d.email)) { const dom = String(d.email).split('@')[1].toLowerCase(); if (await ctx.mx(dom).catch(() => false)) { score++; signs.push('email domain receives mail'); } }
  if (/^[a-z][a-z'.-]+(\s+[a-z][a-z'.-]+)+$/i.test(String(d.name || '').trim())) { score++; signs.push('full name'); }
  if (ua && /Mozilla\/5\.0/.test(ua)) { score++; signs.push('real browser'); }
  if (marine && phoneOk(d.phone) && score >= 6) return { decision: 'recover', why: signs };
  if (score >= 3) return { decision: 'review', why: ['only some signs of a real customer: ' + signs.join(', ')] };
  return { decision: 'spam', why: ['too few signs of a real customer'] };
}

export function summaryOf(sub) {
  const d = sub.data || {}; const p = payloadOf(d) || {};
  const name = d.name || [d.first_name, d.last_name].filter(Boolean).join(' ') || p.name || [p.first_name, p.last_name].filter(Boolean).join(' ');
  const contact = [d.phone || p.phone, d.email || p.email].filter(Boolean).join(' · ');
  const what = d.message || d.services || d.package || d.reason || (p.v === 'BMVC1' ? 'Vessel Care enrollment' : '') || '';
  return { id: sub.id, form: sub.form_name, name: String(name || '').slice(0, 60), contact: String(contact).slice(0, 80), summary: String(what).replace(/\s+/g, ' ').slice(0, 160), at: sub.created_at };
}
