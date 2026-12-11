// Every 10 minutes: screen website submissions that Netlify's spam filter held back (last 7 days).
//   recover : passes spam screening -> marked as verified, so Netlify emails it to the business inbox and the
//             Command Center processes it with its normal customer verification and safeguards
//   review  : uncertain -> stays in spam, listed once in a short report sent through the contact form
//   spam    : stays where it is
// The hidden payload and the timing are spam-screening signals only, never proof of who the customer is.
//
// Health: reports "working" every Monday and Thursday (13:00 UTC) and "failing" at 13:00 and 21:00 UTC while it
// can't do its job (expired or revoked token, wrong site, Netlify API down). Reports go through the contact form,
// which needs no token, so a dead token still gets reported. The Command Center alerts Bryce if reports stop.
//
// Scope: only the Bilbo's Marine site this function is deployed on, only the six approved forms, and only these
// Netlify API calls: read the site, list its forms, list a form's submissions, mark a submission as verified.
// Needs NETLIFY_API_TOKEN in Netlify's environment variables (Functions scope). The token never appears in the
// repository, the website, a log line, an error or a report. RECOVERY_MODE=report logs decisions without acting.
import { createHmac } from 'node:crypto';
import { resolveMx } from 'node:dns/promises';
import { classify, summaryOf, FORMS } from '../recovery-lib.mjs';

const API = 'https://api.netlify.com/api/v1';
const SITE_NAMES = ['bilbosvesselcare'];                                    // the Netlify site this may act on
const HOSTS = ['bilbosmarine.com', 'www.bilbosmarine.com', 'bilbosvesselcare.netlify.app'];
const WINDOW_DAYS = 7; const MAX_RECOVER = 15;

