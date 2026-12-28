(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 809.98px)');

  /* Phone menu */
  const nav = $('.nav'), burger = $('.burger');
  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('keydown', e => e.key === 'Escape' && menu(false));
  document.addEventListener('click', e => !nav.contains(e.target) && menu(false));
  addEventListener('pageshow', e => e.persisted && menu(false));

  /* Counts clicks on links with a data-track name in Google Analytics (resume_view, resume_download) */
  document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a && window.gtag) gtag('event', a.dataset.track); });

  /* Fetches a page as soon as someone points at its link, so it opens at once */
  const ready = new Set([location.pathname]);
  const warm = e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.origin !== location.origin || /\.pdf$/.test(a.pathname) || ready.has(a.pathname) || navigator.connection?.saveData) return;
    ready.add(a.pathname); fetch(a.href).then(r => r.text()).catch(() => {});
  };
  addEventListener('pointerover', warm, {passive: true}); addEventListener('touchstart', warm, {passive: true});

  /* Runs a drawing loop only while the element is on screen */
  const whileSeen = (el, draw) => {
    let on = false, id = 0; const loop = t => { draw(t); id = requestAnimationFrame(loop); };
    new IntersectionObserver(l => { const now = l[l.length - 1].isIntersecting; if (now === on) return; on = now; if (on) id = requestAnimationFrame(loop); else cancelAnimationFrame(id); }).observe(el);
  };

  /* Testimonial grows in once, when half of it is on screen */
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), {threshold: .5});
  $$('[data-reveal]').forEach(e => seen.observe(e));

  /* Home gallery: drifts by itself, can be dragged and thrown, with a Drag cursor on computers */
  const gallery = $('.gallery');
  if (gallery) {
    const row = $('.drift', gallery), first = $('ul', row); let x = 0, dir = -1, v = 0, grab = null, then = performance.now(), width = first.offsetWidth;
    const pill = document.createElement('div'); pill.className = 'grab'; pill.setAttribute('aria-hidden', 'true');
    pill.innerHTML = '<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(7.5 3.75)" d="M4.5 6C4.5 7.243 3.493 8.25 2.25 8.25 1.007 8.25 0 7.243 0 6V2.25C0 1.007 1.007 0 2.25 0 3.493 0 4.5 1.007 4.5 2.25Z"/><path transform="translate(12 3.75)" d="M0 2.25C0 1.007 1.007 0 2.25 0 3.493 0 4.5 1.007 4.5 2.25V4.5"/><path transform="translate(3 6)" d="M9 10.5C9 8.429 10.679 6.75 12.75 6.75H11.25C10.007 6.75 9 5.743 9 4.5V3C9 2.586 9.336 2.25 9.75 2.25H15.75C16.993 2.25 18 3.257 18 4.5V6C18 10.971 13.971 15 9 15 4.029 15 0 10.971 0 6V2.25C0 1.007 1.007 0 2.25 0 3.493 0 4.5 1.007 4.5 2.25V3.75C4.5 4.993 3.493 6 2.25 6 1.007 6 0 4.993 0 3.75"/></svg>Drag</span>';
    document.body.append(pill);
    const at = {x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, on: false, mouse: false}, measure = () => width = first.offsetWidth;
    row.classList.add('live'); addEventListener('resize', measure); addEventListener('load', measure);
    const tick = now => {
      const dt = Math.min(.1, Math.max(0, now - then) / 1000), cruise = calm ? 0 : dir * (phone.matches ? 70 : 80); then = now;
      if (!grab) { v = cruise + (v - cruise) * Math.exp(-dt / .26); x += v * dt; }
      if (width) x = ((x % width) - width) % width;
      row.style.transform = `translate3d(${x}px,0,0)`;
      if (at.on) {
        for (let t = dt; t > 0; t -= .004) { const h = Math.min(t, .004); at.vx += (1000 * (at.tx - at.x) - 30 * at.vx) * h; at.vy += (1000 * (at.ty - at.y) - 30 * at.vy) * h; at.x += at.vx * h; at.y += at.vy * h; }
        pill.style.transform = `translate(${at.x}px,${at.y}px)`;
      }
    };
    whileSeen($('.stage'), tick);
    const over = () => {
      const on = at.mouse && !phone.matches && (!!grab || gallery.contains(document.elementFromPoint(at.tx, at.ty)));
      if (on && !at.on) { at.x = at.tx; at.y = at.ty; at.vx = at.vy = 0; }
      at.on = on; pill.classList.toggle('show', on); gallery.classList.toggle('custom', on);
    };
    addEventListener('pointermove', e => {
      at.mouse = e.pointerType === 'mouse'; at.tx = e.clientX; at.ty = e.clientY; over();
      if (!grab) return;
      const dt = Math.max(1, e.timeStamp - grab.t) / 1000, d = e.clientX - grab.x;
      x += d; v = v * .6 + d / dt * .4; if (d) dir = Math.sign(d); grab.x = e.clientX; grab.t = e.timeStamp;
    });
    addEventListener('scroll', () => at.mouse && over(), {passive: true});
    document.documentElement.addEventListener('pointerleave', () => { at.mouse = false; over(); });
    gallery.addEventListener('pointerdown', e => { if (e.button || phone.matches) return; grab = {x: e.clientX, t: e.timeStamp}; v = 0; pill.classList.add('down'); });
    const free = e => { if (!grab) return; if (e.timeStamp - grab.t > 80) v = 0; grab = null; pill.classList.remove('down'); over(); };
    addEventListener('pointerup', free); addEventListener('pointercancel', free);
  }

  /* About: one phrase lights up at a time while scrolling */
  const phrases = $$('.story span');
  if (phrases.length) {
    const at = {wide: [64, 125, 186, 287, 388, 449, 590, 731, 792, 853, 914], phone: [64, 125, 186, 267, 348, 409, 530, 651, 712, 773, 834]};
    const chevron = $('.about .chevron');
    const light = () => {
      const steps = phone.matches ? at.phone : at.wide, now = steps.filter(y => scrollY >= y).length - 1;
      phrases.forEach((p, i) => p.classList.toggle('on', i === now));
      chevron.classList.toggle('off', scrollY >= 125);
    };
    addEventListener('scroll', light, {passive: true}); addEventListener('resize', light); light();
  }

  /* Touching a project lights it up, as hovering does with a mouse. A card stays lit while scrolling,
     until something else is touched. A slide stays lit after a swipe, until it is tapped. */
  const projects = $$('.grid a, .view a');
  if (projects.length) {
    const cards = projects.filter(a => a.closest('.grid'));
    document.addEventListener('pointerdown', e => {
      const a = e.target.closest('.grid a, .view a'), slide = a && a.closest('.view');
      if (e.pointerType !== 'touch' && !(slide && phone.matches)) return;
      cards.forEach(c => c !== a && c.classList.remove('lit'));
      if (a) a.classList.add('lit');
    });
    $$('.view a').forEach(a => a.addEventListener('click', () => a.classList.remove('lit')));
    addEventListener('pageshow', e => e.persisted && projects.forEach(a => a.classList.remove('lit')));
  }

  /* Work carousel: moves up on desktop and tablet, sideways on phone */
  const box = $('.carousel');
  if (box) {
    const view = $('.view', box), track = $('ul', view), slides = $$('li', track), dots = $$('.dots button', box), n = slides.length, gap = 10;
    let pos = 0, speed = 0, goal = 0, last = 0, frame = 0, hover = false, held = null, moved = false, shown = true;
    const step = () => (phone.matches ? view.clientWidth : view.clientHeight) + gap;
    const wrap = x => ((x + n / 2) % n + n) % n - n / 2;
    const draw = () => {
      const size = step(), flat = phone.matches;
      slides.forEach((el, i) => {
        const d = wrap(i - pos), k = Math.max(-1, Math.min(1, d));
        el.style.visibility = Math.abs(d) < (flat ? 1.9 : 1) ? '' : 'hidden';
        el.style.opacity = flat ? 1 : 1 - Math.abs(k) * .5;
        el.style.transformOrigin = flat ? '' : k < 0 ? '50% 100%' : '50% 0';
        el.style.transform = flat ? `translateX(${d * size}px)` : `translateY(${d * size}px) rotateX(${-k * 40}deg)`;
        el.inert = Math.abs(wrap(i - goal)) > .5;
      });
      const on = ((Math.round(goal) % n) + n) % n;
      dots.forEach((b, i) => i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    };
    const run = t => {
      let dt = Math.min(.05, (t - last) / 1000); last = t;
      for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004); speed += (200 * (goal - pos) - 40 * speed) * h; pos += speed * h; }
      if (Math.abs(goal - pos) < .0005 && Math.abs(speed) < .001) { pos = goal; speed = 0; frame = 0; } else frame = requestAnimationFrame(run);
      draw();
    };
    const go = to => { goal = to; if (calm) { pos = goal; draw(); } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(run); } wait(); };
    let timer; const wait = () => { clearTimeout(timer); if (!calm) timer = setTimeout(() => (hover && phone.matches) || held || !shown || document.hidden ? wait() : go(Math.round(goal) + 1), 2000); };
    $('.prev', box).onclick = () => go(Math.round(goal) - 1);
    $('.next', box).onclick = () => go(Math.round(goal) + 1);
    dots.forEach((b, i) => b.onclick = () => go(Math.round(goal) + Math.round(wrap(i - goal))));
    box.addEventListener('pointerenter', e => hover = e.pointerType === 'mouse'); box.addEventListener('pointerleave', () => hover = false);
    new IntersectionObserver(l => shown = l[0].isIntersecting).observe(box);
    const along = e => phone.matches ? e.clientX : e.clientY;
    view.addEventListener('pointerdown', e => { if (e.button) return; held = {from: along(e), pos}; moved = false; });
    addEventListener('pointermove', e => {
      if (!held) return; const d = along(e) - held.from;
      if (!moved && Math.abs(d) < 6) return;
      moved = true; track.classList.add('held'); cancelAnimationFrame(frame); frame = 0; speed = 0; pos = goal = held.pos - d / step(); draw();
    });
    const drop = e => {
      if (!held) return; const h = held, d = along(e) - h.from; held = null; track.classList.remove('held');
      if (moved) { const far = Math.abs(d) / step(); go(far > .12 && far < .5 ? Math.round(h.pos) - Math.sign(d) : Math.round(pos)); }
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    view.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    addEventListener('resize', draw); draw(); wait();
  }

  /* Video: loads YouTube only after the click */
  $$('[data-video]').forEach(b => b.onclick = () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube.com/embed/${b.dataset.video}?rel=0&playsinline=1&autoplay=1`; f.title = 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    const d = document.createElement('div'); d.className = 'frame'; d.append(f); b.replaceWith(d);
  });

  /* Contact form: sends through the form service when one is set, otherwise opens an email */
  const form = $('.contact form');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form), say = t => $('.status', form).textContent = t;
    if (!form.getAttribute('action')) {
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Message from ' + f.get('name'))}&body=${encodeURIComponent(f.get('message') + '\n\n' + f.get('name') + '\n' + f.get('email'))}`;
      return say('Your email app should open with the message ready to send.');
    }
    if (form.dataset.busy) return; // a second press while the first is still going
    form.dataset.busy = '1'; say('Sending…');
    try {
      const r = await fetch(form.action, {method: 'POST', body: f, headers: {Accept: 'application/json'}});
      if (!r.ok) throw 0;
      form.reset(); say('Thank you. Your message has been sent.');
    } catch { say(`That did not send. Please email ${form.dataset.email} instead.`); }
    delete form.dataset.busy;
  });

  /* 404: a turning globe of dots. It stops under the pointer, can be dragged round, and its dots
     move away from the pointer and scatter on a click. */
  const globe = $('#globe');
  if (globe) {
    const c = globe.getContext('2d'), N = 4000, R = 1.25, EYE = 3, REACH = 75, dots = new Float64Array(N * 9); // place, push and speed of each dot
    for (let i = 0; i < N; i++) { const y = 1 - 2 * i / (N - 1), r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); dots[i * 9] = Math.cos(a) * r * R; dots[i * 9 + 1] = y * R; dots[i * 9 + 2] = Math.sin(a) * r * R; }
    let w, h, cx, cy, half, f, wide = matchMedia('(min-width: 1200px)'), then = 0, turn = 0, tilt = 0, toTurn = 0, toTilt = 0, spin = 0, nod = 0, at = null, held = null, burst = null;
    const size = () => {
      const q = Math.min(2, devicePixelRatio), tall = innerHeight - 264 + (wide.matches ? 493 : phone.matches ? 200 : 280);
      w = globe.clientWidth; h = globe.clientHeight; globe.width = w * q; globe.height = h * q; c.setTransform(q, 0, 0, q, 0, 0);
      cx = w * (wide.matches ? .5 : .48); cy = 328 + tall / 2; half = tall / 2; f = half / Math.tan(25 * Math.PI / 180);
    };
    const inside = p => p && Math.abs(p.x - cx) <= half * .93283 && Math.abs(p.y - cy) <= half;
    const paint = now => {
      const k = Math.min(4, Math.max(0, now - then) * .06); then = now; // 1 = one sixtieth of a second
      if (!held && !inside(at) && !calm) toTurn += .0027778 * k;
      if (!held) { toTurn += spin * k; toTilt = Math.max(-1.5708, Math.min(1.5708, toTilt + nod * k)); const slow = .96 ** k; spin = Math.abs(spin) > .0001 ? spin * slow : 0; nod = Math.abs(nod) > .0001 ? nod * slow : 0; }
      const ease = 1 - .97 ** k; turn += (toTurn - turn) * ease; tilt += (toTilt - tilt) * ease;
      const s = Math.sin(turn), o = Math.cos(turn), S = Math.sin(tilt), O = Math.cos(tilt), fade = .94 ** k * (1 - .0075 * k), drag = .95 ** k * (1 - .0075 * k);
      let hit = null; if (burst) { const x = (burst.x - cx) / f, y = (cy - burst.y) / f, l = Math.hypot(x, y, 1); hit = [x / l * EYE, y / l * EYE, EYE - EYE / l]; }
      const near = !held && inside(at) ? at : held && at;
      c.clearRect(0, 0, w, h); c.beginPath();
      for (let i = 0; i < dots.length; i += 9) {
        const x = dots[i] + dots[i + 3], y = dots[i + 1] + dots[i + 4], z = dots[i + 2] + dots[i + 5];
        const X = x * o + z * s, q = z * o - x * s, Y = y * O - q * S, Z = y * S + q * O, d = EYE - Z, px = cx + f * X / d, py = cy - f * Y / d;
        const shove = (a, b, g, n) => { const m = b * O + g * S, t = g * O - b * S; dots[i + n] += a * o - t * s; dots[i + n + 1] += m; dots[i + n + 2] += t * o + a * s; };
        if (near) { const u = near.x - px, v = near.y - py, l = Math.hypot(u, v); if (l < REACH && l > 0) { const m = (REACH - l) / REACH * .075 * k; shove(-u / l * m, v / l * m, 0, 3); } }
        if (hit) { const l = Math.hypot(burst.x - px, burst.y - py); if (l < REACH && l > 0) { const a = X - hit[0], b = Y - hit[1], g = Z - hit[2], t = Math.hypot(a, b, g); if (t > .001) { const m = (REACH - l) / REACH * 2.5 / t; shove(a * m, b * m, g * m, 6); } } }
        for (let j = 3; j < 6; j++) { dots[i + j] = (dots[i + j] + dots[i + j + 3] * .1 * k) * fade; dots[i + j + 3] *= drag; }
        const r = f * .0045 / d; if (d > .1 && py > -4 && py < h + 4 && px > -4 && px < w + 4) { c.moveTo(px + r, py); c.arc(px, py, r, 0, 6.2832); }
      }
      c.fillStyle = '#000'; c.fill(); burst = null;
    };
    const spot = e => { const b = globe.getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top}; };
    globe.addEventListener('pointermove', e => { at = spot(e); });
    globe.addEventListener('pointerleave', () => { if (!held) at = null; });
    globe.addEventListener('pointerdown', e => { if (e.button) return; at = spot(e); if (e.pointerType !== 'mouse') return void (burst = at); held = {x: e.clientX, y: e.clientY, t: e.timeStamp}; spin = nod = 0; globe.style.cursor = 'grabbing'; });
    globe.addEventListener('click', e => { if (e.pointerType !== 'touch') burst = spot(e); });
    addEventListener('pointermove', e => {
      if (!held) return; const n = Math.max(1, e.timeStamp - held.t), a = (e.clientX - held.x) * .0105, b = (e.clientY - held.y) * .0105;
      toTurn += a; toTilt = Math.max(-1.5708, Math.min(1.5708, toTilt + b)); spin = a * .3 * 16.667 / n; nod = b * .3 * 16.667 / n; held = {x: e.clientX, y: e.clientY, t: e.timeStamp}; at = spot(e);
    });
    const free = e => { held = null; globe.style.cursor = ''; if (e.pointerType !== 'mouse') at = null; };
    addEventListener('pointerup', free); addEventListener('pointercancel', free);
    addEventListener('resize', size); size(); whileSeen(globe, paint);
  }

  /* Google Analytics, on the real address only */
  const me = $('script[data-analytics]');
  if (me && me.dataset.analytics && location.hostname.replace(/^www\./, '') === me.dataset.domain.replace(/^www\./, '')) {
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + me.dataset.analytics; document.head.append(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', me.dataset.analytics);
  }
})();
