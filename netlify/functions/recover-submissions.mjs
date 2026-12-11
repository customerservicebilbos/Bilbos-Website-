// Every 10 minutes: look at website submissions Netlify's spam filter held back (last 7 days).
// Clearly legitimate ones are marked as verified, so Netlify emails them to the business inbox as usual and the
// Command Center processes them. Uncertain ones stay in spam and are listed once in a short report sent through
// the contact form (it reaches the same inbox). Spam stays where it is.
// Needs one server-side setting in Netlify: NETLIFY_API_TOKEN (a personal access token). It is never in the website code.
// Optional: RECOVERY_MODE=report to log decisions without changing anything.
import { createHmac } from 'node:crypto';
import { resolveMx } from 'node:dns/promises';
import { classify, summaryOf, FORMS } from '../recovery-lib.mjs';

const API = 'https://api.netlify.com/api/v1';
const WINDOW_DAYS = 7; const MAX_RECOVER = 15;

export default async (req, context) => {
  const token = process.env.NETLIFY_API_TOKEN;
  const siteId = (context && context.site && context.site.id) || process.env.SITE_ID;
  const siteUrl = (process.env.URL || (context && context.site && context.site.url) || '').replace(/\/$/, '');
  const mode = (process.env.RECOVERY_MODE || 'on').toLowerCase();
  if (!token || !siteId) { console.error('recovery: NETLIFY_API_TOKEN or the site id is missing; nothing checked'); return new Response('not configured', { status: 500 }); }
  const api = async (path, opts = {}) => {
    const r = await fetch(API + path, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {}) }));
    if (!r.ok) throw new Error(path.replace(/\/[0-9a-f]{24}/g, '/…') + ' → HTTP ' + r.status);
    return r.status === 204 ? null : r.json();
  };
  const sign = (ids, at) => createHmac('sha256', token).update('BMIR1|' + ids.join(',') + '|' + at).digest('hex').slice(0, 32);
  const now = Date.now(); const since = now - WINDOW_DAYS * 86400000;
  const hosts = ['bilbosmarine.com', 'bilbosvesselcare.netlify.app'].concat(siteUrl ? [siteUrl.replace(/^https?:\/\//, '')] : []);
  const mx = (dom) => Promise.race([resolveMx(dom).then((r) => r.length > 0), new Promise((res) => setTimeout(() => res(false), 2500))]);

  const forms = (await api('/sites/' + siteId + '/forms')).filter((f) => FORMS[f.name]);
  const contact = forms.find((f) => f.name === 'contact');
  const log = { recovered: [], review: [], spam: 0, digestsReleased: 0 };

  // Reports already sent (they live in the contact form, verified or spam): what has Bryce already been told about?
  const told = new Set(); const ownDigests = [];
  if (contact) {
    for (const state of ['verified', 'spam']) {
      const list = await api('/forms/' + contact.id + '/submissions?per_page=100' + (state === 'spam' ? '&state=spam' : ''));
      for (const s of list) {
        if (Date.parse(s.created_at) < since - 86400000) continue;
        let p = null; try { p = JSON.parse((s.data || {}).payload || ''); } catch (e) {}
        if (!p || p.v !== 'BMIR1' || !Array.isArray(p.held)) continue;
        const ids = p.held.map((h) => String(h.id)); if (p.sig !== sign(ids, p.submitted_at)) continue;   // only our own signed reports count
        ids.forEach((id) => told.add(id)); if (state === 'spam') ownDigests.push(s.id);
      }
    }
  }

  const held = [];
  for (const f of forms) {
    const list = await api('/forms/' + f.id + '/submissions?state=spam&per_page=100');
    for (const s of list) {
      if (Date.parse(s.created_at) < since) continue;
      if (ownDigests.includes(s.id)) continue;
      const r = await classify(s, { siteHosts: hosts, now, mx });
      if (r.decision === 'recover' && log.recovered.length < MAX_RECOVER) {
        if (mode !== 'report') await api('/submissions/' + s.id + '/ham', { method: 'PUT' });
        log.recovered.push(f.name + ' ' + s.id + ' (' + r.why.join('; ') + ')');
      } else if (r.decision === 'review' || r.decision === 'recover') {
        if (!told.has(String(s.id))) held.push(Object.assign(summaryOf(s), { reason: r.why.join('; ') }));
        log.review.push(f.name + ' ' + s.id + ' (' + r.why.join('; ') + ')');
      } else log.spam++;
    }
  }

  // Our own report, if Netlify's filter caught it, is released so it reaches the inbox
  for (const id of ownDigests) { if (mode !== 'report') await api('/submissions/' + id + '/ham', { method: 'PUT' }); log.digestsReleased++; }

  // One short report for anything new that needs Bryce's eye
  if (held.length && contact && siteUrl && mode !== 'report') {
    const at = new Date().toISOString(); const ids = held.map((h) => String(h.id));
    const message = held.length + ' website submission' + (held.length > 1 ? 's' : '') + ' held for your review. Netlify → Forms → (form) → Spam submissions: "Mark as verified" processes it; otherwise leave it.\n\n' +
      held.map((h) => '• ' + [h.form, h.name, h.contact, h.summary].filter(Boolean).join(' · ') + '\n  Held because: ' + h.reason).join('\n');
    const body = new URLSearchParams({ 'form-name': 'contact', 'bot-field': '', name: 'Website recovery check', email: '', phone: '', service: 'General question', message: message.slice(0, 2900), source: 'recovery-check',
      payload: JSON.stringify({ v: 'BMIR1', submitted_at: at, held: held.slice(0, 20), sig: sign(ids, at) }) });
    const r = await fetch(siteUrl + '/thanks', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString(), redirect: 'manual' });
    if (r.status >= 400) throw new Error('could not send the review report: HTTP ' + r.status);
    log.reported = held.length;
  }
  console.log('recovery (' + mode + '): ' + JSON.stringify(log));
  return new Response(JSON.stringify(log), { headers: { 'Content-Type': 'application/json' } });
};

export const config = { schedule: '*/10 * * * *' };
