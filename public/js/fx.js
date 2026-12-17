/* Quizmas – Winterkulisse: Nachthimmel, Schnee, Hügel, Lichterkette, Konfetti */
(function () {
  'use strict';

  const QM = window.QM;
  const h = QM.h;

  const debounce = (fn, ms) => {
    let t = null;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  };

  QM.scene = function scene(opts = {}) {
    const body = document.body;
    const canvas = h('canvas', { class: 'bg-snow', 'aria-hidden': 'true' });
    body.prepend(canvas);
    if (opts.moon) body.prepend(h('div', { class: 'bg-moon', 'aria-hidden': 'true' }));
    body.prepend(h('div', { class: 'bg-aurora', 'aria-hidden': 'true' }));
    body.insertAdjacentHTML('beforeend', hills());
    if (opts.garland) garland();
    snow(canvas, opts.density || 1);
  };

  /* ---------- Schneefall + funkelnde Sterne (Canvas) ---------- */
  function snow(canvas, density) {
    const ctx = canvas.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const sg = sprite.getContext('2d');
    const grad = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,.8)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = grad;
    sg.fillRect(0, 0, 32, 32);

    let W = 0;
    let H = 0;
    let flakes = [];
    let stars = [];
    const reduce = QM.reducedMotion();

    const flake = (anywhere) => {
      const z = Math.random();
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -14,
        r: 1.1 + z * z * 4.4,
        vy: 0.35 + z * 1.15,
        vx: (Math.random() - 0.5) * 0.25,
        a: 0.3 + z * 0.65,
        w: Math.random() * 6.28,
        ws: 0.008 + Math.random() * 0.02,
        sway: 0.2 + Math.random() * 0.5,
      };
    };

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(230, (W * H) / 7500) * density * (reduce ? 0.25 : 1));
      flakes = Array.from({ length: count }, () => flake(true));
      stars = Array.from({ length: Math.round((W * H) / 9000) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.62,
        r: 0.4 + Math.random() * 1.2,
        p: Math.random() * 6.28,
        s: 0.01 + Math.random() * 0.03,
      }));
    }

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        s.p += s.s * dt;
        ctx.globalAlpha = 0.2 + (Math.sin(s.p) + 1) * 0.32;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      const speed = reduce ? 0.35 : 1;
      for (const f of flakes) {
        f.w += f.ws * dt;
        f.y += f.vy * dt * speed;
        f.x += (f.vx + Math.sin(f.w) * f.sway) * dt * speed;
        if (f.y > H + 14) Object.assign(f, flake(false));
        if (f.x > W + 14) f.x = -14;
        else if (f.x < -14) f.x = W + 14;
        const d = f.r * 2.4;
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', debounce(resize, 150));
    requestAnimationFrame(frame);
  }

  /* ---------- Verschneite Hügel mit Tannen und einem kleinen Dorf (SVG) ---------- */
  function hills() {
    const W = 1600;
    const H = 300;
    const f1 = (x) => 150 - 22 * Math.sin(x / 260 + 0.6) - 12 * Math.sin(x / 120 + 2);
    const f2 = (x) => 218 - 16 * Math.sin(x / 300 + 2.2) - 8 * Math.sin(x / 140);
    const f3 = (x) => 264 - 8 * Math.sin(x / 380 + 1) - 4 * Math.sin(x / 170 + 3);
    const area = (f) => {
      let d = `M0 ${H}`;
      for (let x = 0; x <= W; x += 16) d += `L${x} ${f(x).toFixed(1)}`;
      return `${d}L${W} ${H}Z`;
    };
    const tree = (x, y, s, fill) => {
      const w = s * 0.62;
      let d = '';
      for (const [a, b, k] of [[0, 0.45, 0.3], [0.24, 0.72, 0.42], [0.48, 1, 0.52]]) {
        d += `M${x} ${(y - s + a * s).toFixed(1)}L${(x + w * k).toFixed(1)} ${(y - s + b * s).toFixed(1)}L${(x - w * k).toFixed(1)} ${(y - s + b * s).toFixed(1)}Z`;
      }
      d += `M${(x - s * 0.05).toFixed(1)} ${y}h${(s * 0.1).toFixed(1)}v${(s * 0.12).toFixed(1)}h${(-s * 0.1).toFixed(1)}Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    };
    const house = (x, w, hh) => {
      const y = f1(x + w / 2) + 4;
      const roof = w * 0.45;
      return `<path d="M${x} ${y}V${y - hh}L${x + w / 2} ${y - hh - roof}L${x + w} ${y - hh}V${y}Z" fill="#0c2147"/>` +
        `<path d="M${x - 3} ${y - hh + 2}L${x + w / 2} ${y - hh - roof - 2}L${x + w + 3} ${y - hh + 2}" fill="none" stroke="#eaf2ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<rect class="win" x="${x + w * 0.2}" y="${y - hh * 0.66}" width="${w * 0.22}" height="${hh * 0.28}" rx="1.5"/>` +
        `<rect class="win" x="${x + w * 0.58}" y="${y - hh * 0.66}" width="${w * 0.22}" height="${hh * 0.28}" rx="1.5"/>`;
    };

    let out = `<svg class="bg-hills" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs>` +
      '<linearGradient id="hg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24468a"/><stop offset="1" stop-color="#132a57"/></linearGradient>' +
      '<linearGradient id="hg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2ebfb"/><stop offset="1" stop-color="#9fb6e2"/></linearGradient>' +
      '<linearGradient id="hg3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d3e1f6"/></linearGradient>' +
      '</defs>';
    out += `<path d="${area(f1)}" fill="url(#hg1)"/>`;
    [40, 92, 140, 300, 352, 470, 520, 600, 640, 930, 975, 1040, 1180, 1230, 1300, 1460, 1510, 1560].forEach((x, i) => {
      out += tree(x, f1(x) + 5, 30 + (i % 3) * 9, '#0d2350');
    });
    out += house(690, 34, 22) + house(735, 42, 28) + house(792, 30, 20) + house(838, 36, 24);
    out += `<path d="${area(f2)}" fill="url(#hg2)"/>`;
    [70, 135, 205, 560, 1010, 1075, 1260, 1330, 1400, 1490].forEach((x, i) => {
      out += tree(x, f2(x) + 7, 54 + (i % 4) * 9, '#0b2a3e');
    });
    out += `<path d="${area(f3)}" fill="url(#hg3)"/>`;
    return out + '</svg>';
  }

  /* ---------- Lichterkette oben am Rand ---------- */
  function garland() {
    const wrap = h('div', { class: 'garland', 'aria-hidden': 'true' });
    document.body.appendChild(wrap);
    const colors = ['#ff4d5e', '#ffd34d', '#3ddc84', '#4db8ff', '#ff9a3d'];
    const build = () => {
      wrap.textContent = '';
      const W = window.innerWidth;
      const n = Math.max(2, Math.round(W / (W < 700 ? 170 : 230)));
      const sw = W / n;
      const sag = W < 700 ? 26 : 36;
      const top = 2;
      let d = '';
      for (let i = 0; i < n; i++) d += `M${i * sw} ${top}Q${i * sw + sw / 2} ${top + sag * 2} ${(i + 1) * sw} ${top}`;
      wrap.insertAdjacentHTML('beforeend', `<svg width="${W}" height="${sag * 2 + 10}"><path d="${d}"/></svg>`);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * sw;
        const x1 = (i + 1) * sw;
        const cx = x0 + sw / 2;
        const cy = top + sag * 2;
        for (let j = 1; j <= 5; j++) {
          const t = j / 6;
          const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
          const y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * cy + t * t * top;
          const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
          const dy = 2 * (1 - t) * (cy - top) + 2 * t * (top - cy);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          wrap.appendChild(h('span', {
            class: 'bulb',
            style: {
              left: `${x.toFixed(1)}px`,
              top: `${y.toFixed(1)}px`,
              '--c': colors[k++ % colors.length],
              '--r': `${(angle * 0.6).toFixed(1)}deg`,
              '--d': `${(Math.random() * 2.4).toFixed(2)}s`,
            },
          }));
        }
      }
    };
    build();
    window.addEventListener('resize', debounce(build, 200));
  }

  /* ---------- Konfetti & Schneeflocken-Regen ---------- */
  QM.confetti = function confetti(opts = {}) {
    if (QM.reducedMotion()) return;
    const { duration = 4500, count = 170, origin = null } = opts;
    const colors = opts.colors || ['#ff4d5e', '#ffd34d', '#3ddc84', '#4db8ff', '#ffffff', '#ffb3c1'];
    const c = h('canvas', { class: 'fx-confetti', 'aria-hidden': 'true' });
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    ctx.scale(dpr, dpr);
    const parts = Array.from({ length: count }, () => {
      const burst = !!origin;
      const ang = burst ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95 : Math.PI / 2;
      const sp = burst ? 7 + Math.random() * 10 : 1.5 + Math.random() * 2.5;
      return {
        x: burst ? origin.x : Math.random() * W,
        y: burst ? origin.y : -20 - Math.random() * H * 0.6,
        vx: Math.cos(ang) * sp + (burst ? 0 : (Math.random() - 0.5) * 1.5),
        vy: Math.sin(ang) * sp,
        w: 7 + Math.random() * 6,
        hgt: 9 + Math.random() * 9,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.3,
        tilt: Math.random() * 6.28,
        color: colors[Math.floor(Math.random() * colors.length)],
        flake: Math.random() < 0.22,
      };
    });
    const start = performance.now();
    const drawFlake = (r) => {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r);
      }
      ctx.stroke();
    };
    function frame(now) {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = t > duration - 900 ? Math.max(0, (duration - t) / 900) : 1;
      for (const p of parts) {
        p.vy = Math.min(p.vy + 0.16, 5.5);
        p.vx *= 0.985;
        p.x += p.vx + Math.sin(p.tilt) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        p.tilt += 0.07;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = fade;
        if (p.flake) drawFlake(p.w * 0.7);
        else {
          ctx.fillStyle = p.color;
          const sh = p.hgt * Math.abs(Math.cos(p.tilt));
          ctx.fillRect(-p.w / 2, -sh / 2, p.w, sh);
        }
        ctx.restore();
      }
      if (t < duration) requestAnimationFrame(frame);
      else c.remove();
    }
    requestAnimationFrame(frame);
  };
})();
