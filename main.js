(() => {
  // Fill these in to switch the enquiry form and contact details on.
  // email: where enquiries go. whatsapp: full number with country code, e.g. "+91 98765 43210".
  const CONTACT = { email: '', whatsapp: '' };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  let fx = root.classList.contains('fx'); // extra animation, switched by the toggle
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- headings: split into words that rise one by one ---------- */

  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(' ');
            const outer = document.createElement('span');
            const inner = document.createElement('span');
            outer.className = 'w';
            inner.className = 'wi';
            inner.style.setProperty('--i', i++);
            inner.textContent = part;
            outer.append(inner);
            frag.append(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      }
    };
    walk(el);
  }
  $$('[data-split]').forEach(splitWords);

  /* ---------- reveal on scroll ---------- */

  $$('[data-stagger]').forEach((group) => {
    $$('[data-reveal]', group).forEach((el, i) => el.style.setProperty('--d', i));
  });

  const revealer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      revealer.unobserve(e.target);
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });

  const hero = $('.hero');
  $$('[data-reveal], [data-split]').forEach((el) => {
    if (hero.contains(el)) return; // hero plays on load instead
    revealer.observe(el);
  });

  // hero load sequence
  requestAnimationFrame(() => requestAnimationFrame(() => {
    hero.classList.add('is-loaded');
    $('h1', hero).classList.add('is-in');
  }));

  /* ---------- header: solid after the top, hides on the way down ---------- */

  const header = $('#siteHeader');
  let lastY = scrollY;
  function paintHeader() {
    const y = scrollY;
    header.classList.toggle('is-stuck', y > 24);
    if (Math.abs(y - lastY) > 6) {
      header.classList.toggle('is-hidden', y > lastY && y > 520);
      lastY = y;
    }
  }

  // highlight the nav link for the section in view
  const links = $$('.nav a');
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + e.target.id));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => {
    const target = $(a.getAttribute('href'));
    if (target) spy.observe(target);
  });

  /* ---------- marquee: drifts on its own, speeds up with the scroll ---------- */

  const track = $('.marquee-track');
  const set = $('.marquee-set');
  const clone = set.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.append(clone);
  let marqueeX = 0;

  /* ---------- pointer and scroll parallax ---------- */

  const heroArt = $('#heroArt');
  const depthEls = $$('[data-depth]', heroArt).map((el) => ({ el, depth: Number(el.dataset.depth) }));
  const layers = $$('.layer').map((el) => ({ el, shift: Number(el.dataset.shift) }));
  const orchardArt = $('#orchardArt');
  const steps = $('#steps');
  const stepEls = $$('.step', steps);

  let px = 0, py = 0, tx = 0, ty = 0; // pointer, smoothed and target, -0.5..0.5
  let sy = scrollY;                    // smoothed scroll
  let velocity = 0;
  let prevY = scrollY;

  addEventListener('pointermove', (e) => {
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  function paintHero() {
    const out = clamp(sy / (innerHeight * 0.9)); // 0 at top, 1 once the hero has scrolled away
    for (const { el, depth } of depthEls) {
      const x = -px * 26 * depth;
      const y = -py * 20 * depth + sy * 0.08 * depth;
      const r = depth === 1 ? out * 18 : 0;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg)`;
    }
  }

  function paintOrchard() {
    const r = orchardArt.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const t = clamp((innerHeight - r.top) / (innerHeight + r.height)) - 0.5; // -0.5..0.5 through the viewport
    for (const { el, shift } of layers) {
      el.style.transform = `translate3d(${(px * shift * 0.5).toFixed(1)}px, ${(t * shift * 2).toFixed(1)}px, 0)`;
    }
  }

  // each step's bar fills in turn as the row scrolls through the viewport
  function paintSteps() {
    const r = steps.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const p = clamp((innerHeight * 0.88 - r.top) / (r.height + innerHeight * 0.3));
    stepEls.forEach((el, i) => {
      const fill = clamp(p * stepEls.length - i);
      el.style.setProperty('--fill', fill.toFixed(3));
      el.classList.toggle('is-on', fill > 0.15);
    });
  }

  /* ---------- season journey: colour, ripeness and the cut follow the scroll ---------- */

  const smooth = (t) => t * t * (3 - 2 * t);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };
  // `hold` keeps a value steady near each stage so it changes in the gap between panels
  const colorAt = (frames, s, hold = 0) => {
    const i = Math.min(Math.floor(s), frames.length - 2);
    return mix(frames[i], frames[i + 1], smooth(clamp((s - i - hold) / (1 - 2 * hold))));
  };

  // stages: 0 intro, 1 April, 2 May, 3 late May, 4 June
  const KEY = {
    bg:    ['#0C1D15', '#12301C', '#2A4A1E', '#4F5A1F', '#F4EFE2'],
    ink:   ['#F4EFE2', '#F4EFE2', '#F4EFE2', '#F4EFE2', '#0C1D15'],
    skinA: ['#A9CF45', '#A9CF45', '#CBD65A', '#EEDD70', '#FFE98A'],
    skinB: ['#4E8A1E', '#4E8A1E', '#86AD35', '#D2B23A', '#EE8A1E'],
  };

  const journey = $('#season');
  const panels = $$('.panel', journey);
  const jMango = $('#jMango');
  const ghost = $('#ghost');
  const cutRect = $('#jCutRect');
  const knife = $('#jKnife');
  const stageTarget = () =>
    clamp((scrollY - journey.offsetTop) / (journey.offsetHeight - innerHeight)) * (panels.length - 1);
  let stage = stageTarget();

  function paintJourney() {
    const r = journey.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const s = stage;
    journey.style.setProperty('--j-bg', colorAt(KEY.bg, s, 0.22));
    journey.style.setProperty('--j-ink', colorAt(KEY.ink, s, 0.22));
    journey.style.setProperty('--skin-a', colorAt(KEY.skinA, s));
    journey.style.setProperty('--skin-b', colorAt(KEY.skinB, s));

    const scale = 0.84 + 0.16 * clamp(s / 3);
    jMango.style.transform = `translate3d(${(px * 22).toFixed(1)}px, 0, 0) rotate(${(-6 + s * 2 + px * 6).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    ghost.style.transform = `translate3d(${(-px * 30 - s * 40).toFixed(1)}px, 0, 0)`;

    // the knife passes left to right and leaves the cut face behind it
    const cut = smooth(clamp((s - 3.4) / 0.5));
    const x = (cut * 400).toFixed(1);
    cutRect.setAttribute('width', x);
    knife.setAttribute('x1', x);
    knife.setAttribute('x2', x);
    knife.setAttribute('opacity', cut > 0.01 && cut < 0.99 ? 0.9 : 0);

    // panels fade and drift as they pass the middle of the screen
    const mid = innerHeight / 2;
    for (const p of panels) {
      const b = p.getBoundingClientRect();
      const d = (b.top + b.height / 2 - mid) / innerHeight;
      p.style.opacity = clamp(1.7 - Math.abs(d) * 3).toFixed(3);
      p.style.transform = reduced ? '' : `translate3d(0, ${(d * 44).toFixed(1)}px, 0)`;
    }
  }

  /* ---------- variety cards lean toward the pointer ---------- */

  if (!reduced && matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (!fx || !card.classList.contains('is-in')) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- frame loop ---------- */

  let then = performance.now();
  function frame(now) {
    const dt = Math.min(now - then, 50);
    then = now;
    const k = reduced ? 1 : 1 - Math.pow(0.001, dt / 700);

    sy += (scrollY - sy) * k;
    px += ((reduced ? 0 : tx) - px) * k;
    py += ((reduced ? 0 : ty) - py) * k;
    velocity += (scrollY - prevY - velocity) * 0.2;
    prevY = scrollY;

    if (!fx) return void requestAnimationFrame(frame); // standard mode runs on CSS alone
    stage += (stageTarget() - stage) * k;

    paintHeader();
    paintJourney();
    if (!reduced) {
      paintHero();
      paintOrchard();
      const half = track.scrollWidth / 2;
      if (half) {
        marqueeX = (marqueeX + dt * 0.05 + Math.abs(velocity) * 0.7) % half;
        track.style.transform = `translate3d(${(-marqueeX).toFixed(1)}px, 0, 0)`;
      }
    }
    paintSteps();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- the animation switch ---------- */

  const toggle = $('#fxToggle');
  toggle.setAttribute('aria-checked', String(fx));

  toggle.addEventListener('click', () => {
    // keep the reader on the same section while the season story appears or disappears
    const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    let anchor = at && at.closest('main > section, main > div, footer');
    if (anchor && anchor.id === 'season') anchor = $('#mango');
    const before = anchor ? anchor.getBoundingClientRect().top : 0;

    fx = !fx;
    root.classList.toggle('fx', fx);
    toggle.setAttribute('aria-checked', String(fx));
    try { localStorage.setItem('anga-fx', fx ? '1' : '0'); } catch (e) {}

    if (fx) {
      stage = stageTarget();
    } else {
      header.classList.remove('is-stuck', 'is-hidden');
      track.style.transform = '';
      [...depthEls, ...layers].forEach(({ el }) => { el.style.transform = ''; });
      $$('.tilt').forEach((card) => { card.style.transform = ''; });
    }

    if (anchor) {
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      scrollBy(0, anchor.getBoundingClientRect().top - before);
      root.style.scrollBehavior = prev;
      sy = prevY = lastY = scrollY;
    }
  });

  /* ---------- contact details and enquiry form ---------- */

  if (CONTACT.email) {
    const dd = $('#contactEmail');
    dd.classList.remove('todo');
    dd.innerHTML = `<a href="mailto:${CONTACT.email}">${CONTACT.email}</a>`;
  }
  if (CONTACT.whatsapp) {
    const dd = $('#contactWhatsapp');
    dd.classList.remove('todo');
    dd.innerHTML = `<a href="https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}">${CONTACT.whatsapp}</a>`;
  }

  const form = $('#enquiryForm');
  const status = $('#formStatus');

  function setError(input, message) {
    const field = input.closest('.field');
    let note = $('.error', field);
    if (!message) {
      field.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      if (note) note.remove();
      return;
    }
    field.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    if (!note) {
      note = document.createElement('span');
      note.className = 'error';
      note.id = input.id + '-error';
      input.setAttribute('aria-describedby', note.id);
      field.append(note);
    }
    note.textContent = message;
  }

  const check = (input) => {
    const label = $('label', input.closest('.field')).textContent.toLowerCase();
    if (input.validity.valueMissing) return setError(input, `Enter ${label}.`), false;
    if (input.validity.typeMismatch) return setError(input, 'Enter an email address like name@company.com.'), false;
    return setError(input, ''), true;
  };

  $$('input[required]', form).forEach((input) => {
    input.addEventListener('input', () => { if (input.closest('.has-error')) check(input); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const required = $$('input[required]', form);
    const bad = required.filter((input) => !check(input));
    if (bad.length) {
      status.textContent = '';
      return bad[0].focus();
    }

    const data = Object.fromEntries(new FormData(form));
    if (!CONTACT.email) {
      status.textContent = 'This form is not connected to an inbox yet, so nothing was sent.';
      return;
    }
    const body = [
      `Name: ${data.name}`,
      `Company: ${data.company || '-'}`,
      `Email: ${data.email}`,
      `Destination: ${data.country}`,
      `Variety: ${data.variety}`,
      `Estimated quantity (kg): ${data.quantity || '-'}`,
      '',
      data.message || '',
    ].join('\n');
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Mango enquiry: ' + data.variety)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your email app should now open with the enquiry ready to send.';
  });
})();
