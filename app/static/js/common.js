/* Shared helpers: API client (sends the demo role), INR formatting, icons, SLA sun-dial, toasts, captions, theme.
   Visual rules live in DESIGN.md; colours are read from the CSS tokens so both themes stay in step. */
window.GH = (() => {
  const store = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  const state = { role: store.get('gh.role', 'PROCESSOR') };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function api(method, path, body) {
    const res = await fetch(path, {
      method, headers: { 'Content-Type': 'application/json', 'X-Role': state.role },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && data.detail) || res.statusText);
      err.status = res.status; err.data = data;
      throw err;
    }
    return data;
  }

  function inr(n, { sign = false } = {}) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    const v = Math.round(Number(n));
    let s = String(Math.abs(v));
    if (s.length > 3) {
      let head = s.slice(0, -3); const tail = s.slice(-3); const parts = [];
      while (head.length > 2) { parts.unshift(head.slice(-2)); head = head.slice(0, -2); }
      if (head) parts.unshift(head);
      s = parts.join(',') + ',' + tail;
    }
    return (v < 0 ? '−' : sign && v > 0 ? '+' : '') + '₹' + s;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="/static/vendor/icons.svg#${id}"/></svg>`;

  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() / 1000 - ts) / 60));
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    return `${h} h ${m % 60} min ago`;
  }
  const clock = (ts) => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  /* ---- theme: dark by default, independent of the OS; presentation mode is separate (scale only) ---- */
  const theme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  let clockRamp = null;
  function hexRgb(h) { const m = String(h).trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16)); }
  function readClockRamp() {
    const cs = getComputedStyle(document.documentElement);
    clockRamp = [hexRgb(cs.getPropertyValue('--color-clock-start')), hexRgb(cs.getPropertyValue('--color-clock-end'))];
  }
  function setTheme(next) {
    document.documentElement.dataset.theme = next;
    store.set('gh.theme', next);
    readClockRamp();
    tickDials();
  }

  /* ---- SLA sun-dial (the signature): gold is the clock. The large dial is a minute dial: 60 ticks, one per minute of the
     IRDAI window, with quarter-hour ticks longer. Elapsed minutes light in the gold ramp (warming as the hour runs out) and
     the minute in progress is the hand. The inbox dial is the same clock at 36 px: twelve five-minute segments.
     Breached = critical (every tick, "min over"), paused = waiting, decided = positive. ---- */
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  function dialColor(f) {
    if (!clockRamp) readClockRamp();
    const [a, b] = clockRamp;
    const t = Math.min(Math.max(f, 0), 1);
    return `rgb(${lerp(a[0], b[0], t)},${lerp(a[1], b[1], t)},${lerp(a[2], b[2], t)})`;
  }
  const polar = (c, r, deg) => { const a = (deg * Math.PI) / 180; return [+(c + r * Math.sin(a)).toFixed(2), +(c - r * Math.cos(a)).toFixed(2)]; };
  const arcPath = (c, r, d0, d1) => { const [x0, y0] = polar(c, r, d0), [x1, y1] = polar(c, r, d1); return `M${x0} ${y0}A${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  function dialState(elapsed, budget, paused, done) {
    const breached = elapsed > budget;
    const minsLeft = Math.ceil((budget - elapsed) / 60);
    const big = done ? Math.max(1, Math.round(elapsed / 60)) : breached ? `+${Math.ceil((elapsed - budget) / 60)}` : Math.max(0, minsLeft);
    const unit = done ? 'min taken' : breached ? 'min over' : paused ? 'paused' : 'min left';
    const cls = done ? 'done' : breached ? 'breached' : paused ? 'paused' : '';
    const fixed = done ? (breached ? 'var(--color-critical)' : 'var(--color-positive)') : breached ? 'var(--color-critical)' : paused ? 'var(--color-waiting)' : null;
    const minute = Math.min(59, Math.max(0, Math.floor((elapsed / budget) * 60)));  // the minute of the window in progress
    return { breached, big, unit, cls, fixed, minute, live: !done && !breached };
  }
  function dial(sla, size = 'sm') {
    const px = size === 'lg' ? 128 : 36;
    return `<div class="dial ${size}${size === 'lg' ? ' intro' : ''}" data-live="1" data-elapsed="${sla.elapsed_s}" data-budget="${sla.budget_s}"
      data-paused="${sla.paused ? 1 : 0}" data-done="${sla.done ? 1 : 0}" data-t="${Date.now()}" data-born="${Date.now()}" data-px="${px}" data-size="${size}" data-sig="${dialSig(sla.elapsed_s, sla.budget_s, sla.paused, sla.done)}">
      ${dialInner(sla.elapsed_s, sla.budget_s, sla.paused, sla.done, size)}</div>`;
  }
  function dialSig(elapsed, budget, paused, done) {
    const st = dialState(elapsed, budget, paused, done);
    return `${st.cls}|${st.minute}|${st.big}|${theme()}`;
  }
  function dialInner(elapsed, budget, paused, done, size) {
    const st = dialState(elapsed, budget, paused, done);
    const lit = st.breached ? 60 : st.minute;  // fully elapsed minutes
    const colour = (i) => st.fixed || dialColor(i / 59);
    let marks = '';
    if (size === 'lg') {
      const c = 64;
      for (let i = 0; i < 60; i++) {
        const quarter = i % 15 === 0, five = i % 5 === 0;
        const hand = st.live && i === st.minute;
        const r0 = hand ? 44 : quarter ? 50 : five ? 52 : 54.5, r1 = hand ? 62 : 59;
        const [x0, y0] = polar(c, r0, i * 6), [x1, y1] = polar(c, r1, i * 6);
        const on = i < lit || hand || (st.fixed && !st.live && i < Math.max(1, lit));
        marks += `<line class="tk${on ? ' lit' : ''}${hand ? ' hand' : ''}" style="--i:${i}${on ? `;stroke:${colour(i)}` : ''}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"
          stroke-width="${hand ? 2.5 : quarter ? 2 : five ? 1.6 : on ? 1.5 : 1.1}"/>`;
      }
      return `<svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true"><circle class="face" cx="${c}" cy="${c}" r="41"/>${marks}</svg>
        <div class="center"><div class="mins ${st.cls}">${st.big}</div><div class="unit">${st.unit}</div></div>
        <span class="sr-only">${st.unit} ${st.big}</span>`;
    }
    // compact: twelve five-minute segments; the segment in progress fills by the minute
    const c = 18, r = 15.5, f = st.breached ? 1 : Math.min(elapsed / budget, 1);
    for (let k = 0; k < 12; k++) {
      const d0 = k * 30 + 3, d1 = k * 30 + 27;
      marks += `<path class="seg" d="${arcPath(c, r, d0, d1)}"/>`;
      const fill = st.fixed && !st.live ? Math.min(1, Math.max(0, f * 12 - k)) : Math.min(1, Math.max(0, (st.minute + (st.live ? 1 : 0)) / 5 - k));
      if (fill > 0) marks += `<path class="seg on" style="stroke:${colour(k * 5 + 2)}" d="${arcPath(c, r, d0, d0 + (d1 - d0) * fill)}"/>`;
    }
    return `<svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">${marks}</svg>
      <div class="center"><div class="mins ${st.cls}">${st.big}</div><div class="unit">${st.unit}</div></div>
      <span class="sr-only">${st.unit} ${st.big}</span>`;
  }
  function tickDials() {
    document.querySelectorAll('.dial[data-live]').forEach((el) => {
      const d = el.dataset;
      const live = d.paused !== '1' && d.done !== '1';
      const elapsed = Number(d.elapsed) + (live ? (Date.now() - Number(d.t)) / 1000 : 0);
      el.classList.toggle('breached', elapsed > Number(d.budget));
      if (el.classList.contains('intro') && Date.now() - Number(d.born) > 1600) el.classList.remove('intro');
      // repaint only when what the dial shows changes (once a minute), so the newest tick's fade is not restarted
      const sig = dialSig(elapsed, Number(d.budget), d.paused === '1', d.done === '1');
      if (d.sig === sig) return;
      d.sig = sig;
      el.innerHTML = dialInner(elapsed, Number(d.budget), d.paused === '1', d.done === '1', d.size);
    });
  }

  // Point an existing dial at fresh server numbers without rebuilding the row it sits in.
  function syncDial(el, sla) {
    if (!el || !sla) return;
    const d = el.dataset;
    d.elapsed = sla.elapsed_s; d.budget = sla.budget_s; d.paused = sla.paused ? 1 : 0; d.done = sla.done ? 1 : 0; d.t = Date.now();
  }
  const agoHtml = (ts) => `<span class="ago" data-ts="${ts}">${ago(ts)}</span>`;
  function tickAgo() {
    document.querySelectorAll('.ago[data-ts]').forEach((el) => {
      const text = ago(Number(el.dataset.ts));
      if (el.textContent !== text) el.textContent = text;
    });
  }

  function toast(msg, kind = 'ok', ms = 4500) {
    const box = document.getElementById('toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `${icon(kind === 'err' ? 'i-alert' : 'i-check')}<div>${msg}</div>`;
    box.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  function caption(text, step = '') {
    const slot = document.getElementById('caption-slot');
    if (!slot) return;
    slot.innerHTML = text ? `<div class="caption">${step ? `<span class="step">${esc(step)}</span>` : ''}<span>${text}</span></div>` : '';
  }

  // Numbers tween only when a value changes (from its previous value, 400 ms); first paint is instant.
  function countUp(el, to, { decimals = 0, suffix = '', format = null, instant = false, from = null } = {}) {
    if (!el) return;
    if (to === null || to === undefined) { el.textContent = '—'; return; }
    const render = (v) => { el.innerHTML = (format ? format(v) : v.toFixed(decimals)) + suffix; };
    if (reduced || instant || from === null || from === to) { render(to); return; }
    const start = performance.now(), dur = 400;
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      render(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  return { state, store, api, inr, esc, icon, ago, agoHtml, tickAgo, clock, dial, syncDial, tickDials, toast, caption, countUp, sleep, reduced, theme, setTheme };
})();