export default async (req, context) => {
  // Only Netlify's scheduler may run this (its call carries next_run). A visit to the function's web address gets a plain 404.
  let scheduled = false; try { const b = await req.clone().json(); scheduled = !!(b && b.next_run); } catch (e) {}
  if (!scheduled) return new Response('Not found', { status: 404 });
  const token = process.env.NETLIFY_API_TOKEN || '';
  const redact = (x) => { let s = String((x && x.message) || x || ''); if (token) s = s.split(token).join('[token]'); return s.replace(/Bearer\s+\S+/gi, 'Bearer [token]').slice(0, 300); };
  const log = (...a) => console.log(a.map(redact).join(' '));
  const mode = String(process.env.RECOVERY_MODE || 'on').toLowerCase();
  const now = new Date(); const hh = now.getUTCHours(); const firstOfHour = now.getUTCMinutes() < 10;
  const healthSlot = firstOfHour && hh === 13 && [1, 4].includes(now.getUTCDay());   // Mon, Thu
  const failSlot = (firstOfHour && (hh === 13 || hh === 21)) || now.getTime() < Date.parse('2026-12-11T21:40:00Z');   // one-time launch check window: every run until 4:40 pm ET Dec 11

  // where reports go: our own site only
  const siteUrl = String(process.env.URL || (context && context.site && context.site.url) || '').replace(/\/$/, '');
  const host = (() => { try { return new URL(siteUrl).hostname; } catch (e) { return ''; } })();
  const report = async (fields) => {
    if (!HOSTS.includes(host) || mode === 'report') return false;
    const body = new URLSearchParams(Object.assign({ 'form-name': 'contact', 'bot-field': '', email: '', phone: '', service: 'General question', source: 'recovery-check' }, fields));
    const r = await fetch('https://' + host + '/thanks', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString(), redirect: 'manual' });
    if (r.status >= 400) throw new Error('report not accepted: HTTP ' + r.status);
    return true;
  };
  const health = (status, error, stats) => report({ name: 'Website recovery check',
    message: status === 'ok' ? 'Website recovery check: working. ' + (stats ? stats.summary : '') : 'Website recovery check: NOT WORKING. ' + error + '. Spam-held submissions are not being checked. Check Netlify: Site configuration → Environment variables → NETLIFY_API_TOKEN, then Logs & metrics → Functions → recover-submissions.',
    payload: (() => { const at = new Date().toISOString(); return JSON.stringify({ v: 'BMHC1', status, error: error || null, stats: stats || null, submitted_at: at, sig: token ? createHmac('sha256', token).update('BMIR1|' + status + '|' + at).digest('hex').slice(0, 32) : '' }); })() });

  let out;
  try {
    out = await check(token, context, mode, log, redact, report);
  } catch (e1) {
    // one retry for a passing hiccup, then report the failure (twice a day while it lasts)
    await new Promise((r) => setTimeout(r, 3000));
    try { out = await check(token, context, mode, log, redact, report); }
    catch (e2) {
      const why = redact(e2); console.error('recovery FAILED: ' + why);
      if (failSlot) { try { await health('fail', why); } catch (e3) { console.error('recovery: could not send the failure report: ' + redact(e3)); } }
      return new Response(JSON.stringify({ ok: false, error: why }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  }
  if (healthSlot) { try { await health('ok', null, { summary: out.summary }); out.health = 'sent'; } catch (e) { console.error('recovery: could not send the health report: ' + redact(e)); } }
  log('recovery (' + mode + '): ' + JSON.stringify(out));
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};

async function check(token, context, mode, log, redact, report) {
  if (!token) throw new Error('NETLIFY_API_TOKEN is not set');
  const siteId = (context && context.site && context.site.id) || process.env.SITE_ID;
  if (!siteId || !/^[0-9a-f-]{20,40}$/i.test(siteId)) throw new Error('site id unavailable');
  const ourForms = new Map();   // form id -> form name, filled below: only these may be read or changed
  const allowed = (method, path) =>
    (method === 'GET' && (path === '/sites/' + siteId || path === '/sites/' + siteId + '/forms')) ||
    (method === 'GET' && /^\/forms\/([0-9a-f]{24})\/submissions\?/.test(path) && ourForms.has(path.match(/^\/forms\/([0-9a-f]{24})/)[1])) ||
    (method === 'PUT' && /^\/submissions\/[0-9a-f]{24}\/ham$/.test(path));
  const api = async (path, method = 'GET') => {
    if (!allowed(method, path)) throw new Error('blocked a Netlify API call outside this function\'s scope');
    const r = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401 || r.status === 403) throw new Error('Netlify refused the access token (HTTP ' + r.status + '): it has expired or been revoked');
    if (!r.ok) throw new Error('Netlify API error HTTP ' + r.status);
    return r.status === 204 ? null : r.json();
  };
  const sign = (ids, at) => createHmac('sha256', token).update('BMIR1|' + ids.join(',') + '|' + at).digest('hex').slice(0, 32);

  // 1. the site must be ours
  const site = await api('/sites/' + siteId);
  const domains = [site.custom_domain].concat(site.domain_aliases || []).filter(Boolean);
  if (!SITE_NAMES.includes(site.name) && !domains.some((d) => HOSTS.includes(d))) throw new Error('deployed on an unexpected site; refusing to act');

  // 2. only the six approved forms of this site
  for (const f of await api('/sites/' + siteId + '/forms')) if (FORMS[f.name] && (!f.site_id || f.site_id === siteId)) ourForms.set(f.id, f.name);
  const contactId = [...ourForms].find(([, n]) => n === 'contact');

  const now = Date.now(); const since = now - WINDOW_DAYS * 86400000;
  const mx = (dom) => Promise.race([resolveMx(dom).then((r) => r.length > 0), new Promise((res) => setTimeout(() => res(false), 2500))]);
  const out = { recovered: [], review: [], spam: 0, reportsReleased: 0 };

  // 3. our own earlier reports (signed): who has Bryce already been told about, and which reports got caught as spam
  const told = new Set(); const ownReports = new Set();
  if (contactId) {
    for (const spam of [false, true]) {
      for (const s of await api('/forms/' + contactId[0] + '/submissions?per_page=100' + (spam ? '&state=spam' : ''))) {
        if (Date.parse(s.created_at) < since - 86400000) continue;
        let p = null; try { p = JSON.parse((s.data || {}).payload || ''); } catch (e) {}
        if (!p) continue;
        if (p.v === 'BMIR1' && Array.isArray(p.held)) {
          const ids = p.held.map((h) => String(h.id)); if (p.sig !== sign(ids, p.submitted_at)) continue;
          ids.forEach((id) => told.add(id)); if (spam) ownReports.add(s.id);
        } else if (p.v === 'BMHC1' && spam && p.sig === sign([p.status], p.submitted_at)) ownReports.add(s.id);
      }
    }
  }

  // 4. screen what the spam filter held
  const held = [];
  for (const [formId, formName] of ourForms) {
    for (const s of await api('/forms/' + formId + '/submissions?per_page=100&state=spam')) {
      if (Date.parse(s.created_at) < since || ownReports.has(s.id)) continue;
      if (s.form_id && s.form_id !== formId) continue;
      const r = await classify(Object.assign({}, s, { form_name: formName }), { siteHosts: HOSTS, now, mx });
      if (r.decision === 'recover' && out.recovered.length < MAX_RECOVER) {
        if (mode !== 'report') await api('/submissions/' + s.id + '/ham', 'PUT');
        out.recovered.push(formName + ' ' + s.id);
      } else if (r.decision === 'review' || r.decision === 'recover') {
        if (!told.has(String(s.id))) held.push(Object.assign(summaryOf(Object.assign({}, s, { form_name: formName })), { reason: r.why.join('; ') }));
        out.review.push(formName + ' ' + s.id + ' (' + r.why.join('; ') + ')');
      } else out.spam++;
    }
  }
  for (const id of ownReports) { if (mode !== 'report') await api('/submissions/' + id + '/ham', 'PUT'); out.reportsReleased++; }

  // 5. one short report for anything new that needs Bryce's eye
  if (held.length) {
    held.splice(20); const at = new Date().toISOString(); const ids = held.map((h) => String(h.id));
    const message = held.length + ' website submission' + (held.length > 1 ? 's' : '') + ' held for your review. Netlify → Forms → (form) → Spam submissions: "Mark as verified" processes it; otherwise leave it.\n\n' +
      held.map((h) => '• ' + [h.form, h.name, h.contact, h.summary].filter(Boolean).join(' · ') + '\n  Held because: ' + h.reason).join('\n');
    if (await report({ name: 'Website recovery check', message: message.slice(0, 2900), payload: JSON.stringify({ v: 'BMIR1', submitted_at: at, held, sig: sign(ids, at) }) })) out.reported = held.length;
  }
  out.summary = out.recovered.length + ' recovered, ' + out.review.length + ' held for review, ' + out.spam + ' spam in the last ' + WINDOW_DAYS + ' days.';
  return out;
}
