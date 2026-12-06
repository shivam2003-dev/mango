(() => {
  // Fill these in to switch the enquiry form and contact details on.
  // email: where enquiries go. whatsapp: full number with country code, e.g. "+91 98765 43210".
  const CONTACT = { email: '', whatsapp: '' };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  /* ---------- variety cards lean toward the pointer ---------- */

  if (!reduced && matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (!card.classList.contains('is-in')) return;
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

    paintHeader();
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
      `Destination country: ${data.country}`,
      `Variety: ${data.variety}`,
      `Estimated quantity (kg): ${data.quantity || '-'}`,
      '',
      data.message || '',
    ].join('\n');
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Export enquiry: ' + data.variety)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your email app should now open with the enquiry ready to send.';
  });
})();
