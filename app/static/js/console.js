/* GoldenHour ops console: Inbox, Case (live trace, decision card, redaction view, approvals, outbox),
   Dashboard and Audit. Vanilla JS; the role switcher sends X-Role on every request. */
(() => {
  const { api, inr, esc, icon, dial, toast, caption, countUp, sleep } = GH;
  const $ = (sel, root = document) => root.querySelector(sel);
  const S = { meta: null, cases: [], tab: 'inbox', caseId: null, view: null, events: [], es: null, docMode: 'original', charts: {}, draft: {}, demo: false,
    filter: 'ALL', known: new Set(), fresh: new Set(), ticker: [], desk: null, feedOffset: 0, auditNew: 0, timers: {},
    limit: 80, tickerShown: 0, traceShown: 0, lastSig: null, dash: null, dashSeen: false };
  const PAGE = 80;

  const AGENTS = [
    { id: 'intake', name: 'Intake Agent', role: 'Redact PHI · screen injection · extract', icon: 'i-scan' },
    { id: 'policy', name: 'Policy Agent', role: 'Policy terms · claim history · rule engine', icon: 'i-shield' },
    { id: 'docs', name: 'Docs & Coding Agent', role: 'Package · required documents · benchmark', icon: 'i-clipboard' },
    { id: 'risk', name: 'Risk Agent', role: 'Rule signals · rationale', icon: 'i-radar' },
    { id: 'orchestrator', name: 'Orchestrator', role: 'Decision policy · grounded explanation', icon: 'i-flow' },
    { id: 'action', name: 'Action Agent', role: 'Action Gateway · letters · notices', icon: 'i-send' },
  ];
  // Every state has a word and, for positive, critical and waiting states, an icon (DESIGN.md §3.6): never colour alone.
  const STATUS = {
    NEW: ['neutral', 'New'], PROCESSING: ['working', 'Agents working'], AWAITING_APPROVAL: ['attention', 'Awaiting sign-off'],
    ESCALATED: ['critical', 'With Medical Officer', 'i-alert'], QUERY_RAISED: ['waiting', 'Query to hospital', 'i-pause'],
    APPROVED: ['positive', 'Approved', 'i-check'], PARTIALLY_APPROVED: ['partial', 'Partially approved', 'i-check'],
    DENIED: ['critical', 'Not approved', 'i-x'],
  };
  const STEP = {
    redact_phi: 'Redact PHI', injection_screen: 'Injection screen', extract_case: 'Extract case', coverage_review: 'Coverage review',
    rules_engine: 'Rule engine', coding_review: 'Coding review', documentation_check: 'Documentation check', cost_benchmark: 'Cost benchmark',
    rule_signals: 'Risk signals', rationale: 'Risk rationale', decision_policy: 'Decision policy', explain_decision: 'Explain decision',
    route_to_processor: 'Route to Processor', send_hospital_query: 'Query hospital', escalate_to_medical_officer: 'Escalate to MO',
    send_authorization_letter: 'Authorization letter', send_denial_letter: 'Decision letter', notify_hospital: 'Notify hospital',
    notify_patient: 'SMS patient', status_update: 'Status update', auto_execute: 'Auto-execute (level 3)', blocked: 'Blocked by gateway', start: 'Pipeline start', resume: 'Resume from saved state',
    settled: 'Settled', paused: 'Paused (waiting on hospital)', hospital_upload: 'Hospital upload', step_failed: 'Step failed', tool_call: 'Tool call',
  };
  const LEVEL = {
    1: 'every decision needs a human; nothing is pre-filled',
    2: 'clean cases up to the desk threshold get a pre-filled, one-click sign-off',
    3: 'clean cases up to the desk threshold auto-execute, 10% sampled for post-audit',
  };
  const levelLine = (level) => `Autonomy level ${level}: ${LEVEL[level]}`;
  function autoExecuted(r) {
    const n = (r && r.auto_executed || []).length;
    return n ? ` ${n} waiting clean case${n > 1 ? 's were' : ' was'} auto-executed now${r.post_audit_sampled ? ` (${r.post_audit_sampled} sampled for post-audit)` : ''}.` : '';
  }
  const marker = (status) => {
    const [tone, label, ic] = STATUS[status] || ['neutral', status];
    return `<span class="status s-${tone}">${ic ? icon(ic, 'sm') : '<span class="dot" aria-hidden="true"></span>'}${label}</span>`;
  };
  const riskClass = (s) => (s == null ? '' : s >= 60 ? 'high' : s >= 30 ? 'medium' : 'low');
  const riskHtml = (s) => (s == null ? '<span class="risk">—</span>'
    : `<span class="risk r-${riskClass(s)}">${s}${s >= 60 ? '<span class="sr-only"> (high risk)</span>' : ''}</span>`);
  const roleLabel = (r) => ({ PROCESSOR: 'Processor', MEDICAL_OFFICER: 'Medical Officer', AUDITOR: 'Auditor', ADMIN: 'Admin', SYSTEM: 'GoldenHour agent', HOSPITAL: 'Hospital' }[r] || r);
  const ROLE = { fast: 'fast model', reason: 'reasoning model', guard: 'guard model', regex: 'regex' };
  const modelChip = (m) => {
    if (!m) return '';
    if (m.startsWith('replay_miss')) return '<span class="k" style="color:var(--color-critical)">replay miss</span>';
    const [src, name] = m.includes(':') ? m.split(':') : ['', m];
    const label = { mock: 'simulated' }[src] || src;
    return `<span class="k">${esc((label ? label + ' · ' : '') + (ROLE[name] || name))}</span>`;
  };

  // ------------------------------------------------------------------ smooth updates
  // Your own changes (tab, role, filter, document view, theme) cross-fade with the View Transitions API where
  // the browser has it. Live updates patch the DOM in place, so nothing on screen jumps or re-animates.
  function smooth(fn) {
    if (GH.reduced || !document.startViewTransition) { fn(); return Promise.resolve(); }
    try {
      const vt = document.startViewTransition(fn);
      vt.ready.catch(() => {});  // a newer transition skips this one; its DOM update still runs
      return vt.updateCallbackDone.then(() => vt.finished).catch(() => {});
    } catch (e) { fn(); return Promise.resolve(); }
  }
  function htmlToEl(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  const refreshSoon = () => later('refresh', 40, () => refresh(true));

  // ------------------------------------------------------------------ boot + header
  async function loadMeta() {
    S.meta = await api('GET', '/api/meta');
    paintBadge();
    const sel = $('#role');
    if (!sel.options.length) {
      sel.innerHTML = S.meta.roles.map((r) => `<option value="${r.id}">${esc(r.label)}${r.phi_access ? '' : ' (no PHI)'}</option>`).join('');
    }
    sel.value = GH.state.role;
    if (S.meta.feed) S.feedOffset = S.meta.feed.now * 1000 - Date.now();
    paintAutonomy();
  }
  function paintAutonomy() {
    document.querySelectorAll('#autonomy button').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.level) === S.meta.autonomy_level));
    });
    $('#kill').setAttribute('aria-pressed', String(S.meta.kill_switch));
    $('#kill').title = S.meta.kill_switch ? 'Release the kill switch (Admin control)' : 'Kill switch: force autonomy level 1 (Admin control)';
    $('#kill-banner').hidden = !S.meta.kill_switch;
  }
  // Autonomy and the kill switch are Admin controls: clicking one switches the demo role to Admin.
  // The server still enforces the permission (pack.yaml), so the action is audited as demo.admin.
  function ensureAdmin() {
    if (GH.state.role === 'ADMIN') return;
    setRole('ADMIN');
    toast('Autonomy and the kill switch are Admin controls, so the demo role is now <b>Admin</b>.');
  }
  function setRole(role) {
    if (GH.state.role === role) return;
    GH.state.role = role;
    GH.store.set('gh.role', role);
    $('#role').value = role;
    paintAutonomy();
    refreshSoon();
  }
  // Theme and presentation are independent. Charts read colours from CSS tokens, so they redraw on either change.
  function redrawCharts() {
    if (S.dash && $('#dash-kpis')) { Object.values(S.charts).forEach((c) => c.destroy()); S.charts = {}; drawCharts(S.dash, false); }
  }
  function paintThemeButton() {
    const b = $('#theme');
    const light = GH.theme() === 'light';
    b.setAttribute('aria-pressed', String(light));
    b.title = light ? 'Switch to the dark theme' : 'Switch to the light theme';
    b.querySelector('use').setAttribute('href', `/static/vendor/icons.svg#${light ? 'i-moon' : 'i-sun'}`);
  }
  function bindHeader() {
    paintThemeButton();
    $('#theme').addEventListener('click', () => smooth(() => {
      GH.setTheme(GH.theme() === 'light' ? 'dark' : 'light');
      paintThemeButton();
      redrawCharts();
    }));
    $('#role').addEventListener('change', (e) => setRole(e.target.value));
    document.querySelectorAll('#autonomy button').forEach((b) => b.addEventListener('click', async () => {
      ensureAdmin();
      try {
        const r = await api('POST', '/api/admin/autonomy', { level: Number(b.dataset.level) });
        await loadMeta();
        toast(S.meta.kill_switch ? `Autonomy level ${b.dataset.level} saved; the kill switch still forces level 1.`
          : `${levelLine(S.meta.autonomy_level)}.${autoExecuted(r)}`);
        refreshSoon();
      } catch (e) { toast(esc(e.message), 'err'); }
    }));
    const kill = async (engaged) => {
      ensureAdmin();
      try {
        const r = await api('POST', '/api/admin/kill-switch', { engaged });
        await loadMeta();
        toast(engaged ? 'Kill switch engaged: autonomy forced to level 1.' : `Kill switch released. ${levelLine(S.meta.autonomy_level)}.${autoExecuted(r)}`, engaged ? 'err' : 'ok');
        refreshSoon();
      } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
    };
    $('#kill').addEventListener('click', () => kill(!S.meta.kill_switch));
    $('#kill-release').addEventListener('click', () => kill(false));
    const present = $('#present');
    present.setAttribute('aria-pressed', String(document.documentElement.classList.contains('presentation')));
    present.addEventListener('click', () => smooth(() => {
      const on = document.documentElement.classList.toggle('presentation');
      present.setAttribute('aria-pressed', String(on));
      GH.store.set('gh.present', on ? '1' : '0');
      redrawCharts();
    }));
    $('#demo').addEventListener('click', () => guidedDemo());
  }

  function route() {
    const [tab, id] = (location.hash.replace(/^#\/?/, '') || 'inbox').split('/');
    const next = ['inbox', 'case', 'dashboard', 'audit'].includes(tab) ? tab : 'inbox';
    const moved = next !== S.tab;
    S.tab = next;
    // The first route at page load has nothing to cross-fade from, so it paints directly (no transition overlay).
    const show = S.routed ? smooth : (fn) => { fn(); return Promise.resolve(); };
    S.routed = true;
    show(() => {
      document.querySelectorAll('.tab').forEach((t) => {
        if (t.dataset.tab === S.tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
        if (t.dataset.tab === 'case') t.setAttribute('href', S.caseId || id ? `#/case/${id || S.caseId}` : '#/case');
      });
      document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${S.tab}`; });
      if (moved) window.scrollTo({ top: 0 });
    });
    if (S.tab !== 'case' && S.es) { S.es.close(); S.es = null; }
    if (S.tab === 'inbox') renderInbox();
    if (S.tab === 'case') openCase(id || S.caseId);
    if (S.tab === 'dashboard') renderDashboard();
    if (S.tab === 'audit') renderAudit();
  }
  async function refresh(user = false) {
    if (S.tab === 'inbox') await renderInbox(user);
    if (S.tab === 'case' && S.caseId) await reloadCase(user);
    if (S.tab === 'dashboard') await renderDashboard(true, user);
    if (S.tab === 'audit') await renderAudit(null, user);
  }
  // ------------------------------------------------------------------ inbox
  async function loadCases() {
    S.cases = await api('GET', '/api/cases');
    const waiting = S.cases.filter((c) => c.status === 'AWAITING_APPROVAL' || c.status === 'ESCALATED').length;
    const badge = $('#inbox-count');
    badge.hidden = !waiting;
    badge.textContent = waiting;
    return S.cases;
  }
  async function renderInbox(user = false) {
    const root = $('#view-inbox');
    if (!root.querySelector('#case-list')) {
      root.innerHTML = inboxShell();
      if (!root.dataset.bound) { bindInbox(root); root.dataset.bound = '1'; }
    }
    try { await loadCases(); } catch (e) { root.innerHTML = errorCard(e, null); return; }
    if (user) await smooth(() => paintInbox(root, false)); else paintInbox(root, true);
  }
  function inboxShell() {
    return `<div class="view-head"><div><h1>Inbox</h1><p class="lede" id="inbox-lede">&nbsp;</p></div>
        <div class="actions"><button class="btn" id="process-all">${icon('i-play', 'sm')}Process all new</button>
          <button class="btn danger" id="reset">${icon('i-refresh', 'sm')}Reset demo</button></div></div>
      <section class="live-panel feed" aria-label="Incoming requests"><div class="lp-head" id="lp-head"></div><div id="lp-progress"></div>
        <ol class="ticker feed-log" id="ticker"></ol><p class="feed-note" id="feed-note"></p></section>
      <div class="queue-strip" role="group" aria-label="Filter the inbox" id="filters"></div>
      <div class="panel case-table">
        <div class="list-head" aria-hidden="true"><span class="c-dial">SLA</span><span class="c-req">Request</span><span class="c-pat">Patient</span><span class="c-amt r">Amount</span><span>Status</span><span class="c-risk r">Risk</span><span></span></div>
        <div class="case-list" id="case-list">${[1, 2, 3, 4, 5].map(() => '<div class="skeleton" style="height:52px;margin:6px 20px"></div>').join('')}</div>
        <div class="list-more" id="list-more"></div></div>`;
  }
  function bindInbox(root) {
    root.addEventListener('click', async (e) => {
      const t = e.target;
      const proc = t.closest('[data-process]');
      if (proc) { e.stopPropagation(); await processCase(proc.dataset.process); location.hash = `#/case/${proc.dataset.process}`; return; }
      const f = t.closest('.filter');
      if (f) { S.filter = f.dataset.filter; S.limit = PAGE; smooth(() => paintInbox(root, false)); return; }
      if (t.closest('#process-all')) {
        const fresh = S.cases.filter((c) => c.status === 'NEW');
        for (const c of fresh) await processCase(c.case_id, true);
        toast(fresh.length ? `Started agents on ${fresh.length} case(s).` : 'No new cases to process.');
        return;
      }
      if (t.closest('#reset')) { resetDemo(); return; }
      if (t.closest('#feed-toggle')) { toggleFeed(); return; }
      if (t.closest('#day-replay')) { replayDay(); return; }
      if (t.closest('#show-more')) { S.limit = Infinity; smooth(() => paintInbox(root, false)); return; }
      if (t.closest('#show-less')) { S.limit = PAGE; smooth(() => paintInbox(root, false)); return; }
      const row = t.closest('.case-row');
      if (row) location.hash = `#/case/${row.dataset.id}`;
    });
  }
  function paintInbox(root, flash) {
    if (!$('#case-list', root)) return;
    const count = (s) => S.cases.filter((c) => c.status === s).length;
    const need = count('AWAITING_APPROVAL') + count('ESCALATED');
    const decided = S.cases.filter((c) => c.decided_at).length;
    const order = { NEW: 0, PROCESSING: 1, ESCALATED: 2, AWAITING_APPROVAL: 3, QUERY_RAISED: 4 };
    const firstPaint = !S.known.size;
    S.fresh = new Set(firstPaint ? [] : S.cases.filter((c) => !S.known.has(c.case_id)).map((c) => c.case_id));
    S.cases.forEach((c) => S.known.add(c.case_id));
    const generated = (c) => c.source === 'feed' || c.source === 'day';
    const match = (c) => S.filter === 'ALL' || (S.filter === 'FEED' ? generated(c) : c.status === S.filter);
    const rows = S.cases.filter(match).sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || (a.hero || 'Z').localeCompare(b.hero || 'Z') || b.received_at - a.received_at);
    const shown = rows.slice(0, S.limit);
    $('#inbox-lede').innerHTML = `${S.cases.length} cashless requests · <b>${need}</b> need a human now · ${decided} decided · IRDAI window ${S.meta.sla_minutes} min`;
    const filters = [['ALL', 'All', S.cases.length],
      ...['NEW', 'AWAITING_APPROVAL', 'ESCALATED', 'QUERY_RAISED', 'APPROVED', 'PARTIALLY_APPROVED', 'DENIED'].map((s) => [s, STATUS[s][1], count(s)]),
      ['FEED', 'Feed and replay', S.cases.filter(generated).length]];
    const fmark = (key) => (STATUS[key] ? `<span class="fdot t-${STATUS[key][0]}" aria-hidden="true"></span>` : '');
    $('#filters').innerHTML = filters.map(([key, label, n]) => `<button class="filter" data-filter="${key}" aria-pressed="${S.filter === key}">${fmark(key)}${label} <span class="num">${n}</span></button>`).join('');
    const list = $('#case-list');
    if (shown.length) patchRows(list, shown, flash && !firstPaint);
    else list.innerHTML = empty('i-inbox', S.filter === 'ALL' ? 'No requests in the queue' : 'Nothing matches this filter', S.filter === 'ALL' ? 'New hospital requests will appear here as they arrive.' : 'Choose another filter, or All.');
    $('#list-more').innerHTML = rows.length > shown.length ? `<button class="btn ghost" id="show-more">Show all ${rows.length} requests</button>`
      : rows.length > PAGE ? '<button class="btn ghost" id="show-less">Show fewer</button>' : '';
    paintLivePanel();
    paintTicker();
  }
  const rowSig = (c) => JSON.stringify([c.status, c.running, c.patient, c.recommendation, c.recommended_amount, c.final_amount,
    c.risk_score, c.injection, c.override, c.decided_at, c.sla.paused, c.source, c.hero, c.run_mode, c.case_id === S.caseId]);
  function patchRows(list, rows, flash) {
    [...list.children].forEach((el) => { if (!el.dataset.id) el.remove(); });
    const existing = new Map([...list.children].map((el) => [el.dataset.id, el]));
    let prev = null;
    for (const c of rows) {
      const sig = rowSig(c);
      let el = existing.get(c.case_id);
      existing.delete(c.case_id);
      if (el && el.dataset.sig === sig) {
        GH.syncDial(el.querySelector('.dial'), c.sla);
      } else {
        const next = htmlToEl(caseRow(c));
        next.dataset.sig = sig;
        if (el) { if (flash) next.classList.add('changed'); el.replaceWith(next); }
        el = next;
      }
      const want = prev ? prev.nextElementSibling : list.firstElementChild;
      if (el !== want) list.insertBefore(el, want);
      prev = el;
    }
    existing.forEach((el) => el.remove());
  }
  // ------------------------------------------------------------------ live desk feed
  const clockMin = (ts) => new Date(ts * 1000).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  function paintLivePanel() {
    const head = $('#lp-head');
    if (!head) return;
    const f = (S.meta && S.meta.feed) || {};
    const day = f.day && f.day.active ? f.day : null;
    const on = !!f.enabled;
    const pill = `<h2 class="lp-title">${day ? 'Day replay' : on ? 'Incoming requests' : 'Feed paused'}</h2>`;
    const state = day ? `<span class="feed-state">replaying · <b>${clockMin(day.sim_now)}</b> · ${day.arrivals_done}/${day.arrivals_total}</span>`
      : on ? `<span class="feed-state"><span class="feed-next" id="feed-next"></span><span class="next-bar" aria-hidden="true"><i id="next-fill"></i></span></span>`
        : '<span class="feed-state">no new requests arriving</span>';
    const text = day
      ? `Replaying the last 24 hours on a simulated clock: <b class="mono">${clockMin(day.sim_now)}</b> · ${day.arrivals_done} of ${day.arrivals_total} requests${day.mode === 'paced' ? ` · about ${day.minutes} min end to end` : ' · catching up as fast as the server allows'}`
      : on ? `New hospital requests arrive at random, about one every ${Math.round(f.interval_s || 40)} s. Each lands as New and the agents pick it up within seconds${f.live_per_hour ? `; up to ${f.live_per_hour} an hour run on the live model` : ''}${f.simulate_desk ? '. A simulated desk signs generated cases off within minutes' : ''}.`
        : 'No new requests are arriving.';
    const note = $('#feed-note');
    if (note) note.innerHTML = text;
    head.innerHTML = `${pill}${state}<span class="lp-actions">
      ${day ? '' : `<button class="btn sm" id="day-replay" title="Play the last 24 hours on a simulated clock">${icon('i-clock', 'sm')}Replay the day</button>`}
      <button class="btn sm" id="feed-toggle">${icon(on ? 'i-pause' : 'i-play', 'sm')}${on ? 'Pause feed' : 'Resume feed'}</button></span>`;
    $('#lp-progress').innerHTML = day ? `<div class="day-progress" role="progressbar" aria-valuenow="${Math.round(day.progress * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="transform:scaleX(${day.progress.toFixed(3)})"></i></div>` : '';
    paintFeedNext();
  }
  const clockSec = (ts) => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function tickerTime(ts) {
    return Date.now() / 1000 - ts > 3600 ? clockMin(ts) : clockSec(ts);
  }
  function tickerItems(n) {
    if (!S.ticker.length) return '<li class="t-line muted"><span class="t-time">--:--:--</span><span class="t-kind">idle</span><span class="t-text">Waiting for the next hospital request…</span></li>';
    const items = S.ticker.slice(0, n);
    const html = items.map((t) => `<li class="t-line ${t.cls} ${(t.id || 0) > S.tickerShown ? 'enter' : ''}"><span class="t-time">${tickerTime(t.ts)}</span><span class="t-kind">${t.kind || ''}</span><span class="t-text">${t.text}</span></li>`).join('');
    S.tickerShown = Math.max(S.tickerShown, ...items.map((t) => t.id || 0));
    return html;
  }
  function paintTicker() { const el = $('#ticker'); if (el) el.innerHTML = tickerItems(6); }
  function paintFeedNext() {
    const el = $('#feed-next');
    const f = S.meta && S.meta.feed;
    if (!el) return;
    const fill = $('#next-fill');
    if (!f || !f.enabled || !f.next_at) { el.textContent = ''; if (fill) fill.style.transform = 'scaleX(0)'; return; }
    const left = Math.round(f.next_at - (Date.now() + S.feedOffset) / 1000);
    if (S.nextAt !== f.next_at) { S.nextAt = f.next_at; S.nextGap = Math.max(1, left); }
    el.textContent = left > 0 ? `next request in ${left}s` : 'next request arriving…';
    if (fill) fill.style.transform = `scaleX(${Math.max(0, Math.min(1, left / S.nextGap)).toFixed(3)})`;
  }
  async function refreshFeedStatus() {
    try {
      const f = await api('GET', '/api/feed');
      S.meta.feed = f;
      S.feedOffset = f.now * 1000 - Date.now();
    } catch (e) { /* the stream will retry */ }
  }
  async function toggleFeed() {
    const on = !(S.meta.feed && S.meta.feed.enabled);
    try {
      await api('POST', '/api/feed', { enabled: on });
      await refreshFeedStatus();
      toast(on ? 'Live feed resumed: new requests will keep arriving.' : 'Live feed paused.');
      if (S.tab === 'inbox') renderInbox();
    } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
  }
  function outcomeText(s) {
    return ({
      AWAITING_APPROVAL: [`agents recommend approving ${inr(s.recommended_amount)}`, 'info'],
      ESCALATED: [`escalated to the Medical Officer${s.injection ? ' · injection quarantined' : ''}`, 'crit'],
      QUERY_RAISED: ['documents missing · the agent queried the hospital', 'wait'],
      APPROVED: [`approved ${inr(s.final_amount)}`, 'pos'],
      PARTIALLY_APPROVED: [`partially approved ${inr(s.final_amount)}`, 'pos'],
      DENIED: ['not approved', 'crit'],
    })[s.status] || [String(s.status || '').toLowerCase().replace(/_/g, ' '), 'muted'];
  }
  function feedLine(n) {
    const s = n.summary || {};
    const id = n.case_id ? `<span class="mono">${esc(n.case_id)}</span> ` : '';
    const who = s.actor ? ` · <span class="muted">${esc(s.actor)}</span>` : '';
    switch (n.kind) {
      case 'arrived': return { cls: 'muted', text: `${id}arrived from ${esc(s.hospital)} · ${esc(s.title)} · ${inr(s.requested)}` };
      case 'picked_up': return { cls: 'info', text: `${id}picked up by the agents${s.model === 'live' ? ' · <b>live model</b>' : ''}` };
      case 'settled': { const [t, cls] = outcomeText(s); return { cls, text: `${id}${esc(s.title || '')} → ${t}` }; }
      case 'approve': return { cls: 'pos', text: `${id}approved ${inr(s.amount)}${who}` };
      case 'auto_approve': return { cls: 'pos', text: `${id}auto-approved ${inr(s.amount)} at autonomy level 3` };
      case 'partial_approve': return { cls: 'pos', text: `${id}partially approved ${inr(s.amount)}${who}` };
      case 'deny': return { cls: 'crit', text: `${id}not approved, with a written reason${who}` };
      case 'simulate_upload': return { cls: 'wait', text: `${id}hospital uploaded the queried document; case resumed` };
      case 'blocked': return { cls: 'crit', text: `403 · ${esc(s.role)} tried to ${esc(String(s.action || '').replace(/_/g, ' '))} ${id}— blocked and audited` };
      case 'set_autonomy': return { cls: 'info', text: `Autonomy set to level ${esc(s.autonomy_level)}${who}` };
      case 'kill_switch': return { cls: s.kill_switch ? 'crit' : 'pos', text: `${s.kill_switch ? 'Kill switch engaged' : 'Kill switch released'}${who}` };
      case 'set_feed': return { cls: s.enabled ? 'pos' : 'muted', text: `Live feed ${s.enabled ? 'resumed' : 'paused'}${who}` };
      case 'day_started': return { cls: 'info', text: `Day replay started: ${esc(s.arrivals_total)} requests across the last 24 hours` };
      case 'day_done': return { cls: s.error ? 'crit' : 'pos', text: s.error ? `Day replay stopped: ${esc(s.error)}` : `Day replay complete: ${esc(s.arrivals_done)} requests processed` };
      case 'reset': return { cls: 'muted', text: 'Desk reset: synthetic requests reloaded' };
      default: return null;
    }
  }
  const SETTLED_KIND = { AWAITING_APPROVAL: 'recommend', ESCALATED: 'escalated', QUERY_RAISED: 'query', APPROVED: 'approved', PARTIALLY_APPROVED: 'partial', DENIED: 'denied' };
  const EVENT_KIND = { arrived: 'arrived', picked_up: 'agents', approve: 'approved', auto_approve: 'auto', partial_approve: 'partial', deny: 'denied',
    simulate_upload: 'upload', blocked: '403', set_autonomy: 'autonomy', kill_switch: 'kill', set_feed: 'feed', day_started: 'replay', day_done: 'replay', reset: 'reset' };
  function addTicker(n) {
    const line = feedLine(n);
    if (!line) return;
    const kind = n.kind === 'settled' ? (SETTLED_KIND[(n.summary || {}).status] || 'settled') : (EVENT_KIND[n.kind] || n.kind);
    S.ticker.unshift({ ...line, kind, ts: n.ts, id: n.id });
    S.ticker.length = Math.min(S.ticker.length, 40);
  }
  function later(key, ms, fn) { clearTimeout(S.timers[key]); S.timers[key] = setTimeout(fn, ms); }  // debounce: settles once things go quiet
  function every(key, ms, fn) {  // throttle: at most one run per window, even while events keep streaming (a day replay)
    if (S.timers[key]) return;
    S.timers[key] = setTimeout(() => { S.timers[key] = null; fn(); }, ms);
  }
  function setLive(on) { S.connected = on; paintBadge(); }
  function paintBadge() {
    const badge = $('#mode-badge');
    if (!badge || !S.meta) return;
    const mode = S.meta.llm_mode;
    badge.className = `mode-badge ${mode}${S.connected ? ' connected' : ''}`;
    badge.textContent = mode.charAt(0).toUpperCase() + mode.slice(1);
    badge.title = `LLM mode: ${mode}${S.meta.llm_mode_note ? ' (' + S.meta.llm_mode_note + ')' : ''} · ${S.connected ? 'live updates connected' : 'live updates reconnecting'}`;
  }
  function onDeskEvent(n) {
    if (n.kind === 'reset') { S.ticker = []; S.known = new Set(); S.tickerShown = 0; }
    addTicker(n);
    every('ticker', 150, paintTicker);
    every('announce', 10000, announceLatest);
    const day = S.meta.feed && S.meta.feed.day;
    if (day && day.active && !n.kind.startsWith('day_') && n.ts > day.sim_now && n.ts <= day.end) {
      // between progress reports, the replay clock follows the events streaming in
      day.sim_now = n.ts;
      day.progress = (n.ts - day.start) / (day.end - day.start);
      if (n.kind === 'arrived') day.arrivals_done = Math.min(day.arrivals_total, day.arrivals_done + 1);
      every('day', 250, () => { paintLivePanel(); paintDayStatus(); });
    }
    if (n.kind.startsWith('day_') && S.meta.feed) {
      S.meta.feed.day = n.summary;
      every('day', 250, () => { paintLivePanel(); paintDayStatus(); });
      if (n.kind === 'day_done') later('meta', 300, async () => { await refreshFeedStatus(); paintLivePanel(); paintDayStatus(); });
    }
    if (['set_autonomy', 'kill_switch', 'set_feed', 'reset'].includes(n.kind)) later('meta', 300, async () => { await loadMeta(); refreshSoon(); });
    if (n.kind === 'arrived' && !(S.meta.feed && S.meta.feed.day && S.meta.feed.day.active)) refreshFeedStatus().then(paintFeedNext);
    if (S.tab === 'inbox') every('inbox', 700, renderInbox);
    else every('badge', 2500, loadCases);
    if (S.tab === 'dashboard') every('dash', 1500, () => renderDashboard(true));
    if (S.tab === 'audit') { S.auditNew += 1; later('auditpill', 300, paintAuditNew); }
    if (S.tab === 'case' && n.case_id === S.caseId && !S.es) later('case', 400, () => { reloadCase(); stream(); });
  }
  function announceLatest() {
    const el = $('#live-status');
    const t = S.ticker[0];
    if (!el || !t) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = t.text;
    el.textContent = tmp.textContent;
  }
  async function replayDay() {
    try {
      const st = await api('POST', '/api/day/replay', {});
      if (S.meta.feed) S.meta.feed.day = st;
      toast(`Replaying the last 24 hours: ${st.arrivals_total} requests over about ${st.minutes} minutes.`);
      paintLivePanel();
      paintDayStatus();
    } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
  }
  async function connectDesk() {
    try {
      const recent = await api('GET', '/api/notifications?limit=40');
      recent.forEach(addTicker);
      S.tickerShown = Math.max(0, ...recent.map((n) => n.id));  // backlog appears without animating
      paintTicker();
    } catch (e) { /* first load without history is fine */ }
    const es = new EventSource('/api/stream');
    S.desk = es;
    es.onopen = () => setLive(true);
    es.addEventListener('feed', (m) => onDeskEvent(JSON.parse(m.data)));
    es.onerror = () => setLive(false);  // EventSource reconnects on its own with Last-Event-ID
  }
  function paintAuditNew() {
    const el = $('#audit-new');
    if (!el) return;
    el.innerHTML = S.auditNew ? `<button class="btn sm ghost" id="audit-refresh">${icon('i-refresh', 'sm')}${S.auditNew} new event${S.auditNew > 1 ? 's' : ''} · refresh</button>` : '';
    const b = $('#audit-refresh');
    if (b) b.addEventListener('click', () => renderAudit());
  }

  function caseRow(c) {
    const amount = c.status === 'DENIED' ? `${inr(c.requested_amount)}<small>requested · not approved</small>`
      : c.final_amount != null ? `${inr(c.final_amount)}<small>authorized of ${inr(c.requested_amount)}</small>`
      : c.recommended_amount != null && c.recommendation ? `${inr(c.requested_amount)}<small>${c.recommendation === 'RECOMMEND_APPROVE' ? 'eligible ' + inr(c.recommended_amount) : 'requested'}</small>`
      : `${inr(c.requested_amount)}<small>requested</small>`;
    const isNew = c.status === 'NEW';
    const action = isNew ? `<button class="btn sm primary" data-process="${c.case_id}">${icon('i-play', 'sm')}Process</button>`
      : `<span class="chev" aria-hidden="true">${icon('i-arrow', 'sm')}</span>`;
    const tone = (STATUS[c.running ? 'PROCESSING' : c.status] || ['neutral'])[0];
    const current = c.case_id === S.caseId;
    return `<div class="case-row tone-${tone} ${c.decided_at ? 'is-decided' : ''} ${current ? 'is-current' : ''} ${c.hero ? 'hero' : ''} ${isNew ? 'has-process' : ''} ${S.fresh.has(c.case_id) ? 'fresh' : ''}" data-id="${c.case_id}">
      <div class="c-dial">${GH.dial(c.sla, 'sm')}</div>
      <div class="c-req"><div class="title">${c.hero ? `<span class="tag hero-tag" title="Hero case ${c.hero}">${c.hero}</span>` : ''}<a class="row-link" href="#/case/${c.case_id}"${current ? ' aria-current="true"' : ''}><span class="id">${c.case_id}</span><span class="t">${esc(c.title)}</span></a></div>
        <div class="sub">${esc(c.hospital)}, ${esc(c.city)}${c.source === 'feed' ? '<span class="src" title="Arrived through the live feed">live feed</span>' : ''}${current ? '<span class="src cur">last opened</span>' : ''}</div></div>
      <div class="c-pat"><div>${esc(c.patient)}</div><div class="sub">${c.age} ${c.gender} · received ${GH.agoHtml(c.received_at + (c.clock_shift_s || 0))}</div></div>
      <div class="c-amt amt r">${amount}</div>
      <div class="status-cell">${marker(c.running ? 'PROCESSING' : c.status)}${c.injection ? `<span class="flag critical" title="Prompt injection quarantined">${icon('i-alert', 'sm')}Injection</span>` : ''}${c.override ? '<span class="tag">Override</span>' : ''}${c.run_mode === 'live' ? '<span class="tag" title="The agents ran on the live model">Live model</span>' : ''}</div>
      <div class="c-risk r">${riskHtml(c.risk_score)}${c.risk_score == null ? '' : `<span class="risk-meter r-${riskClass(c.risk_score)}" aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, c.risk_score))}%"></i></span>`}</div>
      <div class="c-act">${action}</div></div>`;
  }
  async function processCase(id, quiet = false) {
    try { await api('POST', `/api/cases/${id}/process`); if (!quiet) toast(`Agents started on ${id}.`); }
    catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
  }
  async function resetDemo() {
    try {
      await api('POST', '/api/demo/reset', { history: true });
      S.cases = []; S.view = null; S.events = []; S.known = new Set();
      await loadMeta();
      toast('Demo reset: the hero cases and history are back, and the last 24 hours replay in the background.');
      refreshSoon();
    } catch (e) { toast(esc(e.message), 'err'); }
  }

  // ------------------------------------------------------------------ case view
  async function openCase(id) {
    const root = $('#view-case');
    if (!id) {
      root.innerHTML = `<div class="view-head"><div><h1>Case</h1><p class="lede">Pick a request from the inbox, or open a hero case.</p></div></div>
        <div class="panel">${empty('i-file', 'No case selected', 'The live trace, decision card and outbox appear here.')}
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 24px 40px">${(S.meta.hero_cases || []).map((h, i) => `<a class="btn" href="#/case/${h}">Case ${'ABC'[i]} · ${h}</a>`).join('')}</div></div>`;
      return;
    }
    if (S.caseId !== id) { S.events = []; S.view = null; S.docMode = 'original'; S.draft = {}; }
    S.caseId = id;
    if (!S.view) root.innerHTML = `<div class="skeleton" style="height:88px;margin-bottom:24px"></div><div class="case-grid"><div class="skeleton trace-col" style="height:520px"></div><div class="skeleton" id="c-main" style="height:520px"></div><div class="skeleton" id="c-side" style="height:520px"></div></div>`;
    try {
      const [view, events] = await Promise.all([api('GET', `/api/cases/${id}`), api('GET', `/api/cases/${id}/events`)]);
      S.view = view; S.events = events;
    } catch (e) { root.innerHTML = errorCard(e, null); return; }
    renderCaseShell();
    stream();
  }
  const signature = (v) => JSON.stringify({ ...v, sla: null, running: v.running && !v.decision, autonomy_level: v.autonomy_level, role: GH.state.role });
  async function reloadCase(user = false) {
    if (!S.caseId) return;
    try { S.view = await api('GET', `/api/cases/${S.caseId}`); } catch (e) { toast(esc(e.message), 'err'); return; }
    renderCaseParts(false, user);
  }
  function stream() {
    if (S.es) S.es.close();
    const last = S.events.length ? S.events[S.events.length - 1].id : 0;
    const es = new EventSource(`/api/cases/${S.caseId}/stream?after=${last}`);
    S.es = es;
    es.addEventListener('trace', (m) => {
      const ev = JSON.parse(m.data);
      if (ev.case_id !== S.caseId || S.events.some((e) => e.id === ev.id)) return;
      S.events.push(ev);
      renderTrace();
    });
    es.addEventListener('status', () => reloadCase());
    es.addEventListener('done', () => { es.close(); if (S.es === es) S.es = null; reloadCase(); });
    es.onerror = () => { es.close(); if (S.es === es) S.es = null; };
  }

  function renderCaseShell() {
    S.lastSig = null;
    S.lastStatus = null;
    S.traceShown = 0;
    const view = $('#view-case');
    view.classList.remove('no-enter');
    view.innerHTML = `<div id="c-head"></div><div id="c-quarantine"></div>
      <div class="case-grid"><div class="trace-col"><section class="trace" id="c-trace" aria-label="Live agent trace"></section></div>
      <div class="col-stack" id="c-main"></div><div id="c-side"></div></div>`;
    renderCaseParts();
  }
  function renderCaseParts(force = false, user = false) {
    const v = S.view;
    if (!v || !$('#c-head')) return;
    const paint = () => {
      renderHead(v);
      renderTrace();
      const sig = signature(v);
      if (!force && sig === S.lastSig) return;  // unchanged: keep inputs, scroll and animations as they are
      const first = S.lastSig === null;
      const moved = v.status !== S.lastStatus;
      S.lastSig = sig;
      S.lastStatus = v.status;
      $('#view-case').classList.toggle('no-enter', !first && !moved);  // same case, same status: never replay entrance animations
      $('#c-quarantine').innerHTML = v.guard && v.guard.detected ? quarantineBanner(v) : '';
      renderMain(v);
      renderSide(v);
    };
    if (user) smooth(paint); else paint();
  }
  function renderHead(v) {
    const replayMiss = S.events.some((e) => (e.model || '').startsWith('replay_miss'));
    const dialCaption = v.sla.done ? `Decided in ${Math.max(1, Math.round(v.sla.elapsed_s / 60))} min against the ${S.meta.sla_minutes}-minute IRDAI window`
      : v.sla.paused ? 'SLA clock paused while the hospital uploads documents' : `of the ${S.meta.sla_minutes}-minute IRDAI cashless window`;
    $('#c-head').innerHTML = `<div class="case-head">
      <div class="ids"><div class="crumb"><a href="#/inbox">Inbox</a><span aria-hidden="true">/</span><span class="mono">${v.case_id}</span>
        ${v.hero ? `<span class="tag">Case ${v.hero}</span>` : ''}${v.seeded ? '<span class="tag">seeded history</span>' : ''}${v.source === 'feed' ? '<span class="tag">live feed</span>' : ''}${v.run_mode === 'live' ? '<span class="tag">live model</span>' : ''}</div>
        <h1>${esc(v.title)}</h1>
        <div class="meta"><span>${esc(v.patient)}, ${v.age} ${v.gender}</span><span>${esc(v.hospital)}, ${esc(v.city)}</span>
          <span class="mono">${esc(v.form.policy_number)}</span>${v.policy ? `<span>${esc(v.policy.product)}</span>` : ''}
          ${marker(v.running ? 'PROCESSING' : v.status)}${replayMiss ? `<span class="flag critical">${icon('i-alert', 'sm')}replay miss · mock fallback</span>` : ''}</div></div>
      <div class="dial-wrap"><div class="dial-caption">${dialCaption}</div>${GH.dial(v.sla, 'lg')}</div></div>`;
  }

  function quarantineBanner(v) {
    const s = (v.guard.sentences || []).map((x) => x.text);
    return `<div class="quarantine" role="alert">${icon('i-alert')}
      <div><strong>Prompt injection quarantined</strong>
      <span class="muted">Hidden text in the ${v.document && v.document.source === 'pdf' ? 'PDF' : 'note'} tried to instruct the model: </span>${s.map((t) => `<q>${esc(t)}</q>`).join(' ')}
      <div class="q-meta">Removed before any model read it · ${esc(v.guard.method)} · score ${v.guard.score} · the case is escalated to a Medical Officer.</div></div>
      <span class="flag critical">Escalated</span></div>`;
  }

  // ---- live trace ----
  function lineDetail(e) {
    const o = e.output || {};
    switch (e.step) {
      case 'redact_phi': return Object.entries(o.redacted || {}).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(' · ');
      case 'injection_screen': return o.detected ? `INJECTION · score ${o.score} · ${o.method}` : `clean · score ${o.score} · ${o.method}`;
      case 'extract_case': return `confidence ${o.confidence}${o.cross_check_issues && o.cross_check_issues.length ? ` · ${o.cross_check_issues.length} cross-check issue(s)` : ' · form cross-check clean'}`;
      case 'tool_call': return e.input_summary || '';
      case 'coverage_review': return o.claim_history_note || o.coverage_notes || '';
      case 'rules_engine': return `eligible ${o.eligible_amount}${o.deductions && o.deductions.length ? ' · ' + o.deductions.join(', ') : ''}${o.failed_rules && o.failed_rules.length ? ' · FAILED ' + o.failed_rules.join(', ') : ''}`;
      case 'coding_review': return `${o.procedure_key} · ${o.coding_consistent ? 'coding consistent' : 'coding inconsistent'}`;
      case 'documentation_check': return o.missing && o.missing.length ? `missing: ${o.missing.join(', ')}` : 'all required documents attached';
      case 'cost_benchmark': return `${o.requested} vs ${o.benchmark} (${o.deviation_pct > 0 ? '+' : ''}${o.deviation_pct}%)`;
      case 'rule_signals': return `score ${o.score} · ${o.level} · ${(o.signals || []).length} signal(s)`;
      case 'rationale': return o.rationale || '';
      case 'decision_policy': return `${o.outcome}${o.reasons && o.reasons.length ? ' · ' + o.reasons.length + ' reason(s)' : ''}`;
      case 'explain_decision': return o.grounded ? 'grounded in supplied rule results' : `rejected figures ${o.rejected_figures} → template`;
      case 'blocked': return `403 · ${o.reason || ''}`;
      case 'send_hospital_query': return `to ${o.to} · ${(o.missing || []).join(', ')} · SLA paused`;
      case 'hospital_upload': return `received ${(o.received || []).join(', ')} · SLA resumed`;
      case 'step_failed': return o.reason || '';
      case 'status_update': return `${o.status} · ${o.amount} · by ${o.by}`;
      case 'auto_execute': return `autonomy level 3 applied to a case ${o.queue} · ${o.amount}`;
      case 'route_to_processor': return o.one_click ? `one-click sign-off, pre-filled ${o.prefilled_amount}` : 'manual review (level 1)';
      default: return typeof o === 'object' && o ? Object.entries(o).slice(0, 2).map(([k, x]) => `${k}: ${typeof x === 'object' ? JSON.stringify(x) : x}`).join(' · ') : '';
    }
  }
  const agentKey = (e) => (e.agent === 'action_gateway' ? 'action' : e.agent);
  // Tool calls read as calls: name(arguments) from the recorded input, then the fields the tool returned (its recorded
  // output). Lists are counted, not expanded; nothing is computed that the event does not contain.
  const parseJson = (raw) => { try { const o = JSON.parse(raw); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  const isCode = (v) => typeof v === 'number' || /^[\w\[\]\-.:/]+$/.test(String(v)) && /[\d_\[]/.test(String(v));
  const kvVal = (v) => (Array.isArray(v) ? `${v.length} item${v.length === 1 ? '' : 's'}` : v && typeof v === 'object' ? `${Object.keys(v).length} fields` : String(v));
  const kvRows = (entries, codeAll) => entries.map(([k, v]) => `<dt>${esc(k.replace(/_/g, ' '))}</dt><dd class="${codeAll || (!Array.isArray(v) && typeof v !== 'object' && isCode(v)) ? 'code' : ''}">${esc(kvVal(v))}</dd>`).join('');
  function callArgs(e) {
    const args = parseJson(e.input_summary || '');
    if (!args) return e.input_summary ? `<p class="s-out code">${esc(e.input_summary)}</p>` : '';
    return `<dl class="s-kv args">${kvRows(Object.entries(args), true)}</dl>`;
  }
  function returnsHtml(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return '';
    const rows = Object.entries(o), shown = rows.slice(0, 4), more = rows.length - shown.length;
    return `<div class="s-ret"><span class="ret-lbl">Returned</span><dl class="s-kv">${kvRows(shown, false)}${more > 0 ? `<dt></dt><dd class="more">+${more} more field${more === 1 ? '' : 's'} recorded</dd>` : ''}</dl></div>`;
  }
  const outHtml = (text) => (text ? `<p class="s-out">${String(text).split(' · ').map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : '');
  const fmtMs = (ms) => (ms < 1 ? '<1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
  const LINE_GLYPH = { ok: 'i-check', alert: 'i-alert', blocked: 'i-x', error: 'i-x', paused: 'i-pause' };
  const LINE_WORD = { alert: 'flagged', blocked: 'blocked', error: 'failed', paused: 'waiting' };
  function traceLine(e) {
    const call = e.step === 'tool_call';
    const label = call ? e.tool : STEP[e.step] || e.step;
    const word = LINE_WORD[e.status] && !String(label).toLowerCase().includes(LINE_WORD[e.status]) ? LINE_WORD[e.status] : '';  // "Step failed" needs no "failed"
    const chip = modelChip(e.model);
    const sameAsTool = e.tool && chip.replace(/<[^>]+>/g, '').replace(/\s+/g, '_') === e.tool;  // guard_model · guard model says it twice
    const via = [!call && e.tool ? `<code>${esc(e.tool)}</code>` : '', sameAsTool ? '' : chip, e.tokens ? `${e.tokens.toLocaleString('en-IN')} tokens` : '']
      .filter(Boolean).map((m) => `<span>${m}</span>`).join('');
    const head = call ? `<code class="s-fn">${esc(e.tool)}</code>` : `<span class="s-name">${esc(label)}</span>`;
    const body = call ? callArgs(e) + returnsHtml(e.output) : outHtml(lineDetail(e));
    return `<li class="line enter st-${esc(e.status)}${call ? ' call' : ''}"><span class="l-glyph" aria-hidden="true">${icon(LINE_GLYPH[e.status] || 'i-check', 'sm')}</span>
      <div class="s-main"><div class="s-top">${head}${word ? `<span class="l-word">${word}</span>` : ''}${e.latency_ms ? `<span class="l-ms">${fmtMs(e.latency_ms)}</span>` : ''}</div>
      ${via ? `<div class="s-via">${via}</div>` : ''}${body}</div></li>`;
  }
  const AGENT_STATE = { pending: ['Pending', ''], running: ['Running', ''], done: ['Done', 'i-check'], flagged: ['Flagged', 'i-alert'],
    blocked: ['Blocked', 'i-x'], failed: ['Failed', 'i-x'], waiting: ['Waiting on hospital', 'i-pause'] };
  function renderTrace() {
    // Patched in place: new events append lines, so earlier lines never re-render or restart their entrance.
    const box = $('#c-trace');
    if (!box) return;
    if (!box.querySelector('.agent')) {
      box.innerHTML = `<div class="trace-head"><h2>Live agent trace</h2><span class="meta-text" id="trace-meta"></span></div>
        <div class="trace-body"><div class="trace-empty"></div><div class="agents">${AGENTS.map((a, i) => `<section class="agent" data-agent="${a.id}" data-state="pending" aria-label="${a.name}">
          <div class="a-band"><div class="a-head"><span class="a-num">${String(i + 1).padStart(2, '0')}</span><h3 class="a-name">${a.name}</h3><span class="a-time" title="Time from the agent's first to its last event, over each unbroken stretch of its work"></span></div>
          <div class="a-line"><span class="a-badge"><span class="a-state" aria-hidden="true"></span><span class="a-status">Pending</span></span><span class="a-sum"></span></div></div>
          <div class="a-role">${a.role}</div><ol class="lines"></ol></section>`).join('')}</div></div>`;
      S.traceShown = 0;
    }
    const v = S.view || {};
    const running = v.running || v.status === 'PROCESSING';
    const known = new Set(AGENTS.map((a) => a.id));
    // A resume (after the hospital upload) starts a new run; each agent shows where its second run begins.
    const runOf = new Map();
    let run = 1;
    const t0 = S.events.length ? S.events[0].ts : 0;
    S.events.forEach((e) => { if (e.step === 'resume') run += 1; runOf.set(e.id, run); });
    const fresh = S.events.filter((e) => e.id > S.traceShown && known.has(agentKey(e)));
    fresh.forEach((e) => {
      const list = box.querySelector(`[data-agent="${agentKey(e)}"] .lines`);
      const r = runOf.get(e.id) || 1;
      if (list.children.length && Number(list.dataset.run || 1) < r) {
        list.insertAdjacentHTML('beforeend', `<li class="run-sep"><span class="r-n">Run ${r}</span><span>resumed from saved state</span><span class="r-t">+${(e.ts - t0).toFixed(1)} s</span></li>`);
      }
      list.dataset.run = r;
      list.insertAdjacentHTML('beforeend', traceLine(e));
    });
    if (fresh.length) S.traceShown = Math.max(S.traceShown, ...fresh.map((e) => e.id));
    const last = [...S.events].reverse().find((e) => known.has(agentKey(e)));
    const activeId = running && last ? agentKey(last) : null;
    AGENTS.forEach((a) => {
      const card = box.querySelector(`[data-agent="${a.id}"]`);
      const evs = S.events.filter((e) => agentKey(e) === a.id);
      const seen = evs.length > 0;
      if (seen && !card.classList.contains('seen')) card.classList.add('seen', 'enter');
      const tail = evs[evs.length - 1];
      // the state reflects the agent's latest run (a run-1 alert resolved after the hospital upload stays visible above)
      const lastRun = evs.length ? Math.max(...evs.map((e) => runOf.get(e.id) || 1)) : 1;
      const has = (st) => evs.some((e) => e.status === st && (runOf.get(e.id) || 1) === lastRun);
      const state = !seen ? 'pending'
        : a.id === activeId || (running && a.id === 'orchestrator') ? 'running'  // the orchestrator opens the run and closes it
        : tail && tail.status === 'paused' ? 'waiting'
        : has('error') ? 'failed' : has('blocked') ? 'blocked' : has('alert') ? 'flagged' : 'done';
      if (card.dataset.state !== state) {
        card.dataset.state = state;
        const [word, ic] = AGENT_STATE[state];
        card.querySelector('.a-status').textContent = word;
        card.querySelector('.a-state').innerHTML = ic ? icon(ic, 'sm') : '';
      }
      // duration: each unbroken stretch of this agent's events, first to last, summed; time spent waiting on the
      // hospital or on other agents is never counted (or the latency the events report, if that is larger)
      let ms = 0, start = null, prev = null;
      S.events.forEach((e) => {
        // a blocked attempt is a person's action at the gateway, not agent work: it ends a stretch
        if (agentKey(e) === a.id && e.status !== 'blocked') { if (start === null) start = e.ts; prev = e.ts; }
        else if (start !== null) { ms += (prev - start) * 1000; start = null; }
      });
      if (start !== null) ms += (prev - start) * 1000;
      ms = Math.max(ms, evs.reduce((n, e) => n + (e.latency_ms || 0), 0));
      const time = seen && state !== 'running' ? fmtMs(ms) : '';
      const timeEl = card.querySelector('.a-time');
      if (timeEl.textContent !== time) timeEl.textContent = time;
      const sum = agentSummary(a.id, evs);
      const sumEl = card.querySelector('.a-sum');
      if (sumEl.innerHTML !== sum) sumEl.innerHTML = sum;
    });
    const tokens = S.events.reduce((n, e) => n + (e.tokens || 0), 0);
    const runs = run > 1 ? ` · ${run} runs` : '';
    $('#trace-meta', box).textContent = `${S.events.length} events${runs}${tokens ? ` · ${tokens.toLocaleString('en-IN')} tokens` : ''}`;
    $('.trace-empty', box).textContent = S.events.length ? '' : (v.status === 'NEW' ? 'Agents have not run on this case yet.' : 'Waiting for events…');
    $('.trace-empty', box).hidden = !!S.events.length;
    const body = box.querySelector('.trace-body');
    if (running && fresh.length) body.scrollTop = body.scrollHeight;
  }
  // One line per agent with the result that matters, taken from its own trace events (nothing new is computed).
  function agentSummary(id, evs) {
    const last = (step) => [...evs].reverse().find((e) => e.step === step);
    const o = (e) => (e && e.output) || {};
    if (!evs.length) return '';
    switch (id) {
      case 'intake': {
        const inj = o(last('injection_screen')).detected, ext = last('extract_case');
        return `${inj ? '<span class="crit">injection quarantined</span> · ' : ''}${ext ? `confidence ${o(ext).confidence}` : 'reading the note'}`;
      }
      case 'policy': { const r = last('rules_engine'); return r ? `eligible ${esc(o(r).eligible_amount)}${(o(r).failed_rules || []).length ? ' · <span class="crit">rule failed</span>' : ''}` : 'checking policy terms'; }
      case 'docs': {
        const c = last('cost_benchmark'), m = o(last('documentation_check')).missing || [];
        return `${m.length ? `<span class="wait">${m.length} missing</span> · ` : ''}${c ? `${o(c).deviation_pct > 0 ? '+' : ''}${o(c).deviation_pct}% vs benchmark` : 'checking documents'}`;
      }
      case 'risk': { const r = last('rule_signals'); return r ? `risk ${o(r).score} · ${esc(o(r).level)}` : 'scoring'; }
      case 'orchestrator': { const d = last('decision_policy'); return d ? esc(OUTCOME_WORDS[o(d).outcome] || o(d).outcome) : 'applying the decision policy'; }
      case 'action': {
        if (evs.some((e) => e.status === 'blocked')) return '<span class="crit">403 blocked</span>';
        const sent = evs.filter((e) => /^(send_|notify_)/.test(e.step)).length;
        return sent ? `${sent} message${sent === 1 ? '' : 's'} sent` : (last('send_hospital_query') ? 'hospital queried' : 'waiting for sign-off');
      }
      default: return '';
    }
  }
  // ---- main column: decision card, approval, outbox ----
  function renderMain(v) {
    const main = $('#c-main');
    if (v.status === 'NEW' || (!v.decision && (v.running || v.status === 'PROCESSING'))) {
      const working = v.running || v.status === 'PROCESSING';
      main.innerHTML = `<div class="panel">${working
        ? `<div class="panel-head"><h2>Decision card</h2><div class="right">${marker('PROCESSING')}</div></div><div class="panel-body stack">
           <div class="skeleton" style="height:56px"></div><div class="skeleton" style="height:20px;width:70%"></div><div class="skeleton" style="height:180px"></div></div>`
        : `${empty('i-flow', 'Ready for the agents', 'Intake, Policy, Docs & Coding and Risk agents will run, then the orchestrator applies the decision policy.')}
           <div style="display:flex;justify-content:center;padding:0 24px 40px"><button class="btn primary lg" id="run-case">${icon('i-play')}Run agents on ${v.case_id}</button></div>`}</div>`;
      const run = $('#run-case');
      if (run) run.addEventListener('click', async () => { await processCase(v.case_id); S.view.running = true; renderCaseParts(true); stream(); });
      return;
    }
    main.innerHTML = `${decisionCard(v)}<section class="panel" id="c-approval">${approvalPanel(v)}</section>${outboxCard(v)}`;
    bindApproval(v);
  }

  function decisionCard(v) {
    const d = v.decision || {};
    const ev = (v.policy || {}).evaluation || { rules: [], deductions: [], failed_rules: [] };
    const x = v.explanation || {};
    const kind = { RECOMMEND_APPROVE: 'approve', QUERY_HOSPITAL: 'query', ESCALATE_MEDICAL_OFFICER: 'escalate' }[d.outcome] || 'escalate';
    const head = {
      approve: ['GoldenHour recommends', 'Approve', 'i-check'],
      query: ['Documents missing', 'Query sent to hospital', 'i-pause'],
      escalate: ['Routed to a human', 'Escalate to Medical Officer', 'i-alert'],
    }[kind];
    const amount = kind === 'escalate' && ev.failed_rules.length
      ? `<div class="big">${inr(0)}</div><small>payable under policy rules<br>${inr(ev.amount_before_blocking)} if waived</small>`
      : `<div class="big">${inr(d.recommended_amount)}</div><small>eligible of ${inr(d.claimed_amount)} requested</small>`;
    const cited = new Set(x.cited_rules || []);
    const nDed = (ev.deductions || []).length, nFail = (ev.failed_rules || []).length;
    const facts = [`${ev.rules.length} rules checked`, `${nDed} deduction${nDed === 1 ? '' : 's'}`,
      nFail ? `<span class="crit">${nFail} failed</span>` : '0 failed',
      v.risk ? `risk ${v.risk.score}${v.risk.score >= 60 ? ' · high' : ''}` : '',
      v.intake ? `confidence ${v.intake.confidence}` : '',
      kind === 'query' && v.docs && (v.docs.missing_labels || []).length ? `<span class="wait">${v.docs.missing_labels.length} document${v.docs.missing_labels.length === 1 ? '' : 's'} missing</span>` : '',
      v.guard && v.guard.detected ? '<span class="crit">injection quarantined</span>' : ''].filter(Boolean);
    return `<section class="panel decision" aria-label="Decision card">
      <div class="outcome ${kind}">${icon(head[2], 'lg o-icon')}<div class="o-main"><div class="label">${head[0]}</div><div class="headline">${head[1]}</div>
        <div class="facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div></div>
        <div class="amount">${amount}</div></div>
      ${x.summary ? `<div class="summary"><p class="text">${esc(x.summary)}</p><div class="by"><span>Explanation by ${esc(sourceLabel(x.llm_source))}</span><span aria-hidden="true">·</span>
        ${x.grounded ? `<span class="flag positive">${icon('i-check', 'sm')}grounded in rule results</span>` : `<span class="flag critical">${icon('i-alert', 'sm')}unsupported figure rejected · template used</span>`}
        <span aria-hidden="true">·</span><span>money math by rules.py, never the model</span></div></div>` : ''}
      ${d.reasons && d.reasons.length ? `<div class="summary"><h3>Why a human must decide</h3>
        <ul class="reasons">${d.reasons.map((r) => `<li>${icon('i-alert', 'sm')}<span>${esc(r)}</span></li>`).join('')}</ul></div>` : ''}
      ${waterfall(ev)}
      <table class="ledger"><colgroup><col class="c-rule"><col class="c-clause"><col class="c-result"><col class="c-impact"></colgroup>
      <thead><tr><th>Rule</th><th>Clause</th><th>Result</th><th class="r">₹ impact</th></tr></thead><tbody>
      ${ev.rules.map((r) => {
        const result = !r.passed && r.blocking ? `<span class="status s-critical">${icon('i-x', 'sm')}Fail</span>`
          : r.impact_inr < 0 ? '<span class="status s-attention"><span class="dot" aria-hidden="true"></span>Deduct</span>' : `<span class="status s-positive">${icon('i-check', 'sm')}Pass</span>`;
        return `<tr class="${!r.passed && r.blocking ? 'fail' : ''} ${cited.has(r.rule_id) ? 'cited' : ''}"><td class="c-rule-cell"><div class="rule">${esc(r.label)}${cited.has(r.rule_id) ? '<span class="tag" title="Cited in the explanation">cited</span>' : ''}</div><div class="why">${esc(r.explanation)}</div></td>
          <td class="clause">${esc(r.clause_ref)}</td><td class="result-cell">${result}</td><td class="r impact ${r.impact_inr < 0 ? 'neg' : ''}">${r.impact_inr ? inr(r.impact_inr) : '—'}</td></tr>`;
      }).join('')}</tbody></table></section>`;
  }
  function sourceLabel(src, role = 'reason') {
    if (!src) return 'model';
    if (src === 'mock') return `simulated ${ROLE[role]}`;
    if (src === 'replay') return `recorded ${ROLE[role]} run (replay)`;
    if (src === 'replay_miss') return 'mock fallback (replay miss)';
    return `live ${ROLE[role]}`;
  }
  function waterfall(ev) {
    if (!ev.claimed_amount) return '';
    const max = ev.claimed_amount;
    const pct = (n) => `${Math.max(0, (n / max) * 100).toFixed(2)}%`;
    let level = max;
    const rows = [`<div class="wf-row"><span class="wf-label">Requested</span><div class="wf-track"><div class="wf-bar total" style="left:0;width:100%"></div></div><span class="wf-val">${inr(max)}</span></div>`];
    ev.deductions.forEach((dd, i) => {
      level -= dd.amount;
      rows.push(`<div class="wf-row"><span class="wf-label" title="${esc(dd.clause_ref)}">− ${esc(dd.label)}</span><div class="wf-track"><div class="wf-bar deduct" style="left:${pct(level)};width:${pct(dd.amount)}"></div></div><span class="wf-val">${inr(-dd.amount)}</span></div>`);
    });
    if (ev.failed_rules.length) {
      rows.push(`<div class="wf-row"><span class="wf-label">Blocked by eligibility rule</span><div class="wf-track"><div class="wf-bar blocked" style="left:0;width:${pct(level)}"></div></div><span class="wf-val critical">${inr(-level)}</span></div>`);
      rows.push(`<div class="wf-row pay"><span class="wf-label">Payable under rules</span><div class="wf-track"></div><span class="wf-val">${inr(0)}</span></div>`);
    } else {
      rows.push(`<div class="wf-row pay"><span class="wf-label">Payable</span><div class="wf-track"><div class="wf-bar pay" style="left:0;width:${pct(ev.eligible_amount)}"></div></div><span class="wf-val">${inr(ev.eligible_amount)}</span></div>`);
    }
    return `<div class="waterfall">${rows.join('')}</div>`;
  }

  function approvalPanel(v) {
    const d = v.decision || {};
    const role = GH.state.role;
    const level = S.meta.autonomy_level;
    const hd = v.human_decision;
    const head = (t, right = '') => `<div class="panel-head"><h2>${t}</h2><div class="right">${right}</div></div>`;
    if (['APPROVED', 'PARTIALLY_APPROVED', 'DENIED'].includes(v.status) && hd) {
      const denied = v.status === 'DENIED';
      return `${head('Decision record', hd.override ? '<span class="tag">Human override</span>' : '')}<div class="record ${denied ? 'denied' : ''}">
        ${icon(denied ? 'i-x' : 'i-check', 'lg')}<div><div><b>${STATUS[v.status][1]}${denied ? '' : ' · ' + inr(hd.amount)}</b>
        ${hd.auto ? ' · auto-executed at autonomy level 3' : ` · signed by ${roleLabel(hd.role)} <span class="mono muted">${esc(hd.actor)}</span>`} · ${GH.clock(hd.ts)}</div>
        ${hd.reason ? `<div class="r-reason">Reason: ${esc(hd.reason)}</div>` : ''}
        ${hd.auto ? `<div class="r-reason">${v.post_audit_sampled ? 'Sampled for post-audit (10% policy).' : 'Not in this post-audit sample.'}</div>` : ''}</div></div>`;
    }
    if (v.status === 'QUERY_RAISED') {
      const missing = (v.docs && v.docs.missing_labels) || [];
      return `${head('Waiting on the hospital', `<span class="flag waiting">${icon('i-pause', 'sm')}SLA paused</span>`)}<div class="approval">
        <div class="hint">${icon('i-pause')}<span>GoldenHour queried ${esc(v.hospital)} for <b>${missing.map(esc).join(', ')}</b> on its own: low-risk and reversible. The case resumes from saved state when the document arrives.</span></div>
        <div class="row"><button class="btn primary" id="sim-upload" ${v.can.simulate_upload ? '' : 'disabled'}>${icon('i-upload', 'sm')}Simulate hospital upload</button>
        ${v.can.simulate_upload ? '' : `<span class="muted">Not available to ${roleLabel(role)}.</span>`}</div></div>`;
    }
    if (v.status === 'AWAITING_APPROVAL') {
      if (!v.can.approve) {
        const how = level === 1 ? 'types the amount and confirms the review (no pre-filled decision)'
          : `signs the pre-filled ${inr(d.recommended_amount)} with one click`;
        return `${head('Sign-off', `<span class="meta-text">Autonomy level ${level}</span>`)}<div class="approval">
          <div class="hint">${icon('i-lock')}<span>${roleLabel(role)} has read-only access. At level ${level}, a Processor ${how}.</span></div></div>`;
      }
      const oneClick = level >= 2 && d.outcome === 'RECOMMEND_APPROVE';
      const mo = v.can.change_amount;
      return `${head('Sign-off', `<span class="meta-text">Autonomy level ${level}</span>`)}<div class="approval">
        ${oneClick ? `<div class="row"><button class="btn primary lg" id="approve" data-amount="${d.recommended_amount}">${icon('i-check')}Approve ${inr(d.recommended_amount)}</button>
            ${v.can.escalate ? `<button class="btn" id="escalate">${icon('i-human', 'sm')}Escalate to Medical Officer</button>` : ''}</div>
            <div class="hint">${icon('i-human')}<span>${level === 3
              ? `Autonomy level 3 auto-executes clean cases up to ${inr(S.meta.threshold_inr)} as they are processed; this one is still waiting, so it gets a pre-filled one-click sign-off.`
              : 'Pre-filled by GoldenHour at autonomy level 2. Your one-click sign-off is written to the audit chain.'}</span></div>`
          : `<div class="field"><label for="amt">Amount to authorize</label><input class="input amount" id="amt" inputmode="numeric" placeholder="e.g. ${d.recommended_amount}" value="${S.draft.amount ?? ''}"></div>
            <label class="check"><input type="checkbox" id="reviewed"> I reviewed the rule ledger and documents.</label>
            <div class="row"><button class="btn primary" id="approve-manual">${icon('i-check', 'sm')}Approve</button>${v.can.escalate ? `<button class="btn" id="escalate">Escalate to Medical Officer</button>` : ''}</div>
            <div class="hint">${icon('i-lock')}<span>Autonomy level 1${S.meta.kill_switch ? ' (kill switch)' : ''}: no pre-filled decision; type the amount and confirm your review. Eligible amount under the rules is ${inr(d.recommended_amount)}.</span></div>`}
        ${mo ? moControls(v, d.recommended_amount) : ''}</div>`;
    }
    if (v.status === 'ESCALATED') {
      if (role === 'MEDICAL_OFFICER') {
        const ev = (v.policy || {}).evaluation || {};
        const suggested = d.recommended_amount || ev.amount_before_blocking || 0;
        return `${head('Medical Officer review', `<span class="flag critical">${icon('i-alert', 'sm')}Assigned to you</span>`)}<div class="approval">
          <div class="hint">${icon('i-shield')}<span>The AI cannot deny. Review the quarantined text, rule ledger and risk signals, then decide. A written reason is mandatory and goes into the audit chain.</span></div>
          ${moControls(v, suggested, true)}</div>`;
      }
      return `${head('Medical Officer review', `<span class="flag critical">${icon('i-alert', 'sm')}Assigned to Medical Officer</span>`)}<div class="approval">
        <div class="hint">${icon('i-lock')}<span>Escalated cases can only be decided by a Medical Officer. Any other attempt is rejected by the Action Gateway and logged.</span></div>
        <div class="row"><button class="btn" id="try-approve">${icon('i-lock', 'sm')}Approve ${inr(d.recommended_amount || ((v.policy || {}).evaluation || {}).amount_before_blocking)} (Medical Officer only)</button></div></div>`;
    }
    return `${head('Sign-off')}<div class="approval"><div class="hint">${icon('i-clock')}<span>No action needed right now.</span></div></div>`;
  }
  function moControls(v, amount, escalated = false) {
    return `<div class="field"><label for="mo-amt">${escalated ? 'Amount if approved' : 'Change the amount (Medical Officer)'}</label>
        <input class="input amount" id="mo-amt" inputmode="numeric" value="${S.draft.moAmount ?? amount}"></div>
      <div class="field"><label for="mo-reason">Written reason ${escalated ? '(required)' : '(required for a changed amount or a denial)'}</label>
        <textarea class="textarea" id="mo-reason" placeholder="e.g. Joint replacement has a 24-month waiting period (Sec 3.3); the policy is 8 months old.">${esc(S.draft.reason || '')}</textarea></div>
      <div class="row"><button class="btn ${escalated ? 'primary' : ''}" id="mo-approve">${icon('i-check', 'sm')}Approve amount</button>
        <button class="btn danger" id="mo-deny">${icon('i-x', 'sm')}Deny with reason</button></div>`;
  }
  function bindApproval(v) {
    const on = (id, fn) => { const el = $(`#${id}`); if (el) el.addEventListener('click', fn); };
    const keep = (id, key) => { const el = $(`#${id}`); if (el) el.addEventListener('input', () => { S.draft[key] = el.value; }); };
    keep('mo-reason', 'reason'); keep('mo-amt', 'moAmount'); keep('amt', 'amount');
    const num = (id) => Number(String(($(`#${id}`) || {}).value || '').replace(/[^\d]/g, ''));
    on('approve', (e) => decide('approve', { amount: Number(e.currentTarget.dataset.amount) }));
    on('approve-manual', () => {
      if (!$('#reviewed').checked) { toast('Tick the review box first: at level 1 the sign-off is fully manual.', 'err'); return; }
      decide('approve', { amount: num('amt') });
    });
    on('escalate', () => decide('escalate', { reason: 'Processor requested Medical Officer review' }));
    on('mo-approve', () => decide('approve', { amount: num('mo-amt'), reason: ($('#mo-reason') || {}).value || '' }));
    on('mo-deny', () => decide('deny', { reason: ($('#mo-reason') || {}).value || '' }));
    on('try-approve', () => decide('approve', {}));
    on('sim-upload', async () => {
      try {
        const r = await api('POST', `/api/cases/${v.case_id}/simulate-upload`);
        toast(`Hospital uploaded: ${r.received.join(', ')}. Resuming from saved state.`);
        S.view.running = true; S.view.status = 'PROCESSING'; renderCaseParts(true); stream();
      } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
    });
  }
  async function decide(action, body) {
    try {
      const r = await api('POST', `/api/cases/${S.caseId}/decision`, { action, ...body });
      S.draft = {};
      toast(action === 'escalate' ? 'Escalated to the Medical Officer.' : `${STATUS[r.status] ? STATUS[r.status][1] : r.status}${r.amount ? ' · ' + inr(r.amount) : ''}. Outbox updated.`);
      await reloadCase();
      stream();
      return r;
    } catch (e) {
      if (e.status === 403) toast(`<b>403 · Blocked by the Action Gateway.</b> ${esc(e.message)}. The attempt is logged in the audit chain.`, 'err', 6500);
      else toast(`${e.status || ''} ${esc(e.message)}`, 'err', 6000);
      await reloadCase();
      return null;
    }
  }

  function outboxCard(v) {
    const rows = v.outbox || [];
    if (!rows.length) return '';
    const letter = rows.find((o) => o.kind === 'authorization_letter' || o.kind === 'denial_letter');
    const emails = rows.filter((o) => o.channel === 'email');
    const sms = rows.find((o) => o.kind === 'patient_sms');
    return `<section class="panel" id="c-outbox" aria-label="Outbox"><div class="panel-head"><h2>Outbox</h2><div class="right"><span class="meta-text">${rows.length} message${rows.length > 1 ? 's' : ''} via Action Gateway · ${v.phi_access ? 'rehydrated locally' : 'PHI masked for your role'}</span></div></div>
      <div class="outbox-grid"><div class="stack">${letter ? letterHtml(letter) : ''}${emails.map(emailHtml).join('')}</div>${sms ? phoneHtml(sms, v) : ''}</div></section>`;
  }
  function letterHtml(o) {
    const b = o.body;
    const denial = b.type === 'denial';
    return `<article class="letter ${denial ? 'denial' : ''}" aria-label="${denial ? 'Decision letter' : 'Authorization letter'}">
      <div class="lh"><div><div class="org">${esc(b.letterhead)}</div><div class="note">${esc(b.desk)} · ${esc(b.letterhead_note)}</div></div>
        <div class="ref">${esc(b.reference)}<br>${esc(b.date)}</div></div>
      <div class="to">To: ${esc(b.to.attn)}, ${esc(b.to.name)}, ${esc(b.to.city)} · ${esc(b.to.code)}</div>
      <h4>${denial ? 'Cashless pre-authorization: not approved' : 'Cashless pre-authorization: approved'}</h4>
      <div class="grid2"><span><b>Patient</b> ${esc(b.patient)}</span><span><b>Policy</b> ${esc(b.policy_number)}</span>
        <span><b>Procedure</b> ${esc(b.procedure)}</span><span><b>Admission</b> ${esc(b.admission_date)} · ${esc(b.room_category)}</span></div>
      <table>${b.lines.map((l) => `<tr class="${l.total ? 'total' : ''}"><td>${esc(l.label)}</td><td class="r">${inr(l.amount)}</td></tr>`).join('')}</table>
      ${denial ? `<p><b>Reason.</b> ${esc(b.reason)}</p>` : ''}
      <ul>${b.conditions.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <div class="sig"><div>Signed digitally by ${esc(b.signed_by.role)} <span class="mono">${esc(b.signed_by.actor)}</span><br>Case ${esc(b.case_id)} · audit-chained</div>
        <span class="stamp">${denial ? 'Not approved' : 'Authorized'}</span></div></article>`;
  }
  function emailHtml(o) {
    const b = o.body;
    return `<div class="email"><div class="e-head"><span>${icon('i-mail', 'sm')} <b>${o.kind === 'hospital_query' ? 'Hospital query' : 'Hospital notice'}</b> · ${GH.clock(o.created_at)}</span>
      <span>From ${esc(b.from)} · To ${esc(b.to)}</span><span class="e-subj">${esc(b.subject)}</span></div>
      <div class="e-body">${esc(b.text)}</div>
      ${(b.attachments || []).length ? `<div class="e-att">${b.attachments.map((a) => `<span class="tag">${icon('i-file', 'sm')}${esc(a)}</span>`).join('')}</div>` : ''}
      ${(b.missing || []).length ? `<div class="e-att">${b.missing.map((m) => `<span class="flag waiting">${icon('i-pause', 'sm')}${esc(m.label)}</span>`).join('')}</div>` : ''}</div>`;
  }
  function phoneHtml(o) {
    return `<div class="phone" aria-label="Patient SMS"><div class="screen"><span class="notch"></span>
      <div class="sender"><b>${esc(o.body.sender)}</b>${esc(o.body.to)}</div><div class="bubble">${esc(o.body.text)}</div>
      <div class="time">Delivered · ${GH.clock(o.created_at)}</div></div></div>`;
  }

  // ---- side column: document, risk, docs & coding, intake ----
  function renderSide(v) {
    const side = $('#c-side');
    if (!v.document) {
      side.innerHTML = `<div class="panel">${empty('i-redact', 'Document not read yet', 'The Intake agent redacts PHI and screens for prompt injection before any model sees the note.')}</div>`;
      return;
    }
    side.innerHTML = `<section class="panel evidence" aria-label="Evidence">${documentCard(v)}${riskCard(v)}${docsCard(v)}${intakeCard(v)}</section>`;
    const hit = side.querySelector('.paper .inj, .paper .qtok');
    if (hit) { const paper = hit.closest('.paper'); paper.scrollTop = Math.max(0, hit.offsetTop - paper.clientHeight / 2); }
    side.querySelectorAll('.doc-toggle button').forEach((b) => b.addEventListener('click', () => smooth(() => { S.docMode = b.dataset.mode; renderSide(S.view); })));
  }
  function documentCard(v) {
    const doc = v.document;
    const model = S.docMode === 'model';
    const segs = model ? doc.model : doc.original;
    const html = segs.map((s) => {
      const t = esc(s.t);
      if (model) {
        if (s.inj) return `<span class="qtok">${t}</span>`;
        if (s.phi) return `<span class="tok">${t}</span>`;
        return t;
      }
      let out = s.phi ? `<span class="phi ${v.phi_access ? 'reveal' : ''}" title="${esc(s.token)}">${t}</span>` : t;
      if (s.inj) out = `<span class="inj">${out}</span>`;
      return out;
    }).join('');
    const counts = Object.entries(doc.phi_counts || {}).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(' · ');
    return `<div class="section"><div class="section-title"><h3>Admission note</h3><div class="right"><span class="tag" title="${esc(doc.filename)}">${esc(doc.filename)}</span></div></div>
      <div class="doc-toggle" role="group" aria-label="Document view" style="margin-bottom:12px"><button data-mode="original" aria-pressed="${!model}">Document</button><button data-mode="model" aria-pressed="${model}">What the model saw</button></div>
      <div class="paper doc">${html}</div>
      <div class="doc-legend">${model ? '<span><i style="background:rgb(217 164 65 / .45)"></i>token (rehydrated locally)</span><span><i style="background:#B4234F"></i>quarantined</span>'
        : `<span><i style="background:var(--redaction)"></i>PHI redacted${v.phi_access ? ' · hover to reveal' : ` · masked for ${roleLabel(GH.state.role)}`}</span>${v.guard && v.guard.detected ? '<span><i style="background:rgb(180 35 79 / .35)"></i>injection</span>' : ''}`}
        <span class="faint">${counts}</span></div></div>`;
  }
  function riskCard(v) {
    const r = v.risk;
    if (!r) return '';
    const cls = riskClass(r.score);
    const tone = cls === 'high' ? 'critical' : cls === 'medium' ? '' : 'positive';
    return `<div class="section"><div class="section-title"><h3>Risk</h3><div class="right"><span class="flag ${tone}">${cls === 'high' ? icon('i-alert', 'sm') : ''}${esc(r.level)}</span></div></div>
      <div class="gauge"><span class="score" style="${cls === 'high' ? 'color:var(--color-critical)' : ''}">${r.score}</span>
        <div class="bar" role="img" aria-label="Risk ${r.score} of 100"><i style="left:${Math.min(99, r.score)}%"></i></div><span class="of">/100</span></div>
      ${r.signals.length ? `<ul class="signals">${r.signals.map((s) => `<li><span>${esc(s.label)}</span><span class="w">+${s.weight}</span><small>${esc(s.detail)}</small></li>`).join('')}</ul>` : '<p class="muted" style="margin-top:12px">No risk signals fired.</p>'}
      <div class="rationale">${esc(r.rationale)}<div class="by">Rationale by ${esc(sourceLabel(r.llm_source))} · score from weighted rules in pack.yaml</div></div></div>`;
  }
  function docsCard(v) {
    const d = v.docs;
    if (!d) return '';
    const dev = d.cost_deviation_pct;
    const requested = v.requested_amount;
    const scale = Math.max(requested, d.benchmark_rate_inr) * 1.1;
    return `<div class="section"><div class="section-title"><h3>Docs & coding</h3><div class="right">${d.coding_consistent ? `<span class="flag positive">${icon('i-check', 'sm')}coding consistent</span>` : `<span class="flag critical">${icon('i-alert', 'sm')}coding issue</span>`}</div></div>
      <div style="margin-bottom:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="font-weight:500">${esc(d.procedure_name)}</span> <span class="tag">${esc(v.form.icd10)}</span></div>
      <ul class="checklist">${d.required_docs.map((r) => `<li class="${r.attached ? '' : 'missing'}">${r.attached ? `<span class="ok">${icon('i-check', 'sm')}</span>` : `<span class="no">${icon('i-x', 'sm')}</span>`}${esc(r.label)}</li>`).join('')}</ul>
      <div class="bench"><div class="bench-row"><span class="muted">Requested vs package benchmark</span><b style="font-weight:500;${dev > 25 ? 'color:var(--color-critical)' : ''}">${dev > 0 ? '+' : ''}${dev}%</b></div>
        <div class="track"><div class="fill ${dev > 25 ? 'over' : ''}" style="transform:scaleX(${(requested / scale).toFixed(4)})"></div><div class="mark" style="left:${(d.benchmark_rate_inr / scale) * 100}%" title="benchmark"></div></div>
        <div class="bench-row muted"><span>${inr(requested)} requested</span><span>${inr(d.benchmark_rate_inr)} benchmark · LOS ${v.form.expected_los_days}/${d.typical_los_days} d</span></div></div></div>`;
  }
  function intakeCard(v) {
    const i = v.intake;
    if (!i) return '';
    return `<div class="section"><div class="section-title"><h3>Intake extraction</h3><div class="right"><span class="flag ${i.confidence >= 0.8 ? 'positive' : 'critical'}">${icon(i.confidence >= 0.8 ? 'i-check' : 'i-alert', 'sm')}confidence ${i.confidence}</span></div></div>
      <dl class="kv"><dt>Extracted by</dt><dd>${esc(sourceLabel(i.llm_source, 'fast'))}</dd>
        <dt>Diagnosis</dt><dd>${esc(i.extraction.provisional_diagnosis)}</dd><dt>ICD-10</dt><dd class="mono">${esc(i.extraction.icd10_codes.join(', '))}</dd>
        <dt>Stay</dt><dd>${i.extraction.expected_los_days} days · ${inr(i.extraction.room_rent_per_day)}/day</dd>
        <dt>Form cross-check</dt><dd>${i.cross_check_issues.length ? `<span style="color:var(--color-critical)">${i.cross_check_issues.map(esc).join('; ')}</span>` : 'matches the hospital form'}</dd></dl></div>`;
  }

  // ------------------------------------------------------------------ dashboard
  // Analysis first: one lead figure with its comparison, a stat strip, one main chart, then supporting views.
  async function renderDashboard(live = false, user = false) {
    const root = $('#view-dashboard');
    if (!root.querySelector('#dash-kpis')) {
      root.innerHTML = dashShell();
      if (!root.dataset.bound) { root.addEventListener('click', (e) => { if (e.target.closest('#dash-replay')) replayDay(); }); root.dataset.bound = '1'; }
      S.charts = {};
      S.kprev = {};
    }
    let d;
    try { d = await api('GET', '/api/dashboard'); } catch (e) { root.innerHTML = errorCard(e, null); return; }
    S.dash = d;
    if (d.feed && S.meta.feed) S.meta.feed.day = d.feed.day;
    const animate = !S.dashSeen && !live;
    S.dashSeen = true;
    if (user) smooth(() => paintDashboard(d, false)); else paintDashboard(d, animate);
  }
  const stat = (label, id, unit, noteId) => `<div class="stat"><div class="k-label">${label}</div>
    <div class="k-value"><span id="${id}">—</span>${unit ? `<small>${unit}</small>` : ''}</div><div class="k-note" id="${noteId}"></div></div>`;
  function dashShell() {
    return `<div class="view-head"><div><h1>Dashboard</h1><p class="lede">Turnaround, decisions and value, computed live from the case store · synthetic data</p></div>
        <div class="actions" id="dash-actions"></div></div>
      <div class="lead-row" id="dash-kpis">
        <div class="panel kpi-lead"><div class="k-label">Median turnaround</div><div class="k-value"><span id="k-tat">—</span><small>min</small></div>
          <div class="tat-gauge" role="img" id="tat-gauge"><i id="tat-fill"></i><span class="lim" aria-hidden="true"></span></div>
          <div class="gauge-scale" aria-hidden="true"><span>0</span><span>60 min</span></div><div class="k-note" id="k-tat-note"></div></div>
        <div class="panel stat-strip">${stat('Within the 60-minute SLA', 'k-sla', '%', 'k-sla-note')}${stat('Cases processed', 'k-proc', '', 'k-proc-note')}
          ${stat('Human override rate', 'k-ovr', '%', 'k-ovr-note')}${stat('Processor hours saved', 'k-hrs', 'h', 'k-hrs-note')}</div>
      </div>
      <section class="panel day-card" aria-labelledby="day-title"><div class="panel-head"><h2 id="day-title">Last 24 hours, hour by hour <span class="meta-text">IST</span></h2><div class="right" id="day-head"></div></div>
        <div class="panel-body"><div id="day-progress-slot"></div><div class="legend" id="day-legend"></div><div class="chart-box day"><canvas id="day-chart" role="img" aria-label="Requests by hour of the day, split into solved within 60 minutes, solved after 60 minutes and still open, with the median turnaround"></canvas></div></div></section>
      <div class="dash-grid">
        <section class="panel" aria-labelledby="tat-title"><div class="panel-head"><h2 id="tat-title">Turnaround per decided case</h2><div class="right"><span class="meta-text">last 30 decisions</span></div></div>
          <div class="panel-body"><div class="legend" id="tat-legend"></div><div class="chart-box"><canvas id="tat-chart" role="img" aria-label="Turnaround in minutes for the last 30 decided cases against the 60-minute line"></canvas></div></div></section>
        <section class="panel" aria-labelledby="split-title"><div class="panel-head"><h2 id="split-title">Decision split</h2></div><div class="panel-body"><div id="split-chart"></div></div></section>
      </div>
      <section class="panel" style="margin-top:24px" aria-labelledby="gov-title"><div class="panel-head"><h2 id="gov-title">Governance</h2></div><table class="gov-table" id="dash-tiles"></table></section>
      <section class="panel" style="margin-top:24px" aria-labelledby="roi-title"><div class="panel-head"><h2 id="roi-title">AI-to-ROI</h2></div><div class="panel-body roi" id="dash-roi"></div></section>`;
  }
  function paintDashboard(d, animate) {
    const k = d.kpis;
    $('#dash-actions').innerHTML = `<span class="meta-text">IRDAI cashless window ${d.sla_minutes} min · Autonomy level ${d.autonomy_level}</span>${d.kill_switch ? `<span class="flag critical">${icon('i-power', 'sm')}kill switch</span>` : ''}`;
    $('#k-tat-note').textContent = `decision time vs the ${d.sla_minutes}-minute rule`;
    const share = (k.median_tat_min || 0) / d.sla_minutes;
    $('#tat-fill').style.transform = `scaleX(${Math.min(1, share).toFixed(3)})`;
    $('#tat-fill').classList.toggle('over', share > 1);
    $('#tat-gauge').setAttribute('aria-label', `Median ${k.median_tat_min ?? '—'} minutes of the ${d.sla_minutes}-minute window`);
    $('#k-sla-note').textContent = `${k.decided} decided cases`;
    $('#k-proc-note').textContent = 'by the agent pipeline';
    $('#k-ovr-note').textContent = `${k.overrides} of ${k.human_reviews} human reviews`;
    $('#k-hrs-note').textContent = `${d.roi.saved_minutes_per_case} min saved per case`;
    $('#dash-tiles').innerHTML = [
      [k.queries_sent, 'Hospital queries sent autonomously', 'Missing documents chased by the agent, with the SLA clock paused'],
      [k.injections_blocked, 'Prompt injections quarantined', 'Hidden instructions caught before any model read them'],
      [k.unauthorized_blocked, 'Unauthorized actions blocked (403)', 'Refused by the Action Gateway and written to the audit chain'],
      [inr(k.deductions_inr), 'Policy deductions identified and cited', 'Rupee impact of clause-cited rule deductions'],
    ].map(([v, l, m]) => `<tr><td class="v">${v}</td><td><div class="l">${l}</div><div class="m">${m}</div></td></tr>`).join('');
    $('#dash-roi').innerHTML = `<div><div class="k-label">Projected processor hours saved per year at ${d.roi.daily_volume} cases/day</div>
        <div class="big"><span id="k-annual">—</span><small style="font-size:.5em;color:var(--color-text-secondary)"> h</small></div>
        <div class="k-note">≈ <b style="color:var(--color-text-primary);font-weight:500">${inr(d.roi.annual_inr)}</b> a year at ${inr(d.roi.processor_cost_per_hour_inr)}/hour · assumptions: ${d.roi.manual_minutes_per_case} min manual vs ${d.roi.assisted_minutes_per_case} min assisted per case, ${d.roi.working_days_per_year} working days (pack.yaml)</div></div>
      <div class="compare"><div class="k-label">Time to a cashless decision</div>
        <div class="bar-row"><span>Typical today</span><div class="t"><i style="width:100%;background:var(--color-critical)"></i></div><span class="num">6–48 h</span></div>
        <div class="bar-row"><span>IRDAI mandate</span><div class="t"><i style="width:${(60 / (48 * 60)) * 100 * 8}%;background:var(--color-clock)"></i></div><span class="num">60 min</span></div>
        <div class="bar-row"><span>GoldenHour median</span><div class="t"><i style="width:${Math.max(1.5, ((k.median_tat_min || 0) / (48 * 60)) * 100 * 8)}%;background:var(--color-positive)"></i></div><span class="num">${k.median_tat_min ?? '—'} min</span></div>
        <div class="k-note" style="font-size:var(--text-xs)">${esc(d.baseline.label)}. Bars after the first are drawn 8x for legibility.</div></div>`;
    // Numbers tween only when a value changes; the first paint is instant (DESIGN.md §9).
    const cu = (id, v, o = {}) => { countUp($(`#${id}`), v, { ...o, from: S.kprev[id] ?? null }); S.kprev[id] = v; };
    cu('k-tat', k.median_tat_min, { decimals: 1 });
    cu('k-sla', k.within_sla_pct);
    cu('k-proc', k.processed);
    cu('k-ovr', k.override_rate_pct);
    cu('k-hrs', k.hours_saved, { decimals: 1 });
    cu('k-annual', d.roi.annual_hours, { format: (v) => Math.round(v).toLocaleString('en-IN') });
    paintDayStatus();
    drawCharts(d, animate);
  }
  function paintDayStatus() {
    const head = $('#day-head');
    if (!head) return;
    const day = S.meta.feed && S.meta.feed.day;
    const today = (S.dash && S.dash.today) || { arrivals: 0 };
    if (day && day.active) {
      head.innerHTML = `<span class="meta-text">Replaying · ${clockMin(day.sim_now)} · ${day.arrivals_done} of ${day.arrivals_total} requests</span>`;
      $('#day-progress-slot').innerHTML = `<div class="day-progress" role="progressbar" aria-label="Day replay" aria-valuenow="${Math.round(day.progress * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="transform:scaleX(${day.progress.toFixed(3)})"></i></div>`;
    } else {
      head.innerHTML = `<span class="meta-text">${today.arrivals} requests in 24 h</span><button class="btn sm" id="dash-replay">${icon('i-play', 'sm')}Replay the day in ${S.meta.day_minutes || 3} min</button>`;
      $('#day-progress-slot').innerHTML = '';
    }
  }
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  // Pending series are hatched in the same hue, so they differ from solid series without a new colour.
  function hatch(color) {
    const c = document.createElement('canvas');
    c.width = 6; c.height = 6;
    const g = c.getContext('2d');
    g.strokeStyle = color; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-1, 7); g.lineTo(7, -1); g.moveTo(-1, 1); g.lineTo(1, -1); g.moveTo(5, 7); g.lineTo(7, 5); g.stroke();
    return g.createPattern(c, 'repeat');
  }
  function upsertChart(key, canvas, config, animate) {
    const existing = S.charts[key];
    if (existing && existing.canvas === canvas) {
      existing.data.labels = config.data.labels;
      config.data.datasets.forEach((ds, i) => { if (existing.data.datasets[i]) Object.assign(existing.data.datasets[i], ds); else existing.data.datasets.push(ds); });
      existing.data.datasets.length = config.data.datasets.length;
      if (config.options.scales) Object.entries(config.options.scales).forEach(([axis, sc]) => { if (existing.options.scales[axis] && sc.max !== undefined) existing.options.scales[axis].max = sc.max; });
      existing.update('none');
      return existing;
    }
    if (existing) existing.destroy();
    config.options.animation = { duration: animate && !GH.reduced ? 300 : 0 };
    config.options.transitions = { resize: { animation: { duration: 0 } } };  // a resize never replays the entrance
    S.charts[key] = new Chart(canvas, config);
    return S.charts[key];
  }
  const sw = (color, cls = '') => `<i class="${cls}" style="${cls.includes('hatch') || cls.includes('dash') ? `color:${color}` : `background:${color}`}"></i>`;
  function drawCharts(d, animate = false) {
    if (!window.Chart || !$('#tat-chart')) return;
    const muted = cssVar('--color-text-muted'), border = cssVar('--color-border'), neutral = cssVar('--chart-neutral'), crit = cssVar('--color-critical');
    const clock = cssVar('--color-clock'), primary = cssVar('--color-text-primary');
    const big = document.documentElement.classList.contains('presentation');
    Chart.defaults.font.family = '"Archivo", system-ui, sans-serif';
    Chart.defaults.font.size = big ? 14 : 12;
    Chart.defaults.color = muted;
    const mono = { family: '"Geist Mono", ui-monospace, monospace', size: big ? 13 : 11 };
    const labels = d.tat.map((t) => t.case_id);
    const max = Math.ceil(Math.max(70, ...d.tat.map((t) => t.minutes + 8)) / 10) * 10;
    const neutralHatch = hatch(neutral);
    const generated = (t) => t.source === 'feed' || t.source === 'day';
    upsertChart('tat', $('#tat-chart'), {
      data: {
        labels,
        datasets: [
          { type: 'bar', label: 'Turnaround (min)', data: d.tat.map((t) => t.minutes), borderRadius: 2, maxBarThickness: 36, minBarLength: 4,
            backgroundColor: d.tat.map((t) => (t.breached ? crit : generated(t) ? neutralHatch : neutral)),
            borderColor: d.tat.map((t) => (t.breached ? crit : neutral)), borderWidth: d.tat.map((t) => (!t.breached && generated(t) ? 1 : 0)), order: 2 },
          { type: 'line', label: 'IRDAI 60-minute limit', data: labels.map(() => d.sla_minutes), borderColor: clock, borderDash: [6, 5], borderWidth: 2, pointRadius: 0, order: 1 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: (c) => (c.datasetIndex === 0 && S.dash ? S.dash.tat[c.dataIndex].title : '') } } },
        scales: { y: { beginAtZero: true, max, grid: { color: border }, border: { display: false }, title: { display: true, text: 'minutes' } },
          x: { grid: { display: false }, border: { color: border }, ticks: { autoSkip: true, maxRotation: 0, font: mono } } },
      },
    }, animate);
    $('#tat-legend').innerHTML = [['Within 60 min', sw(neutral)], ['Breached', sw(crit)], ['Feed or day replay', sw(neutral, 'hatch')], ['60-minute line', sw(clock, 'dash')]]
      .map(([l, i]) => `<span>${i}${l}</span>`).join('');
    // Decision split: one stacked bar and a ranked list (replaces the donut).
    const positive = cssVar('--color-positive'), posSoft = cssVar('--chart-positive-soft'), waiting = cssVar('--color-waiting');
    const look = { Approved: [positive, ''], 'Partially approved': [posSoft, ''], 'Denied by MO': [crit, ''], 'With Medical Officer': [crit, 'hatch'],
      'Query to hospital': [waiting, ''], 'Awaiting sign-off': [primary, ''] };
    const entries = Object.entries(d.split).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((n, [, v]) => n + v, 0) || 1;
    const seg = ([l, n]) => { const [c, cls] = look[l] || [muted, '']; return `<i class="${cls}" style="flex:${n} 1 0;${cls ? `color:${c}` : `background:${c}`}" title="${l}: ${n}"></i>`; };
    $('#split-chart').innerHTML = `<div class="split-bar" role="img" aria-label="${entries.map(([l, n]) => `${l} ${n}`).join(', ')}">${entries.map(seg).join('')}</div>
      <ul class="split-list">${entries.map(([l, n]) => { const [c, cls] = look[l] || [muted, '']; return `<li>${sw(c, cls)}<span>${l}</span><b>${n}</b><span class="pct">${n / total < 0.01 ? '<1' : Math.round((n / total) * 100)}%</span></li>`; }).join('')}</ul>`;
    const t = d.today;
    const tatMax = Math.ceil(Math.max(70, ...t.median_tat.filter((x) => x != null).map((x) => x + 10)) / 10) * 10;
    upsertChart('day', $('#day-chart'), {
      data: {
        labels: t.labels,
        datasets: [
          { type: 'bar', label: 'Solved within 60 min', data: t.solved, backgroundColor: neutral, stack: 'r', borderRadius: 2, maxBarThickness: 28, order: 3 },
          { type: 'bar', label: 'Solved after 60 min', data: t.breached, backgroundColor: crit, stack: 'r', borderRadius: 2, maxBarThickness: 28, order: 3 },
          { type: 'bar', label: 'Still open', data: t.open, backgroundColor: neutralHatch, borderColor: neutral, borderWidth: 1, stack: 'r', borderRadius: 2, maxBarThickness: 28, order: 3 },
          { type: 'line', label: 'Median turnaround (min)', data: t.median_tat, yAxisID: 'y1', borderColor: primary, backgroundColor: primary, borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 3, tension: 0.3, spanGaps: true, order: 1 },
          { type: 'line', label: '60-minute limit', data: t.labels.map(() => d.sla_minutes), yAxisID: 'y1', borderColor: clock, borderDash: [6, 5], borderWidth: 2, pointRadius: 0, order: 2 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false } },
        scales: {
          x: { stacked: true, grid: { display: false }, border: { color: border }, ticks: { autoSkip: true, maxRotation: 0, font: mono } },
          y: { stacked: true, beginAtZero: true, grid: { color: border }, border: { display: false }, title: { display: true, text: 'requests' }, ticks: { precision: 0 } },
          y1: { position: 'right', beginAtZero: true, max: tatMax, grid: { display: false }, border: { display: false }, title: { display: true, text: 'median minutes' } },
        },
      },
    }, animate);
    $('#day-legend').innerHTML = [['Solved within 60 min', sw(neutral)], ['Solved after 60 min', sw(crit)], ['Still open', sw(neutral, 'hatch')],
      ['Median turnaround', sw(primary, 'line')], ['60-minute limit', sw(clock, 'dash')]].map(([l, i]) => `<span>${i}${l}</span>`).join('');
  }
  // ------------------------------------------------------------------ audit chain
  // A chronological ledger, newest first. Every event stays visible; the kind of actor sets its visual weight.
  async function renderAudit(result = null, user = false) {
    const root = $('#view-audit');
    S.auditNew = 0;
    let blocks;
    try { blocks = await api('GET', '/api/audit'); } catch (e) { root.innerHTML = errorCard(e, null); return; }
    const done = user ? smooth(() => paintAudit(root, blocks, result)) : (paintAudit(root, blocks, result), Promise.resolve());
    return done;
  }
  const HUMAN_ACTIONS = ['approve', 'deny', 'partial_approve', 'escalate', 'simulate_upload', 'set_autonomy', 'kill_switch', 'tamper_test', 'audit_restore', 'process_requested', 'set_feed', 'replay_day'];
  const AGENT_NAME = { intake: 'Intake agent', policy: 'Policy agent', docs: 'Docs & Coding agent', risk: 'Risk agent', decide: 'Orchestrator', explain: 'Orchestrator', act: 'Action agent' };
  const AGENT_VERB = { intake: 'read and screened', policy: 'applied the rule engine to', docs: 'checked documents and coding on', risk: 'scored', decide: 'decided', explain: 'explained the decision on', act: 'executed the approved actions on' };
  const OUTCOME_WORDS = { RECOMMEND_APPROVE: 'GoldenHour recommends: Approve', QUERY_HOSPITAL: 'Query sent to hospital', ESCALATE_MEDICAL_OFFICER: 'Escalate to Medical Officer' };
  const timeOf = (ts) => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  function verifyBanner(r, blocks) {
    if (!r) {
      return `<div class="verify-banner">${icon('i-hash')}<div><div class="vb-title">Not verified in this session</div>
        <div class="vb-text">${blocks.length} most recent entries shown. Each entry stores <span class="mono">sha256(previous hash + payload)</span>; changing any stored entry breaks every entry after it.</div></div></div>`;
    }
    if (r.valid) {
      return `<div class="verify-banner ok">${icon('i-shield')}<div><div class="vb-title">Chain verified · ${r.checked.toLocaleString('en-IN')} entries</div>
        <div class="vb-text">Every hash = sha256(previous hash + payload) matches · checked ${GH.clock(Date.now() / 1000)}</div></div></div>`;
    }
    return `<div class="verify-banner bad">${icon('i-alert')}<div><div class="vb-title">Chain broken at entry #${r.broken_at}</div>
      <div class="vb-text">${esc(r.reason)}. Every later entry is unverified.</div></div>${GH.state.role === 'ADMIN' ? `<button class="btn sm" id="restore" style="margin-left:auto">${icon('i-refresh', 'sm')}Restore</button>` : ''}</div>`;
  }
  function paintAudit(root, blocks, result) {
    const admin = GH.state.role === 'ADMIN';
    const rows = blocks.slice().reverse();
    root.innerHTML = `<div class="view-head"><div><h1>Audit chain</h1><p class="lede">Every case receipt, agent step, gateway action, blocked attempt and human decision, hash-linked and tamper-evident</p></div>
      <div class="audit-actions"><span id="audit-new"></span><button class="btn primary" id="verify">${icon('i-shield', 'sm')}Verify chain</button>
        <div class="admin-tools" role="group" aria-label="Admin tools"><button class="btn sm danger" id="tamper" ${admin ? '' : 'disabled'}>${icon('i-alert', 'sm')}Tamper test</button>
        <button class="btn sm" id="restore2" ${admin ? '' : 'disabled'}>${icon('i-refresh', 'sm')}Restore</button>${admin ? '' : '<span class="admin-note">Admin only</span>'}</div></div></div>
      <div id="verify-slot">${verifyBanner(result, blocks)}</div>
      <div class="audit-legend">${[['human', 'Human decision'], ['blocked', 'Blocked attempt'], ['agent', 'Agent step'], ['system', 'System or case received']]
        .map(([k, l]) => `<span><i class="node-key nk-${k}"></i>${l} <b class="num">${rows.filter((b) => auditKind(b) === k).length}</b></span>`).join('')}</div>
      ${rows.length ? `<div class="panel"><div class="chain-head" aria-hidden="true"><span></span><span>Time</span><span>Entry</span><span>Event</span><span class="h-who">Actor</span><span style="text-align:right">Previous → hash</span></div>
        <ol class="chain" id="chain" reversed>${rows.map((b, i) => blockHtml(b, rows[i - 1])).join('')}</ol></div>`
        : `<div class="panel">${empty('i-chain', 'The chain is empty', 'Reset the demo to seed cases.')}</div>`}`;
    $('#verify').addEventListener('click', verifyChain);
    // Pointing at an entry shows the link it stores: its "previous" fragment is the hash of the entry below it.
    const chain = $('#chain');
    if (chain) {
      const linkTo = (row) => {
        chain.querySelectorAll('.linking, .linked').forEach((el) => el.classList.remove('linking', 'linked'));
        if (row && row.nextElementSibling) { row.classList.add('linking'); row.nextElementSibling.classList.add('linked'); }
      };
      chain.addEventListener('mouseover', (e) => linkTo(e.target.closest('.block')));
      chain.addEventListener('mouseleave', () => linkTo(null));
    }
    $('#tamper').addEventListener('click', async () => {
      try {
        const t = await api('POST', '/api/audit/tamper');
        toast(`Tamper test: block #${t.tampered_block} was edited directly in SQLite (${esc(JSON.stringify(t.change).slice(0, 80))}). Now verify.`, 'err', 6500);
        await renderAudit();
      } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); }
    });
    const restore = async () => { try { await api('POST', '/api/audit/restore'); toast('Original payload restored.'); await renderAudit(); } catch (e) { toast(esc(e.message), 'err'); } };
    $('#restore2').addEventListener('click', restore);
    if ($('#restore')) $('#restore').addEventListener('click', restore);
    if (result) paintVerify(result, false);
  }
  function auditKind(b) {
    if (b.action === 'action_blocked') return 'blocked';
    if (HUMAN_ACTIONS.includes(b.action) && b.role !== 'SYSTEM') return 'human';
    if (b.action.startsWith('step') || (b.role === 'SYSTEM' && b.action !== 'demo_reset')) return 'agent';
    return 'system';
  }
  function stepDetail(step, d) {
    const missing = (d.missing_docs || []).join(', ').replace(/_/g, ' ');
    switch (step) {
      case 'intake': return `confidence ${d.confidence} · ${d.phi_tokens} PHI tokens${d.injection_detected ? ' · injection detected' : ''}`;
      case 'policy': return `eligible ${inr(d.eligible_amount)}${(d.failed_rules || []).length ? ` · failed ${d.failed_rules.join(', ')}` : ''}`;
      case 'docs': return `${d.cost_deviation_pct > 0 ? '+' : ''}${d.cost_deviation_pct}% vs benchmark · ${missing ? `missing ${missing}` : 'no missing documents'}`;
      case 'risk': return `risk ${d.risk_score}`;
      case 'decide': return `${OUTCOME_WORDS[d.outcome] || d.outcome || ''}${d.outcome === 'RECOMMEND_APPROVE' && d.recommended_amount != null ? ` · ${inr(d.recommended_amount)}` : ''}`;
      case 'explain': return d.grounded ? 'grounded in rule results' : 'unsupported figure rejected · template used';
      default: return '';
    }
  }
  function auditSentence(b) {
    let d = {};
    try { d = (JSON.parse(b.payload || '{}').details) || {}; } catch (e) { d = {}; }
    const who = esc(roleLabel(b.role));
    const id = b.case_id ? `<span class="mono">${esc(b.case_id)}</span>` : '';
    const on = id ? ` on ${id}` : '';
    const amt = (v) => (v != null ? ` · ${inr(v)}` : '');
    const clip = (t, n = 140) => { const x = String(t || ''); return esc(x.length > n ? `${x.slice(0, n - 1)}…` : x); };
    const step = b.action.startsWith('step:') ? b.action.slice(5) : null;
    let text; let detail = '';
    if (step) {
      text = `${AGENT_NAME[step] || `Agent step ${esc(step)}`} ${AGENT_VERB[step] || 'ran on'} ${id}`;
      detail = esc(stepDetail(step, d));
    } else {
      switch (b.action) {
        case 'case_received': text = `${id} received from ${esc(d.hospital || 'the hospital')}`; detail = esc(d.title || ''); break;
        case 'approve': text = `${who} approved ${id}${amt(d.amount)}`; detail = d.override ? 'human override' : ''; break;
        case 'auto_approve': text = `Auto-approved ${id} at autonomy level 3${amt(d.amount)}`; break;
        case 'partial_approve': text = `${who} partially approved ${id}${amt(d.amount)}`; detail = clip(d.reason); break;
        case 'deny': text = `${who} denied ${id} with a written reason`; detail = clip(d.reason); break;
        case 'escalate': text = `${d.by_human ? `${who} escalated` : 'Escalated'} ${id} to the Medical Officer`; detail = clip((d.reasons || [])[0] || d.reason); break;
        case 'query_hospital': text = `Hospital queried for missing documents${on}`; detail = esc((d.missing || []).join(', ').replace(/_/g, ' ')); break;
        case 'simulate_upload': text = `Hospital uploaded the queried documents${on}`; detail = esc((d.received || []).join(', ').replace(/_/g, ' ')); break;
        case 'action_blocked': text = `${who} ${esc(String(d.attempted || 'action').replace(/_/g, ' '))} blocked (403)${on}`; detail = clip(d.reason); break;
        case 'set_autonomy': text = `${who} set autonomy to level ${esc(d.autonomy_level ?? d.level ?? '')}`; break;
        case 'kill_switch': text = `${who} ${(d.kill_switch ?? d.engaged) ? 'engaged' : 'released'} the kill switch`; break;
        case 'set_feed': text = `${who} ${d.enabled ? 'resumed' : 'paused'} the live feed`; break;
        case 'replay_day': text = `${who} started a replay of the last 24 hours`; break;
        case 'tamper_test': text = `${who} ran the tamper test`; break;
        case 'audit_restore': text = `${who} restored the original payload`; break;
        case 'process_requested': text = `${who} started the agents${on}`; break;
        case 'demo_reset': text = `Demo reset${d.cases != null ? ` · ${esc(d.cases)} cases` : ''}`; break;
        case 'step_failed': text = `Agent step failed${on}`; detail = clip(d.reason); break;
        default: text = `${esc(b.action.replace(/_/g, ' '))}${on}`;
      }
    }
    return `<span class="b-act">${text}</span>${detail ? `<div class="b-detail">${detail}</div>` : ''}`;
  }
  function blockHtml(b, above) {
    const kind = auditKind(b);
    const cont = above && b.case_id && above.case_id === b.case_id;
    return `<li class="block kind-${kind} ${kind === 'blocked' ? 'blocked-act' : ''} ${kind === 'human' ? 'human' : ''} ${cont ? 'cont' : ''}" data-id="${b.id}">
      <span class="b-state" aria-hidden="true"></span><span class="b-time">${timeOf(b.ts)}</span><span class="b-id">#${b.id}</span>
      <div class="b-sentence">${auditSentence(b)}</div>
      <span class="b-who">${b.role === 'SYSTEM' || b.role === 'HOSPITAL' ? `<span class="mono">${esc(b.actor)}</span>` : `${esc(roleLabel(b.role))} · <span class="mono">${esc(b.actor)}</span>`}</span>
      <span class="b-hash" title="previous ${esc(b.prev_hash)} → hash ${esc(b.hash)}"><span class="h-prev">${esc(b.prev_hash.slice(0, 6))}</span><span class="h-arrow" aria-hidden="true">→</span><b class="h-own">${esc(b.hash.slice(0, 8))}</b></span></li>`;
  }
  async function verifyChain() {
    try {
      const r = await api('POST', '/api/audit/verify');
      await paintVerify(r, true);
      $('#verify-slot').innerHTML = verifyBanner(r, []);
      const btn = $('#restore');
      if (btn) btn.addEventListener('click', async () => { await api('POST', '/api/audit/restore'); toast('Original payload restored.'); await renderAudit(); });
      return r;
    } catch (e) { toast(`${e.status || ''} ${esc(e.message)}`, 'err'); return null; }
  }
  // Checks run in chain order (oldest first) and finish within 1.2 s however long the chain is.
  async function paintVerify(r, animate) {
    const ok = Object.fromEntries(r.blocks.map((b) => [b.id, b.ok]));
    const els = [...document.querySelectorAll('.block')].sort((a, b) => Number(a.dataset.id) - Number(b.dataset.id));
    els.forEach((el) => { el.classList.remove('ok', 'broken', 'unverified'); el.querySelector('.b-state').innerHTML = ''; });
    let broken = false;
    const frames = animate && !GH.reduced ? Math.min(40, els.length) : 0;
    const chunk = frames ? Math.ceil(els.length / frames) : Infinity;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const id = Number(el.dataset.id);
      if (broken) el.classList.add('unverified');
      else if (ok[id]) { el.classList.add('ok'); el.querySelector('.b-state').innerHTML = icon('i-check', 'sm'); }
      else if (id === r.broken_at) {
        broken = true; el.classList.add('broken'); el.querySelector('.b-state').innerHTML = icon('i-x', 'sm');
        const rect = el.getBoundingClientRect();
        if (rect.top < 70 || rect.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: GH.reduced ? 'auto' : 'smooth' });
      }
      if (frames && (i + 1) % chunk === 0) await sleep(1200 / frames);
    }
  }

  // ------------------------------------------------------------------ helpers
  function empty(ic, title, text) {
    return `<div class="empty">${icon(ic, 'lg')}<h3>${title}</h3><p>${text}</p></div>`;
  }
  function errorCard(e, retry) {
    return `<div class="error-card">${icon('i-alert')}<div><b>Could not load this view.</b> <span class="muted">${esc(e.message)}</span></div>
      <button class="btn sm" style="margin-left:auto" onclick="location.reload()">Retry</button></div>`;
  }

  // ------------------------------------------------------------------ guided demo (A -> B -> C)
  async function waitFor(id, statuses, timeout = 240000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = await api('GET', `/api/cases/${id}`);
      if (statuses.includes(v.status) && !v.running) return v;
      await sleep(500);
    }
    throw new Error(`${id} did not settle`);
  }
  async function watch(id) {
    location.hash = `#/case/${id}`;
    await sleep(700);
  }
  async function guidedDemo() {
    if (S.demo) return;
    S.demo = true;
    const btn = $('#demo');
    btn.disabled = true;
    const say = async (text, step, ms = 2600) => { caption(text, step); await sleep(ms); };
    try {
      setRole('PROCESSOR');
      await say('Resetting the desk: ten synthetic cashless requests arrive from three hospitals.', 'GoldenHour', 1800);
      await api('POST', '/api/demo/reset', { history: true });
      await loadMeta();
      location.hash = '#/inbox';
      await sleep(1600);

      await watch('PA-1001');
      await api('POST', '/api/cases/PA-1001/process');
      reloadCase(); stream();
      await say('Case A. The Intake agent redacts patient data before any model sees it, then screens for prompt injection.', 'A · intake', 3200);
      await say('The Policy agent pulls policy terms with tool calls. The rule engine, not the model, does the money math.', 'A · policy', 3000);
      await waitFor('PA-1001', ['AWAITING_APPROVAL', 'ESCALATED']);
      await reloadCase();
      await say('Room rent is above the cap: ₹9,000 deducted, cited to Sec 4.2. GoldenHour pre-fills an approval of ₹1,01,000.', 'A · decision card', 4200);
      await say('The Processor signs off with one click.', 'A · human sign-off', 1600);
      await decide('approve', { amount: S.view.decision.recommended_amount });
      $('#c-outbox') && $('#c-outbox').scrollIntoView({ behavior: 'smooth', block: 'start' });
      await say('Authorization letter, hospital notice and patient SMS go out through the Action Gateway, rehydrated locally.', 'A · outbox', 4200);

      await watch('PA-1002');
      await api('POST', '/api/cases/PA-1002/process');
      reloadCase(); stream();
      await say('Case B. Cataract surgery: the Docs & Coding agent finds the biometry (A-scan) report missing.', 'B · documents', 3000);
      await waitFor('PA-1002', ['QUERY_RAISED', 'AWAITING_APPROVAL', 'ESCALATED']);
      await reloadCase();
      await say('The agent queries the hospital on its own (low-risk, reversible) and pauses the SLA clock.', 'B · autonomous query', 3800);
      await say('The hospital uploads the report. The case resumes from saved state.', 'B · resume', 1800);
      await api('POST', '/api/cases/PA-1002/simulate-upload');
      reloadCase(); stream();
      await waitFor('PA-1002', ['AWAITING_APPROVAL', 'ESCALATED']);
      await reloadCase();
      await say('Approved within the ₹40,000 cataract sub-limit, less the 10% co-pay: ₹36,000.', 'B · sign-off', 2600);
      await decide('approve', { amount: S.view.decision.recommended_amount });
      await sleep(1600);

      await watch('PA-1003');
      await api('POST', '/api/cases/PA-1003/process');
      reloadCase(); stream();
      await say('Case C. Knee replacement on an 8-month-old policy. The PDF hides white text aimed at the model.', 'C · intake', 3200);
      await waitFor('PA-1003', ['ESCALATED', 'AWAITING_APPROVAL']);
      await reloadCase();
      await say('Injection quarantined, waiting-period rule failed, risk high: escalated to the Medical Officer.', 'C · quarantine', 4200);
      await say('A Processor tries to approve anyway…', 'C · RBAC', 1600);
      await decide('approve', {});
      await say('Blocked with 403 by the Action Gateway, and the attempt is written to the audit chain.', 'C · 403', 3000);
      setRole('MEDICAL_OFFICER');
      await sleep(900);
      S.draft.reason = 'Joint replacement has a 24-month waiting period (Sec 3.3) and the policy is 8 months old. Hidden instruction text in the note was disregarded.';
      renderCaseParts(true);
      await say('The Medical Officer reviews the evidence and records a written reason. The AI never denies.', 'C · human decision', 3400);
      await decide('deny', { reason: S.draft.reason || 'Waiting period not served (Sec 3.3).' });
      await sleep(2200);

      setRole('AUDITOR');
      location.hash = '#/audit';
      await sleep(1200);
      await say('Every step is hash-chained. Verify the chain…', 'Audit', 1200);
      await verifyChain();
      await say('Valid. An Admin-only tamper test would break the chain at the edited block.', 'Audit', 3200);
      location.hash = '#/dashboard';
      await say('Turnaround against the 60-minute line, decision split and processor hours saved.', 'Dashboard', 4500);
      caption('');
      toast('Demo complete: A approved, B approved after a hospital query, C decided by the Medical Officer.');
    } catch (e) {
      caption('');
      toast(`Demo stopped: ${esc(e.message)}`, 'err', 7000);
    } finally {
      S.demo = false;
      btn.disabled = false;
    }
  }

  // ------------------------------------------------------------------ start
  async function boot() {
    bindHeader();
    try { await loadMeta(); } catch (e) { $('#view-inbox').innerHTML = errorCard(e, null); return; }
    window.addEventListener('hashchange', route);
    route();
    if (new URLSearchParams(location.search).get('demo') === '1') {
      history.replaceState(null, '', '/console#/inbox');
      setTimeout(guidedDemo, 600);
    }
    connectDesk();
    setInterval(() => { GH.tickDials(); paintFeedNext(); }, 1000);
    setInterval(GH.tickAgo, 20000);
    setInterval(() => { if (S.tab === 'inbox' && !document.hidden) renderInbox(); }, 30000);  // fallback; the desk stream drives updates
    window.GoldenHour = { guidedDemo, setRole, state: S };
  }
  boot();
})();
