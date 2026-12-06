(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };
  // Sample a list of keyframes at a fractional stage; `hold` keeps each value
  // steady near its stage so changes happen in the gap between two panels.
  const sample = (frames, s, hold = 0) => {
    const i = Math.min(Math.floor(s), frames.length - 2);
    const t = smooth(clamp((s - i - hold) / (1 - 2 * hold)));
    return [frames[i], frames[i + 1], t];
  };
  const colorAt = (frames, s, hold) => mix(...sample(frames, s, hold));
  const numAt = (frames, s, hold) => {
    const [a, b, t] = sample(frames, s, hold);
    return a + (b - a) * t;
  };

  /* ---------- the ripening journey ---------- */

  // stages: 0 hero, 1 raw, 2 turning, 3 ripe, 4 cut
  const KEY = {
    bg:    ['#0C3327', '#0C3327', '#3A4410', '#7A2A0C', '#FFC940'],
    ink:   ['#FFF1C2', '#FFF1C2', '#FFF1C2', '#FFF1C2', '#2B1206'],
    skinA: ['#A4CC3A', '#A4CC3A', '#DCC72F', '#FFB81C', '#FFB81C'],
    skinB: ['#5C8F1A', '#5C8F1A', '#97A81F', '#F0700A', '#F0700A'],
    blush: [0, 0, 0.15, 0.8, 0.8],
    scale: [0.9, 0.9, 0.95, 1, 1],
    turn:  [-5, -5, -1, 3, 0],
  };

  const journey = $('journey');
  const panels = [...journey.querySelectorAll('.panel')];
  const aam = $('aam');
  const tilt = $('tilt');
  const cutRect = $('cutRect');
  const knife = $('knife');
  const drip = $('drip');

  let stage = 0;        // smoothed stage value
  let pointer = 0;      // smoothed horizontal pointer position, -0.5..0.5
  let pointerTarget = 0;
  let lastY = scrollY;
  let velocity = 0;

  addEventListener('pointermove', (e) => {
    pointerTarget = e.clientX / innerWidth - 0.5;
  }, { passive: true });

  const stageTarget = () => {
    const span = journey.offsetHeight - innerHeight;
    return clamp((scrollY - journey.offsetTop) / span) * (panels.length - 1);
  };

  function paintJourney() {
    const s = stage;
    root.style.setProperty('--bg', colorAt(KEY.bg, s, 0.25));
    root.style.setProperty('--ink', colorAt(KEY.ink, s, 0.25));
    root.style.setProperty('--skin-a', colorAt(KEY.skinA, s));
    root.style.setProperty('--skin-b', colorAt(KEY.skinB, s));
    root.style.setProperty('--blush', numAt(KEY.blush, s).toFixed(3));

    const scale = numAt(KEY.scale, s);
    const turn = numAt(KEY.turn, s) + pointer * 7;
    tilt.style.transform = `translateX(${pointer * 18}px) rotate(${turn}deg) scale(${scale})`;

    aam.style.opacity = clamp(1 - s * 0.9);
    aam.style.transform = `translateY(${-s * 60}px) translateX(${-pointer * 24}px)`;

    // the knife passes left to right and leaves the cut face behind it
    const cut = smooth(clamp((s - 3.3) / 0.55));
    const x = cut * 400;
    cutRect.setAttribute('width', x.toFixed(1));
    knife.setAttribute('x1', x.toFixed(1));
    knife.setAttribute('x2', x.toFixed(1));
    knife.setAttribute('opacity', cut > 0.01 && cut < 0.99 ? 0.9 : 0);
    drip.classList.toggle('on', cut > 0.99);

    // panels fade and drift as they pass the middle of the screen
    const mid = innerHeight / 2;
    for (const p of panels) {
      const r = p.getBoundingClientRect();
      const d = (r.top + r.height / 2 - mid) / innerHeight;
      p.style.opacity = clamp(1.7 - Math.abs(d) * 3).toFixed(3);
      p.style.transform = reduced ? '' : `translateY(${(d * 40).toFixed(1)}px)`;
    }
  }

  /* ---------- varieties ---------- */

  // start and end are months counted from the first of April
  const VARIETIES = [
    { name: 'Banganapalli', region: 'Kurnool, Andhra Pradesh', season: 'April to mid June', start: 0, end: 2.5,
      taste: 'Big, thin-skinned and firm, with no fibre and a mild, clean sweetness.', skin: '#F6D23A', shape: [1.04, 1.02, 0] },
    { name: 'Alphonso', region: 'Ratnagiri and Devgad, Maharashtra', season: 'Mid April to mid June', start: 0.5, end: 2.5,
      taste: 'Dense saffron flesh, rich and almost buttery. Also called Hapus.', skin: '#FFB01F', shape: [1, 0.88, 0] },
    { name: 'Himsagar', region: 'Murshidabad and Nadia, West Bengal', season: 'May to mid June', start: 1.25, end: 2.4,
      taste: 'Stays greenish outside, deep orange inside. Very sweet and gone in weeks.', skin: '#B4C64C', shape: [0.96, 0.92, 0] },
    { name: 'Kesar', region: 'Gir, Gujarat', season: 'May to early July', start: 1, end: 3.1,
      taste: 'Saffron-coloured pulp with a strong perfume. The one for aamras.', skin: '#F2A81D', shape: [0.9, 0.98, 4] },
    { name: 'Totapuri', region: 'Karnataka, Andhra Pradesh and Tamil Nadu', season: 'May to mid July', start: 1, end: 3.5,
      taste: 'Long with a parrot-beak tip. Tangy and firm, best with salt and chilli.', skin: '#E3CB3C', shape: [0.76, 1.16, -12] },
    { name: 'Dasheri', region: 'Malihabad, Uttar Pradesh', season: 'June to mid July', start: 2, end: 3.5,
      taste: 'Slim and very juicy. Roll it soft and drink it through the skin.', skin: '#E9CC42', shape: [0.7, 1.12, 3] },
    { name: 'Langra', region: 'Varanasi, Uttar Pradesh', season: 'Mid June to July', start: 2.5, end: 4,
      taste: 'Green even when ripe. Sweet with a sharp, citrus edge.', skin: '#86B43E', shape: [0.98, 0.96, 0] },
    { name: 'Chausa', region: 'Uttar Pradesh and Bihar', season: 'July to late August', start: 3, end: 4.75,
      taste: 'Golden, soft and the sweetest of the lot. It closes the season.', skin: '#FFD23F', shape: [0.86, 1.04, 2] },
  ];

  const rows = $('rows');
  const detailText = $('detailText');
  const miniShape = $('miniShape');
  const miniSkin = $('miniSkin');
  let selected = -1;

  function select(i, animate = true) {
    if (i === selected) return;
    selected = i;
    const v = VARIETIES[i];
    [...rows.children].forEach((r, n) => r.setAttribute('aria-selected', n === i));

    const [sx, sy, rot] = v.shape;
    miniShape.style.transform = `rotate(${rot}deg) scale(${sx}, ${sy})`;
    miniSkin.style.fill = v.skin;

    const fill = () => {
      $('dName').textContent = v.name;
      $('dRegion').textContent = v.region;
      $('dSeason').textContent = v.season;
      $('dTaste').textContent = v.taste;
    };

    if (!animate || reduced || !detailText.animate) return fill();
    detailText.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }],
      { duration: 140, easing: 'ease-in', fill: 'forwards' }
    ).finished.then(() => {
      fill();
      detailText.animate(
        [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }
      );
    });
  }

  VARIETIES.forEach((v, i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    row.setAttribute('role', 'option');
    row.setAttribute('aria-label', `${v.name}, ${v.season}`);
    row.innerHTML =
      `<span class="name">${v.name}</span>` +
      `<span class="track-line"><span class="bar" style="--i:${i};left:${v.start * 20}%;width:${(v.end - v.start) * 20}%"></span></span>`;
    row.addEventListener('click', () => select(i));
    row.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = (i + step + VARIETIES.length) % VARIETIES.length;
      rows.children[next].focus();
      select(next);
    });
    rows.appendChild(row);
  });
  select(1, false);

  new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) {
      rows.classList.add('in');
      io.disconnect();
    }
  }, { threshold: 0.25 }).observe(rows);

  /* ---------- marquee ---------- */

  const DISHES = [
    ['Aamras with puri', 'Kairi with salt and chilli', 'Mango lassi', 'Aam panna', 'Amrakhand'],
    ['Aam ka achaar', 'Aam papad', 'Mango kulfi', 'Raw mango dal', 'Straight off the stone'],
  ];

  const marquees = [...document.querySelectorAll('.marquee')].map((el, n) => {
    const track = el.querySelector('.track');
    const html = (hidden) => DISHES[n].map((d) => `<span${hidden ? ' aria-hidden="true"' : ''}>${d}</span>`).join('');
    track.innerHTML = html(false) + html(true);
    return { track, dir: Number(el.dataset.dir), offset: 0 };
  });

  function paintMarquee(dt) {
    for (const m of marquees) {
      const half = m.track.scrollWidth / 2;
      if (!half) continue;
      const speed = reduced ? 0 : 0.045 * dt;
      m.offset = (m.offset + speed + Math.abs(velocity) * 0.6) % half;
      const x = m.dir > 0 ? -m.offset : m.offset - half;
      m.track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    }
  }

  /* ---------- frame loop ---------- */

  let then = performance.now();
  function frame(now) {
    const dt = Math.min(now - then, 50);
    then = now;

    const ease = reduced ? 1 : 1 - Math.pow(0.001, dt / 600);
    stage += (stageTarget() - stage) * ease;
    pointer += ((reduced ? 0 : pointerTarget) - pointer) * ease;

    velocity += (scrollY - lastY - velocity) * 0.2;
    lastY = scrollY;

    paintJourney();
    paintMarquee(dt);
    requestAnimationFrame(frame);
  }

  stage = stageTarget();
  requestAnimationFrame(frame);
})();
