/* copied by build.py from the Command Center (web/shared/vessel-care.js): do not edit here */
/* Vessel Care pricing rules, confirmed by Bryce (Dec 2026). One implementation, used by Operations, Growth and
   Executive (and inside the Executive calculation worker), so every Command Center reports the same MRR.
   • Members who joined under the current terms (VC-TERMS-2026-12D): washes per calendar month, Silver 1 (12 a year),
     Gold 2 (24 a year), Platinum 4 (48 a year), at $8 / $7 / $6 per foot per wash; their MRR is what they pay a month.
   • Existing members and earlier terms (12B, 12C) keep what they joined with: Silver one wash a month, Gold every 14 days
     (26 a year), Platinum four a month. Normalized MRR = price per wash × washes per year ÷ 12; a custom price replaces
     the tier price per wash.
   • On-call members (washed only when they ask) carry no recurring revenue. */
var VesselCare = (function () {
  /*RULES-BEGIN*/
  var RULES = {
    "about": "The one source of truth for Vessel Care membership rules. The Command Center and the website both use this file; change it here only.",
    "updated": "2026-12-22",
    "tiers": {
      "silver":   { "name": "Silver",   "perFt": 8, "washesPerMonth": 1, "freeWashes": 1, "stepDays": 0 },
      "gold":     { "name": "Gold",     "perFt": 7, "washesPerMonth": 2, "freeWashes": 2, "stepDays": 14 },
      "platinum": { "name": "Platinum", "perFt": 6, "washesPerMonth": 4, "freeWashes": 4, "stepDays": 7 }
    },
    "oneTime": { "classic": 10, "premium": 15 },
    "lengthFt": { "min": 10, "max": 120 },
    "prepaidPct": { "silver": { "6": 5, "12": 10 }, "gold": { "6": 8, "12": 15 }, "platinum": { "6": 12, "12": 20 } },
    "prepaidOffered": { "silver": true, "gold": true, "platinum": false },
    "annualBenefits": { "silver": { "detailing": 7.5, "ceramic": 5 }, "gold": { "detailing": 10, "ceramic": 7.5 }, "platinum": { "detailing": 15, "ceramic": 10 } },
    "newSignups": { "open": true, "about": "The switch for the new member offer. false: website sign-ups under the offer's terms are held for Bryce (no membership, no message); members who already joined keep their terms, billing, referral and records." },
    "closedEveryYear": [
      { "name": "New Year's Day", "month": 1, "day": 1 },
      { "name": "Memorial Day", "month": 5, "weekday": 1, "nth": -1 },
      { "name": "Independence Day", "month": 7, "day": 4 },
      { "name": "Labor Day", "month": 9, "weekday": 1, "nth": 1 },
      { "name": "Thanksgiving", "month": 11, "weekday": 4, "nth": 4 },
      { "name": "Christmas Eve", "month": 12, "day": 24 },
      { "name": "Christmas Day", "month": 12, "day": 25 }
    ],
    "memberDetailing": 5,
    "memberWaitDays": 60,
    "referral": {
      "wash60":  { "pct": 50, "cap": 150, "days": 60, "basis": "one wash at the referrer's per-wash price, earned 60 days after the friend's first payment" },
      "month50": { "pct": 50, "cap": 200, "afterPayments": 2, "yearlyAfterMonths": 1, "basis": "50% of the referring member's monthly membership payment (a yearly member: their yearly price / 12; anyone else: their monthly price), earned after the friend's second payment (a yearly friend: one month into their paid year)" },
      "month50a60": { "pct": 50, "cap": 200, "activeDays": 60, "basis": "50% of the referring member's monthly-equivalent payment (monthly price; a prepaid member: their prepaid price / the term's months), up to $200, earned once the friend has 60 active membership days counted from when their service starts (the complimentary month included, paused days not), their required payment made and no billed month unpaid, applied once as a credit to an eligible future invoice" }
    },
    "terms": {
      "current": "VC-TERMS-2026-12F",
      "versions": {
        "VC-TERMS-2026-12B": { "offer": null, "prepaidTerms": [], "refunds": "prorated", "referral": "wash60", "washesPerYear": { "silver": 12, "gold": 26, "platinum": 48 } },
        "VC-TERMS-2026-12C": { "offer": null, "prepaidTerms": [6, 12], "refunds": "prorated", "referral": "wash60", "washesPerYear": { "silver": 12, "gold": 26, "platinum": 48 } },
        "VC-TERMS-2026-12D": { "offer": "firstMonthFree", "prepaidTerms": [12], "refunds": "none", "referral": "month50", "pauseMonths": 1, "transferToNewBoat": true, "washSchedule": "per calendar month (tiers.washesPerMonth); paid months get exactly that many", "firstWashWithinMonths": 1, "failedPayments": { "model": "paymentFirst", "retryDays": [3, 7], "suspendOnDay": 8, "cancelAfterUnpaidMonths": 2 } },
        "VC-TERMS-2026-12E": { "offer": "firstMonthFree", "prepaidTerms": [12], "refunds": "none", "referral": "month50", "pauseMonths": 1, "transferToNewBoat": true, "washSchedule": "per calendar month (tiers.washesPerMonth); paid months get exactly that many", "firstWashWithinMonths": 1, "failedPayments": { "model": "paymentFirst", "retryDays": [3, 7], "suspendOnDay": 8, "cancelAfterUnpaidMonths": 2, "flagUnpaid": { "count": 2, "withinMonths": 6 } }, "noWashOnDayOfMonth": 1 },
        "VC-TERMS-2026-12F": { "offer": "firstMonthFree", "prepaidTerms": [6, 12], "refunds": "none", "referral": "month50a60", "pauseDays": 30, "transferToNewBoat": true, "washSchedule": "per calendar month (tiers.washesPerMonth); paid months get exactly that many", "firstWashWithinMonths": 1, "failedPayments": {"model": "paymentFirst", "retryDays": [3, 7], "suspendOnDay": 8, "cancelAfterUnpaidMonths": 2, "flagUnpaid": {"count": 2, "withinMonths": 6}}, "noWashOnDayOfMonth": 1, "offerWaitMonths": 12 }
      }
    }
  };
  /*RULES-END*/
  var TIER_WASHES = RULES.terms.versions['VC-TERMS-2026-12C'].washesPerYear;   // existing members and earlier terms (Gold every 14 days, 26 a year)
  function washesFor(t, version) { var v = RULES.terms.versions[version || RULES.terms.current] || {}; if (v.washesPerYear) return v.washesPerYear[t]; return RULES.tiers[t] ? RULES.tiers[t].washesPerMonth * 12 : null; }   // a terms version's washes a year
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function tierOf(plan) { var s = String((plan && plan.name) || '').toLowerCase(); for (var k in TIER_WASHES) if (s.indexOf(k) >= 0) return k; return null; }
  function washesPerYear(plan) {
    if (!plan) return null;
    var t = tierOf(plan); if (t) return TIER_WASHES[t];
    if (plan.washesPerYear) return num(plan.washesPerYear);
    if (plan.basis === 'month') return 12;
    return round2(365 / Math.max(1, num(plan.intervalDays) || 30));
  }
  function hasCustom(m) { return m && m.priceOverride !== undefined && m.priceOverride !== null && m.priceOverride !== ''; }
  function perWash(m, plan) {
    if (hasCustom(m)) return num(m.priceOverride);
    if (!plan) return 0;
    return plan.perFt ? round2(num(plan.price) * num(m.length)) : num(plan.price);
  }
  /* a new-offer member's figures come from their own billing: monthly price, or yearly price / 12; washes a year from their terms */
  function offerMonthly(m) { var b = m && m.billing; if (!b || !b.offer) return null; return b.model === 'prepaid' ? round2(num(b.total) / (num(b.term) || 12)) : num(b.monthly); }   // prepaid: the term's price / its months (six or 12)
  function memberWashesPerYear(m, plan) { var b = m && m.billing; if (b && b.offer) { var t = tierOf(plan) || String(b.tier || ''); return washesFor(t, b.terms); } return washesPerYear(plan); }
  function monthly(m, plan) {
    if (!m || !plan || m.onCall) return 0;
    if (m.billing && m.billing.offer) return offerMonthly(m);
    return round2(perWash(m, plan) * washesPerYear(plan) / 12);
  }
  /* things to look at, never changed automatically */
  function flags(m, plan) {
    var f = [];
    if (isPrepaid(m)) f.push('Prepaid ' + num(m.billing.term) + ' months'); else if (hasCustom(m)) f.push(num(m.priceOverride) === 0 ? 'Custom price of $0' : 'Custom price');
    if (plan && plan.perFt && !hasCustom(m) && !(num(m.length) > 0)) f.push('Boat length missing');
    if (m && m.onCall) f.push('On call');
    return f;
  }
  /* New memberships: counted by the date the membership record was created and only while it is active.
     The original wash list was entered in one batch on Dec 2 2026 (16:33–16:36 UTC); those are existing members, not new ones. */
  var SETUP_FROM = Date.parse('2026-12-02T16:33:00Z'), SETUP_TO = Date.parse('2026-12-02T16:36:00Z');
  function createdMs(m) { var t = Date.parse((m && m.createdAt) || ''); return isFinite(t) ? t : null; }
  function isNew(m, fromMs, toMs) {
    var t = createdMs(m); if (t == null || (t >= SETUP_FROM && t < SETUP_TO) || (m && m.pilot)) return false;   // pilot memberships are never acquisitions
    return t >= fromMs && t < toMs && m.status === 'active';
  }
  /* Monthly billing (new memberships from Dec 2026; existing members keep their arrangement unless Bryce changes it).
     The monthly fee is the normalized MRR above: Silver $8/ft, Gold $7/ft × 26 ÷ 12, Platinum $24/ft. Billed in advance
     on the 1st. The first charge, collected before the first wash, covers the washes scheduled from the first wash to
     the end of that month at the per-wash rate, never more than one month's fee. If the first wash falls in a later
     month, the first charge is that month's fee. */
  function ym(d) { return String(d).slice(0, 7); }
  function initialCharge(m, plan, firstDate, datesThisMonth) {
    var fee = monthly(m, plan), per = perWash(m, plan); var n = (datesThisMonth || []).filter(function (d) { return ym(d) === ym(firstDate) && d >= firstDate; }).length || 1;
    var amt = round2(Math.min(fee, n * per));
    return { amount: amt, washes: n, month: ym(firstDate), fee: fee, perWash: per, capped: n * per > fee };
  }

  /* Prepaid terms (Bryce, Dec 11 2026). Percentages off the standard monthly price, paid once for the term. A term covers a set
     number of washes on the plan's schedule, starting from the first wash: Silver 6 / 12, Gold 13 / 26.
     Platinum's percentages are kept on record but Platinum prepaid is not offered at launch (Bryce's decision).
     Early cancellation: refund = amount paid − washes completed × the standard (monthly-plan) per-wash price, never below 0.
     Renewal: Bryce is reminded 30 days before the last covered wash; nothing renews or charges automatically. */
  var PREPAID = RULES.prepaidPct;
  var PREPAID_OFFERED = RULES.prepaidOffered;
  /* 12-month prepaid member benefits: % off eligible detailing and ceramic coating, for active members in good standing.
     Not on subcontractor services, hauling, parts or specialty work; never stacked with another promotion. */
  var ANNUAL_BENEFITS = RULES.annualBenefits;
  function prepaidQuote(tier, len, term, version) {   // version: the terms the quote is under (default: the current terms)
    var t = String(tier || '').toLowerCase(), pct = (PREPAID[t] || {})[String(term)], wy = washesFor(t, version); if (pct == null || !wy) return null;
    var rate = (RULES.tiers[t] || {}).perFt; var std = round2(rate * num(len)); var monthlyStd = round2(std * wy / 12);
    var washes = Math.round(wy * term / 12); var full = round2(std * washes); var total = round2(full * (1 - pct / 100));
    return { tier: t, term: term, pct: pct, offered: !!PREPAID_OFFERED[t], washes: washes, stdPerWash: std, perWash: round2(total / washes), monthlyStd: monthlyStd, full: full, total: total, saving: round2(full - total), monthlyEquivalent: round2(total / term) };
  }
  function isPrepaid(m) { return !!(m && m.billing && m.billing.model === 'prepaid'); }
  function prepaidRefund(m, completed) { var b = (m && m.billing) || {}; var paid = (b.payments || []).filter(function (p) { return !p.voided; }).reduce(function (s, p) { return s + num(p.amount); }, 0) || num(b.total);
    return round2(Math.max(0, paid - num(completed) * num(b.stdPerWash))); }
  /* Member savings on our other services (Bryce, Dec 11 2026), for active members in good standing:
     12-month prepaid: Silver 7.5% detailing / 5% ceramic, Gold 10% / 7.5% (Platinum's 15% / 10% kept on record; Platinum is monthly-only).
     Every other active membership (monthly, any plan including Platinum, and 6-month prepaid): 5% off eligible detailing, no ceramic savings.
     Monthly members who joined online qualify after 60 days of paid membership; prepaid members immediately; existing members keep their arrangement.
     Eligible services only: never subcontractor services, hauling, parts or specialty work; never combined with another promotion. */
  var MEMBER_DETAILING = RULES.memberDetailing, MEMBER_WAIT_DAYS = RULES.memberWaitDays;
  function memberBenefits(m, tier) {
    if (!m || m.status !== 'active' || m.pilot || m.onCall) return null;
    if (((m.billing && m.billing.failures) || []).some(function (f) { return !f.resolved; })) return null;   // good standing
    var t = tier || (m.billing && m.billing.tier) || tierOf({ name: m.planId }) || null;
    if (isPrepaid(m) && num(m.billing.term) === 12 && ANNUAL_BENEFITS[t]) return { tier: t, basis: '12-month prepaid', detailing: ANNUAL_BENEFITS[t].detailing, ceramic: ANNUAL_BENEFITS[t].ceramic };
    if (m.billing && m.billing.model === 'monthly_advance') {   // monthly members who joined online: 60 days of paid membership first (Bryce, Dec 11 2026). Existing members keep their arrangement.
      var paid = Date.parse((m.enrollment && m.enrollment.paidConfirmedAt) || ((m.billing.payments || []).filter(function (p) { return !p.voided; })[0] || {}).at || '');
      var from = isFinite(paid) ? paid + MEMBER_WAIT_DAYS * 864e5 : null;
      if (!from || Date.now() < from) return { tier: t, basis: 'monthly', detailing: 0, ceramic: 0, eligibleFrom: from ? new Date(from).toISOString().slice(0, 10) : null };
    }
    return { tier: t, basis: isPrepaid(m) ? num(m.billing.term) + '-month prepaid' : 'monthly', detailing: MEMBER_DETAILING, ceramic: 0 };
  }
  /* Referral reward (approved Dec 11 2026): 50% off one maintenance wash for the member who referred, up to $150, earned once the
     referred customer has completed 60 days of paid membership. One reward per wash or charge; rewards never stack on one wash.
     Prepaid members redeem it on their renewal payment or a detailing or ceramic coating invoice, whichever comes first. */
  var REFERRAL = RULES.referral.wash60;   // members who joined under the earlier terms (VC-TERMS-2026-12B/12C) keep this rule
  function referralReward(perWash) { return round2(Math.min(REFERRAL.cap, num(perWash) * REFERRAL.pct / 100)); }   // the referrer's own per-wash price

  /* ---------- New member offer (terms VC-TERMS-2026-12D, Dec 15 2026): the first month is free ----------
     Only for website sign-ups that accept VC-TERMS-2026-12D. Everyone who joined earlier keeps the rules they agreed to.
     Free period: from the first wash through the end of the calendar month in which the plan's free washes are done
       (Silver 1, Gold 2, Platinum 4); every wash in that period is complimentary.
     Monthly: the first payment is one month's price, collected before the first wash; it pays for the next calendar month.
       Billing then runs in advance on the 1st, starting the month after that.
     Yearly (Silver and Gold): one payment covers the free period plus 12 paid months that start the next calendar month.
     No refunds; a yearly membership can move to a new boat and can be paused once for up to a month.
     Referral: 50% off the referrer's next month, up to $200, after the friend's second payment
       (a yearly friend: one month into their paid year). */
  function termsRules(v) { return RULES.terms.versions[v] || null; }
  function memberRules(m) { var v = m && m.billing && m.billing.terms; return termsRules(v) || termsRules('VC-TERMS-2026-12C'); }
  function addDays(iso, n) { var d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function endOfMonth(iso) { var y = +String(iso).slice(0, 4), mo = +String(iso).slice(5, 7); var d = new Date(Date.UTC(y, mo, 0, 12)); return d.toISOString().slice(0, 10); }
  function addMonths(ymStr, n) { var y = +ymStr.slice(0, 4), mo = +ymStr.slice(5, 7) - 1 + n; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + (mo < 9 ? '0' : '') + (mo + 1); }
  function monthlyFee(tier, len) { var t = RULES.tiers[tier]; if (!t) return 0; return round2(round2(t.perFt * num(len)) * t.washesPerMonth); }   // current terms: per-wash price x washes a calendar month
  /* opts.paidFirst: regular pricing, no free month (offer 'firstMonthPaid'): a customer inside the 12-month wait, or anyone
     enrolled without the offer (Bryce, Dec 21 2026: "No additional two-month upfront payment requirement"). Same schedule as the
     offer: the first N washes (freeDates, kept under that name so the planner, holds and reports work unchanged) are the first
     month, PAID, not complimentary. Monthly: the first payment is ONE month's price and covers the first month (its billing key
     is firstMonth, the month before paidMonth); billing on the 1st starts with paidMonth. Prepaid: the term's price covers the
     first month and the term's other months (term months in all), renewal at the end of the last. */
  function offerPlan(tier, len, firstDate, term, opts) {
    var t = RULES.tiers[String(tier || '').toLowerCase()]; if (!t || !firstDate) return null; var paidFirst = !!(opts && opts.paidFirst);
    var sch = offerSchedule(String(tier).toLowerCase(), firstDate, 1, { paidFirst: paidFirst }), paidMonth = sch.paid[0].month;
    var per = round2(t.perFt * num(len)), fee = monthlyFee(tier, len);
    // freeThrough: the planned day of the last complimentary wash; paidMonth: the billing month the first payment covers
    // the dates people see: weekends and the yearly holidays moved the way the Operations planner moves them (a regular wash day stays
    // in its month); one-off closures and full days can still move a wash when it is booked
    var shownFree = sch.free.map(function (d, i) { return i === 0 ? d : openDayNew(d, false); }), shownPaid = sch.paid[0].dates.map(function (d) { return openDayNew(d, true); });   // a paid wash stays in its month (or before it)
    var out = { terms: RULES.terms.current, offer: paidFirst ? 'firstMonthPaid' : 'firstMonthFree', freeFrom: firstDate, freeThrough: shownFree[shownFree.length - 1], freeDates: shownFree, firstPaidDates: shownPaid, freeWashes: paidFirst ? 0 : t.freeWashes, paidMonth: paidMonth, fee: fee, perWash: per };
    if (term) {
      if ((RULES.terms.versions[RULES.terms.current].prepaidTerms || []).indexOf(+term) < 0) return null;
      var q = prepaidQuote(tier, len, term); if (!q || !q.offered) return null;
      out.prepaid = { term: term, total: q.total, washes: q.washes, pct: q.pct, saving: q.saving, paidFrom: paidFirst ? String(firstDate).slice(0, 7) + '-01' : paidMonth + '-01', paidThrough: endOfMonth(addMonths(paidMonth, term - (paidFirst ? 2 : 1)) + '-01') };
      out.initial = { amount: q.total, month: paidMonth, fee: q.total, perWash: q.perWash, prepaid: true, covers: paidFirst ? 'first month and the rest of the term' : 'paid term' };
      out.renewal = out.prepaid.paidThrough;
    } else {
      out.initial = paidFirst ? { amount: fee, month: addMonths(paidMonth, -1), fee: fee, perWash: per, washes: 0, covers: 'first month' }
        : { amount: fee, month: paidMonth, fee: fee, perWash: per, washes: 0, covers: 'paid month' };
      out.nextBill = paidFirst ? paidMonth + '-01' : addMonths(paidMonth, 1) + '-01';
    }
    return out;
  }
  // is the first allocation of a new-offer membership complimentary? x: its billing, billing.offer, or an offerPlan result.
  // The free-month offer ('firstMonthFree', legacy 'first_month_free'; a stored offer without a kind is read as the free month,
  // so no existing member loses it) is; 'firstMonthPaid' (paid up front) is not. No offer at all: false.
  /* Bryce's approval of another free month (customer.offerApproval): counts only with who approved it, when, and not withdrawn.
     Only the Command Center administrator can write it (firestore.rules: Bryce's verified Google account; the app adds an
     admin check); the backend only reads it. */
  function offerApprovalValid(a) { return !!(a && a.at && a.by && !a.revokedAt); }
  function offerFree(x) { if (!x) return false; var o = x.offer && typeof x.offer === 'object' ? x.offer : typeof x.offer === 'string' || x.kind !== undefined ? x : null; if (!o) return false;
    var k = typeof o.offer === 'string' ? o.offer : o.kind; return k !== 'firstMonthPaid'; }
  /* The new-offer wash entitlement (Option B, approved Dec 15; even start "B2", built in preview Dec 15 on Bryce's approval),
     before weekend, holiday and capacity moves:
     • free: the first N washes (Silver 1, Gold 2, Platinum 4), all complimentary;
     • the first paid allocation: the next N washes, which the first payment covers (billing month = the month before T);
     • the free washes and the first paid allocation are spread evenly from the first wash to the first regular wash day of
       month T, then every billing month from T on is that calendar month's N regular wash days.
     T is the latest of the next four months whose even spacing is no longer than the plan's advertised average
     (365 / washes a year) and no shorter than 60% of it or the minimum gap (Silver 21, Gold 10, Platinum 5 days).
     Exact counts: N complimentary, then N per paid month; no prorating, no break in service and no crowding at the start. */
  function offerSchedule(tier, firstDate, paidMonths, opts) {
    var t = RULES.tiers[tier]; if (!t || !firstDate) return null; var N = t.washesPerMonth, a = +String(firstDate).slice(8, 10), avg = 365 / (12 * N);
    var lo = Math.max(0.6 * avg, MIN_GAP[tier]);
    var dayOf = function (ymS, d) { return ymS + '-' + (d < 10 ? '0' : '') + d; };
    var best = null, k, Tm, S, W, iv;
    for (k = 1; k <= 4; k++) { Tm = addMonths(firstDate.slice(0, 7), k); S = dayOf(Tm, slotDays(tier, a, Tm)[0]); W = daysBetween(firstDate, S); iv = W / (2 * N); if (iv >= lo && iv <= avg) best = { Tm: Tm, S: S, W: W }; }
    if (!best) for (k = 1; k <= 6 && !best; k++) { Tm = addMonths(firstDate.slice(0, 7), k); S = dayOf(Tm, slotDays(tier, a, Tm)[0]); W = daysBetween(firstDate, S); if (W / (2 * N) >= lo) best = { Tm: Tm, S: S, W: W }; }
    var even = [], i; for (i = 0; i < 2 * N; i++) even.push(addDays(firstDate, Math.round(i * best.W / (2 * N))));
    var eom = endOfMonth(addMonths(best.Tm, -1) + '-01'), g0 = 0; while (!isOpen(eom) && g0++ < 14) eom = addDays(eom, -1);   // the first paid washes stay inside (or before) the month the first payment covers, on or before its last open day
    if (even[2 * N - 1] > eom) { var W2 = daysBetween(firstDate, eom); if (W2 / (2 * N - 1) >= Math.min(0.6 * avg, 4)) { even = []; for (i = 0; i < 2 * N; i++) even.push(addDays(firstDate, Math.round(i * W2 / (2 * N - 1)))); } }
    // each spread wash on an open day (weekdays, not a yearly holiday) near its even day, never crowding the one before it
    for (i = 1; i < 2 * N; i++) {
      var tgt = even[i], prev = even[i - 1], pick = null;
      for (var need = Math.max(3, MIN_GAP[tier] - 1); need >= 3 && !pick; need--) for (var off = 0; off <= 3 && !pick; off++) [off, -off].forEach(function (o) { var x = addDays(tgt, o); if (!pick && isOpenNew(x) && daysBetween(prev, x) >= need && (i < N || x <= eom)) pick = x; });
      if (pick) even[i] = pick;
      else if (!newMemberDayOk(even[i])) even[i] = openDayNew(addDays(even[i], 1), i >= N);   // never on the 1st (billing day)
    }
    var paid = [{ month: addMonths(best.Tm, -1), dates: even.slice(N), spread: true }];
    // regular pricing, no free month (opts.paidFirst): the one up-front payment covers only the first month, so the paid month's
    // washes are billed on its 1st and must fall inside it: any spread wash before the 2nd moves forward, at least the minimum gap apart
    if (opts && opts.paidFirst) { var pm = paid[0].month, last = even[N - 1], ins = [];
      even.slice(N).forEach(function (d) { var x = d < pm + '-02' ? pm + '-02' : d, ref = ins.length ? ins[ins.length - 1] : last; if (daysBetween(ref, x) < MIN_GAP[tier]) x = addDays(ref, MIN_GAP[tier]); x = openDayNew(x, false); ins.push(x); });
      paid[0] = { month: pm, dates: ins, spread: true, moved: true }; }
    for (var j = 0; j < paidMonths - 1; j++) { var mo = addMonths(best.Tm, j); paid.push({ month: mo, dates: slotDays(tier, a, mo).map(function (d) { return dayOf(mo, d); }), spread: false }); }
    return { tier: tier, perMonth: N, free: even.slice(0, N), paid: paid };
  }
  /* Payment first (Bryce, Dec 15: "No successful payment, no service"), members under VC-TERMS-2026-12D on monthly billing.
     A paid wash is only ever dispatched once its billing month is paid (the first payment pays the free month's washes too).
     A failed payment on the 1st: every wash of that month is on hold, the customer is told by text and email; Boatyard is retried
     on the 3rd and the 7th. Paid by the 7th: service is restored and missed washes are made up as availability allows, that month.
     Still unpaid on the 8th: the month's remaining washes are removed, the month is not charged, nothing carries over; the
     membership stays, and the next billing cycle starts on the 1st. Two unpaid months in a row: flagged for Bryce to cancel.
     The 7 days are for keeping the membership, never for receiving service. Earlier members and yearly members keep their terms. */
  function failurePolicy(m) { var b = (m && m.billing) || {}; if (b.model !== 'monthly_advance') return null; var r = termsRules(b.terms); return (r && r.failedPayments) || null; }
  function monthPaid(m, ym) { return (((m && m.billing) || {}).payments || []).some(function (p) { return p && !p.voided && p.month === ym; }); }
  function failureStatus(m, today) {   // every failure with a month: recovery (to the 7th) | suspend (the 8th or later, not yet applied) | suspended | resolved (paid)
    var pol = failurePolicy(m); if (!pol) return [];
    return (((m.billing || {}).failures) || []).filter(function (f) { return f && f.month; }).map(function (f) {
      var ym = String(f.month).slice(0, 7), d1 = ym + '-01', cut = addDays(d1, pol.suspendOnDay - 1);   // the billing date is the 1st: retries the 3rd and 7th, removal the 8th
      var stage = f.suspendedAt ? 'suspended' : (f.resolved || monthPaid(m, ym)) ? 'resolved' : today >= cut ? 'suspend' : 'recovery';
      return { month: ym, at: d1, retries: pol.retryDays.map(function (n) { return addDays(d1, n - 1); }), suspendOn: cut, stage: stage, f: f };
    });
  }
  // a wash that may not be dispatched or done: its billing month is not paid (free washes: until the first payment, the membership stays pending)
  function washOnHold(m, j) {
    if (!failurePolicy(m) || !j || j.test) return false;
    if (j.complimentary || j.alloc === 'free') return m.status !== 'active';
    var ym = j.alloc || String(((j.schedule || [])[0] || {}).date || j.due || '').slice(0, 7); if (!ym) return false;
    return !monthPaid(m, ym);
  }
  // the membership's payment state today: active | payment_pending | suspended | paused | cancelled
  function payState(m, today) {
    if (!m) return null; if (m.status === 'cancelled') return 'cancelled'; if (m.status === 'pending') return 'payment_pending'; if (m.status === 'paused') return 'paused';
    var pol = failurePolicy(m); if (!pol) return 'active';
    var ym = String(today).slice(0, 7), b = m.billing || {}, ini = (b.initial && b.initial.month) || '';
    if (ym <= ini || monthPaid(m, ym)) return 'active';
    var st = failureStatus(m, today).filter(function (x) { return x.month === ym; })[0];
    if (st && (st.stage === 'suspended' || st.stage === 'suspend')) return 'suspended';
    return 'payment_pending';   // due on the 1st and not recorded yet, or failed and in its 7 days
  }
  function unpaidMonthsInRow(m) {   // the longest run of consecutive suspended (unpaid) billing months, ending at the latest one
    var ms = failureStatus(m, '9999-12-31').filter(function (x) { return x.stage === 'suspended'; }).map(function (x) { return x.month; }).sort(); if (!ms.length) return 0;
    var n = 1; for (var i = ms.length - 1; i > 0 && addMonths(ms[i - 1], 1) === ms[i]; i--) n++; return n;
  }
  // the cancellation flag for Bryce: two unpaid months in a row, or two unpaid months within any six (Bryce, Dec 15: no alternating free pause)
  function unpaidFlag(m) {
    var pol = failurePolicy(m); if (!pol) return null;
    var ms = failureStatus(m, '9999-12-31').filter(function (x) { return x.stage === 'suspended'; }).map(function (x) { return x.month; }).sort(); if (ms.length < 2) return null;
    var last = ms[ms.length - 1], run = unpaidMonthsInRow(m);
    if (run >= pol.cancelAfterUnpaidMonths) return { month: last, why: run + ' unpaid months in a row' };
    var f = pol.flagUnpaid || {}, from = addMonths(last, -((f.withinMonths || 6) - 1)), n = ms.filter(function (x) { return x >= from; }).length;
    if (f.count && n >= f.count) return { month: last, why: n + ' unpaid months within ' + (f.withinMonths || 6) + ' months' };
    return null;
  }
  /* new members (terms with noWashOnDayOfMonth, Bryce Dec 15): no wash of any kind on the 1st (billing day): first, complimentary,
     paid, make-up or rescheduled. Members under earlier terms keep their schedules (the 1st stays a normal day for them). */
  function newMemberDayOk(d, version) { var r = termsRules(version || RULES.terms.current) || {}; return !r.noWashOnDayOfMonth || +String(d).slice(8, 10) !== r.noWashOnDayOfMonth; }
  function isOpenNew(d) { return isOpen(d) && newMemberDayOk(d); }
  function openDayNew(d, keepMonth) {   // openDay for a new member: also never the 1st
    var x = d, g = 0; while (!isOpenNew(x) && g++ < 14) x = addDays(x, 1);
    if (keepMonth && x.slice(0, 7) !== d.slice(0, 7)) { x = d; g = 0; while (!isOpenNew(x) && g++ < 14) x = addDays(x, -1); }
    return x;
  }
  function isOpen(d) { var w = new Date(d + 'T12:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !yearlyClosure(d); }
  function openDay(d, keepMonth) {   // the next open weekday; keepMonth: if that leaves the month, the previous open weekday instead
    var x = d, g = 0; while (!isOpen(x) && g++ < 14) x = addDays(x, 1);
    if (keepMonth && x.slice(0, 7) !== d.slice(0, 7)) { x = d; g = 0; while (!isOpen(x) && g++ < 14) x = addDays(x, -1); }
    return x;
  }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  /* new-offer wash days in a calendar month (Silver 1, Gold 2, Platinum 4), anchored on the first wash's day of the month:
     Silver that day (the month's last day if shorter); Gold that day and 14 days on; Platinum every 7 days, wrapping inside the month */
  function slotDays(tier, anchorDay, ymStr) {
    var t = RULES.tiers[tier]; if (!t) return []; var dim = +endOfMonth(ymStr + '-01').slice(8), a = Math.max(1, Math.min(31, +anchorDay || 1)), out = [];
    // never the 1st (Bryce, Dec 15): that's billing day, and payment first means a wash waits until the payment is recorded
    if (t.washesPerMonth === 1) return [Math.max(2, Math.min(a, dim))];
    var r = (a - 1) % t.stepDays;   // the same positions every month (Gold every 14 days, Platinum every 7), all inside the first 28 days
    for (var k = 0; k < t.washesPerMonth; k++) out.push(Math.max(2, r + 1 + k * t.stepDays));
    return out;
  }
  // minimum days between two washes, so a wash never comes right after the previous one (Silver 21, Gold 10, Platinum 5)
  var MIN_GAP = { silver: 21, gold: 10, platinum: 5 };
  function slotDates(tier, firstDate, n) {   // the first wash, then the next wash days at least the minimum gap apart (before weekend moves)
    var a = +String(firstDate).slice(8, 10), ymS = String(firstDate).slice(0, 7), out = [firstDate];
    for (var g = 0; g < 60 && out.length < n; g++, ymS = addMonths(ymS, 1)) slotDays(tier, a, ymS).forEach(function (d) { var x = ymS + '-' + (d < 10 ? '0' : '') + d; if (out.length < n && x > out[out.length - 1] && daysBetween(out[out.length - 1], x) >= MIN_GAP[tier]) out.push(x); });
    return out;
  }

  /* the latest day a new member's first wash can be (terms with firstWashWithinMonths): one month from enrolling, the same
     date next month or that month's last day; null for earlier terms */
  function firstWashBy(enrolled, version) {
    var n = (termsRules(version) || {}).firstWashWithinMonths; if (!n || !enrolled) return null;
    var e = String(enrolled).slice(0, 10), ymS = addMonths(e.slice(0, 7), n), last = endOfMonth(ymS + '-01'), d = ymS + '-' + e.slice(8, 10); return d > last ? last : d;
  }
  /* the days closed every year (rules.closedEveryYear): the holiday's name, or null. One-off closures are kept in Operations settings. */
  function yearlyClosure(dateStr) {
    var y = +String(dateStr).slice(0, 4), mo = +String(dateStr).slice(5, 7), d = +String(dateStr).slice(8, 10); if (!y || !mo || !d) return null;
    var w = new Date(Date.UTC(y, mo - 1, d, 12)).getUTCDay(), dim = new Date(Date.UTC(y, mo, 0, 12)).getUTCDate();
    for (var i = 0; i < RULES.closedEveryYear.length; i++) { var h = RULES.closedEveryYear[i]; if (h.month !== mo) continue;
      if (h.day && h.day === d) return h.name;
      if (h.weekday !== undefined && h.weekday === w && (h.nth === -1 ? d + 7 > dim : Math.ceil(d / 7) === h.nth)) return h.name; }
    return null;
  }
  function complimentary(job) { return !!(job && job.complimentary); }   // a complimentary wash is marked on the wash itself (the first N of a new member)
  /* Another free month (Bryce, Dec 21 2026, terms 12F): a customer who received a complimentary month waits 12 months from
     that membership's effective cancellation date; they can rejoin at regular pricing at any time. Tracked by customer: mems
     are every membership matched to the customer (Growth customer, phone or email), any boat. "Received" = a free-month
     membership that started (a payment recorded or ever active); one cancelled before it began gave nothing. A membership
     that is still current (not cancelled) holds the wait open: it starts at cancellation. Returns { ok, until, why, ids }. */
  function addMonthsDate(iso, n) { var d = String(iso).slice(0, 10), ym2 = addMonths(d.slice(0, 7), n), last = +endOfMonth(ym2 + '-01').slice(8, 10); var day = Math.min(+d.slice(8, 10), last); return ym2 + '-' + (day < 10 ? '0' : '') + day; }
  function offerReceived(m) { var b = (m && m.billing) || {}; if (!b.offer || !offerFree(b)) return false;
    return (b.payments || []).some(function (p) { return p && !p.voided; }) || m.status === 'active' || m.status === 'paused' || (m.statusHistory || []).some(function (h) { return h && (h.status === 'active' || h.status === 'paused'); }); }
  function offerWait(mems, today, version) {
    var r = termsRules(version || RULES.terms.current) || {}, n = r.offerWaitMonths || 12, until = null, ids = [], open = [];
    (mems || []).forEach(function (m) { if (!m || m.test || m.pilot || !offerReceived(m)) return;
      if (m.status !== 'cancelled') { open.push(m.id); return; }
      var eff = (m.cancelRequest && m.cancelRequest.effective) || (m.cancelledAt ? new Date(m.cancelledAt).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) : null);
      if (!eff) { open.push(m.id); return; }
      var u = addMonthsDate(eff, n); if (u > today) { ids.push(m.id); if (!until || u > until) until = u; } });
    if (open.length) return { ok: false, until: null, ids: open, why: 'already received a free month on a current membership: the ' + n + '-month wait starts when it is cancelled' };
    if (until) return { ok: false, until: until, ids: ids, why: 'received a free month: eligible again on ' + until + ' (' + n + ' months after cancellation)' };
    return { ok: true, until: null, ids: [], why: null };
  }
  function refundFor(m, completed) { return memberRules(m).refunds === 'none' ? 0 : prepaidRefund(m, completed); }
  /* when a cancellation takes effect. Earlier terms: the 1st of next month, as before. New offer (12D): never before the end of
     what the member has paid for (cancel before the next billing date and keep the month already paid; a yearly membership
     runs to the end of its paid year). */
  function cancelEffective(m, today) {
    var b = (m && m.billing) || {}, base = firstOfNext(today);
    if (!b.offer) return base;
    if (b.model === 'prepaid') { if (!(b.payments || []).some(function (p) { return !p.voided; }) || !b.renewal) return base; var y = addDays(b.renewal, 1); return y > base ? y : base; }
    var months = (b.payments || []).filter(function (p) { return !p.voided && p.month; }).map(function (p) { return String(p.month).slice(0, 7); }).sort();
    if (!months.length) return base;
    var after = addMonths(months[months.length - 1], 1) + '-01'; return after > base ? after : base;
  }
  /* plan changes for month-to-month members (approved Dec 15): they start with the next billing month that isn't paid yet,
     so paid months keep the washes they were paid for, nothing is billed twice, nothing is repriced backwards, and no new
     complimentary month is given. Returns 'YYYY-MM'. */
  function planChangeEffective(m, today) {
    var b = (m && m.billing) || {}, next = addMonths(String(today).slice(0, 7), 1);
    var paid = (b.payments || []).filter(function (p) { return !p.voided && p.month; }).map(function (p) { return String(p.month).slice(0, 7); }).sort();
    var after = paid.length ? addMonths(paid[paid.length - 1], 1) : next;
    return after > next ? after : next;
  }
  function feeFor(m, ymStr) { var b = (m && m.billing) || {}, c = b.planChange; return c && ymStr >= c.effective ? num(c.fee) : num(b.monthly); }
  /* the one availability record (approved Dec 15): every closed day (yearly holidays + one-off closures from Operations) for
     the next 400 days and every fully booked day in the next 45, published read-only as public_availability/current so the
     website reads the same days the Command Center schedules by. Dates and closure names only: no customer data. */
  function availabilityDoc(oneOffs, washesOn, cap, today) {
    var closed = [], full = [], byDate = {}; (oneOffs || []).forEach(function (x) { if (x && x.date) byDate[x.date] = 'Closed'; });
    for (var i = 0; i <= 400; i++) { var d = addDays(today, i), y = yearlyClosure(d); if (y || byDate[d]) closed.push({ date: d, note: y || byDate[d] }); }
    for (var k = 1; k <= 45; k++) { var x = addDays(today, k), w = new Date(x + 'T12:00:00Z').getUTCDay(); if (w === 0 || w === 6 || yearlyClosure(x) || byDate[x]) continue; if (washesOn(x) >= cap) full.push(x); }
    return { v: 1, from: today, through: addDays(today, 400), closed: closed, full: full };   // capacity is used above to find full days, never published
  }
  function referralRewardMonth(referrerMonthly) { var r = RULES.referral.month50; return round2(Math.min(r.cap, num(referrerMonthly) * r.pct / 100)); }
  function firstOfNext(d) { var y = +String(d).slice(0, 4), mo = +String(d).slice(5, 7); mo++; if (mo > 12) { mo = 1; y++; } return y + '-' + (mo < 10 ? '0' : '') + mo + '-01'; }
  return { offerApprovalValid: offerApprovalValid, RULES: RULES, newMemberDayOk: newMemberDayOk, isOpenNew: isOpenNew, openDayNew: openDayNew, unpaidFlag: unpaidFlag, monthPaid: monthPaid, washOnHold: washOnHold, payState: payState, failurePolicy: failurePolicy, failureStatus: failureStatus, unpaidMonthsInRow: unpaidMonthsInRow, availabilityDoc: availabilityDoc, planChangeEffective: planChangeEffective, feeFor: feeFor, openDay: openDay, offerSchedule: offerSchedule, daysBetween: daysBetween, yearlyClosure: yearlyClosure, firstWashBy: firstWashBy, slotDays: slotDays, slotDates: slotDates, washesFor: washesFor, offerMonthly: offerMonthly, memberWashesPerYear: memberWashesPerYear, cancelEffective: cancelEffective, offerWait: offerWait, offerReceived: offerReceived, addMonthsDate: addMonthsDate, addDays: addDays, termsRules: termsRules, memberRules: memberRules, offerPlan: offerPlan, offerFree: offerFree, complimentary: complimentary, refundFor: refundFor, referralRewardMonth: referralRewardMonth, monthlyFee: monthlyFee, endOfMonth: endOfMonth, addMonths: addMonths, PREPAID: PREPAID, PREPAID_OFFERED: PREPAID_OFFERED, ANNUAL_BENEFITS: ANNUAL_BENEFITS, prepaidQuote: prepaidQuote, isPrepaid: isPrepaid, prepaidRefund: prepaidRefund, memberBenefits: memberBenefits, MEMBER_DETAILING: MEMBER_DETAILING, MEMBER_WAIT_DAYS: MEMBER_WAIT_DAYS, REFERRAL: REFERRAL, referralReward: referralReward, isNew: isNew, initialCharge: initialCharge, firstOfNext: firstOfNext, ym: ym, round2: round2, createdMs: createdMs, TIER_WASHES: TIER_WASHES, tierOf: tierOf, washesPerYear: washesPerYear, perWash: perWash, monthly: monthly, hasCustom: hasCustom, flags: flags };
})();
if (typeof self !== 'undefined') self.VesselCare = VesselCare;
