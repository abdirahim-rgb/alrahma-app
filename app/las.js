// Kodlås för Morgonens adhkar. Koden sparas aldrig, bara ett saltat PBKDF2-avtryck i din privata del av databasen.
(function () {
  const body = document.body;
  const lock = document.querySelector('.lq-lock');
  if (!lock) return;
  const $ = (s) => lock.querySelector(s);
  const ITER = 210000;
  let ref = null, rec = null, wrong = 0, waitUntil = 0;
  // Visa sidan ändå om ingenting svarar inom 8 sekunder.
  const failsafe = setTimeout(() => { if (lock.hidden) body.classList.remove('is-checking'); }, 8000);
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function derive(pw, salt, iter) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(salt), iterations: iter, hash: 'SHA-256' }, key, 256));
  }
  const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
  const flagKey = () => rec ? 'adh-upplast-' + rec.hash.slice(0, 16) : '';
  const getFlag = () => { try { return rec && sessionStorage.getItem(flagKey()) === '1'; } catch (e) { return false; } };
  const setFlag = (on) => { try { if (!rec) return; if (on) sessionStorage.setItem(flagKey(), '1'); else sessionStorage.removeItem(flagKey()); } catch (e) { /* inget */ } };

  const isText = () => lock.classList.contains('is-text');
  const v = (id) => { const el = lock.querySelector('#' + id + (isText() ? '-t' : '')); return el ? el.value : ''; };
  const clear = (id) => lock.querySelectorAll('#' + id + ', #' + id + '-t').forEach((i) => { i.value = ''; });
  const visForm = () => lock.querySelector('form:not([hidden])');
  let target = null;
  const setTarget = (inp) => { lock.querySelectorAll('input.is-target').forEach((i) => i.classList.remove('is-target')); target = inp; if (inp) inp.classList.add('is-target'); };
  const firstNum = () => { const f = visForm(); return f ? f.querySelector('input.lk-n') : null; };
  function setKb(text) {
    lock.classList.toggle('is-text', text);
    lock.querySelectorAll('[data-lk-kb]').forEach((b) => { b.hidden = b.dataset.lkKb === (text ? 'text' : 'num'); });
    try { localStorage.setItem('adh.tangent', text ? 'text' : 'num'); } catch (e) { /* inget */ }
  }
  function msg(name) { lock.querySelectorAll('[data-msg]').forEach((p) => { p.hidden = p.dataset.msg !== name; }); }
  function mode(m) {
    const open = m !== null;
    lock.hidden = !open;
    body.classList.toggle('is-locked', m === 'unlock');
    body.classList.remove('is-checking');
    clearTimeout(failsafe);
    lock.classList.toggle('is-panel', open && m !== 'unlock');
    lock.querySelectorAll('[data-lk]').forEach((el) => { el.hidden = !el.dataset.lk.endsWith('-' + m); });
    lock.querySelectorAll('input').forEach((i) => { i.value = ''; });
    msg('');
    document.querySelectorAll('[data-lk-action]').forEach((b) => { const a = b.dataset.lkAction; b.hidden = !ref || (a === 'setup' ? !!rec : !rec); });
    setTarget(open ? firstNum() : null);
    if (open) setTimeout(() => { const f = lock.querySelector('form:not([hidden]) input.' + (isText() ? 'lk-t' : 'lk-n')); if (f) f.focus({ preventScroll: true }); }, 0);
  }

  lock.addEventListener('focusin', (ev) => { if (ev.target.matches && ev.target.matches('input.lk-n')) setTarget(ev.target); });
  lock.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => {
    const f = visForm(); if (!f) return;
    const t = target && f.contains(target) ? target : firstNum(); if (!t) return;
    setTarget(t);
    const k = b.dataset.key;
    if (k === 'del') { t.value = t.value.slice(0, -1); return; }
    if (k === 'ok') {
      const nums = [...f.querySelectorAll('input.lk-n')]; const i = nums.indexOf(t);
      if (i < nums.length - 1 && t.value) { setTarget(nums[i + 1]); return; }
      if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true }));
      return;
    }
    if (t.value.length < 16) t.value += k;
  }));
  // Medan rutan är öppen ska sidans egna kortkommandon (pilar, mellanslag) inte styra korten bakom.
  window.addEventListener('keydown', (ev) => {
    if (lock.hidden) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || (ev.key === ' ' && !lock.contains(ev.target))) ev.stopPropagation();
  }, true);
  document.addEventListener('keydown', (ev) => {
    if (lock.hidden || isText() || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const a = document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName)) return;
    const key = /^[0-9]$/.test(ev.key) ? ev.key : ev.key === 'Backspace' ? 'del' : ev.key === 'Enter' ? 'ok' : null;
    if (!key) return;
    const b = [...lock.querySelectorAll('[data-key]')].find((x) => x.dataset.key === key);
    if (b) { ev.preventDefault(); b.click(); }
  });
  lock.querySelectorAll('[data-lk-kb]').forEach((b) => b.addEventListener('click', () => {
    setKb(b.dataset.lkKb === 'text');
    const f = lock.querySelector('form:not([hidden]) input.' + (isText() ? 'lk-t' : 'lk-n')); if (f) f.focus();
    setTarget(isText() ? null : firstNum());
  }));
  try { if (localStorage.getItem('adh.tangent') === 'text') setKb(true); } catch (e) { /* inget */ }

  async function base() {
    if (!window.claude || !claude.use) return null;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user ? await user.id() : null;
    return id ? { db, root: 'data/users/' + id } : null;
  }
  async function init() {
    try {
      const b = await base();
      if (!b) { body.classList.remove('is-checking'); return; }
      ref = b.db.doc(b.root + '/las');
      const snap = await ref.get();
      rec = snap.exists ? snap.data() : null;
      if (rec && rec.hash && rec.salt && !getFlag()) mode('unlock');
      else { if (rec && !rec.hash) rec = null; mode(null); }
    } catch (e) { body.classList.remove('is-checking'); }
  }

  $('[data-lk="f-unlock"]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (Date.now() < waitUntil) { msg('wait'); return; }
    const pw = v('lk-pw'); if (!pw || !rec) return;
    msg('busy');
    const h = await derive(pw, rec.salt, rec.iter || ITER);
    if (same(h, rec.hash)) { wrong = 0; setFlag(true); mode(null); }
    else { wrong++; clear('lk-pw'); setTarget(firstNum()); if (wrong >= 5) { waitUntil = Date.now() + 30000; wrong = 0; msg('wait'); } else msg('wrong'); }
  });
  $('[data-lk="f-setup"]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const a = v('lk-new1'), b = v('lk-new2');
    if (a.length < 4) { msg('short'); return; }
    if (a !== b) { msg('mismatch'); return; }
    msg('busy');
    try {
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      const next = { salt, hash: await derive(a, salt, ITER), iter: ITER, skapad: new Date().toISOString() };
      await ref.set(next); rec = next; setFlag(true); mode(null); flash('saved');
    } catch (e) { msg('error'); }
  });
  async function checkCurrent() {
    const pw = v('lk-cur');
    if (!pw || !rec) { msg('wrong'); return false; }
    if (Date.now() < waitUntil) { msg('wait'); return false; }
    msg('busy');
    const ok = same(await derive(pw, rec.salt, rec.iter || ITER), rec.hash);
    if (!ok) { wrong++; if (wrong >= 5) { waitUntil = Date.now() + 30000; wrong = 0; msg('wait'); } else msg('wrong'); }
    return ok;
  }
  $('[data-lk="f-change"]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const a = v('lk-chg1'), b = v('lk-chg2');
    if (a.length < 4) { msg('short'); return; }
    if (a !== b) { msg('mismatch'); return; }
    if (!(await checkCurrent())) return;
    try {
      setFlag(false);
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      const next = { salt, hash: await derive(a, salt, ITER), iter: ITER, skapad: new Date().toISOString() };
      await ref.set(next); rec = next; setFlag(true); mode(null); flash('saved');
    } catch (e) { msg('error'); }
  });
  $('[data-lk-remove]').addEventListener('click', async () => {
    if (!(await checkCurrent())) return;
    try { setFlag(false); await ref.delete(); rec = null; mode(null); flash('removed'); } catch (e) { msg('error'); }
  });
  lock.querySelectorAll('[data-lk-cancel]').forEach((b) => b.addEventListener('click', () => mode(rec && !getFlag() ? 'unlock' : null)));
  function flash(name) {
    document.querySelectorAll('[data-lk-flash]').forEach((p) => { p.hidden = p.dataset.lkFlash !== name; });
    setTimeout(() => document.querySelectorAll('[data-lk-flash]').forEach((p) => { p.hidden = true; }), 4000);
  }
  document.querySelectorAll('[data-lk-action]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.lkAction;
    if (a === 'lock') { setFlag(false); mode('unlock'); } else mode(a);
  }));
  init();
})();
