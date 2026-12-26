// The Lake Superior engraving: drifting cloud, wind in the pines, water that answers the canoe.
// World units are 1200 x 470, anchored to the bottom right of the canvas. The hills and trees are in shoreline.js.
{
  const HZ = 300,
    WW = 1200,
    WH = 470,
    TAU = Math.PI * 2;
  const canvas = document.getElementById('lake'),
    ctx = canvas.getContext('2d'),
    host = canvas.parentElement; // canvas holds the water
  const grip = document.getElementById('canoe'),
    cap = document.getElementById('sky');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    mix = (a, b, t) => a + (b - a) * t,
    step = (a, b, v) => {
      v = clamp((v - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    };
  const rand = (i) => {
    const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // colour and size
  let ink, paper, disc, shade, tint; // tint(f): ink let down with paper, for distance
  const colours = () => {
    const s = getComputedStyle(host),
      rgb = (c) =>
        c
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map(Number);
    const a = rgb(s.color),
      b = rgb(s.backgroundColor),
      css = (v) => `rgb(${v.map(Math.round)})`;
    tint = (f) => css(a.map((v, i) => mix(b[i], v, f)));
    ink = css(a);
    paper = css(b);
    const dark = a[0] + a[1] + a[2] > b[0] + b[1] + b[2];
    disc = dark ? ink : paper;
    shade = dark ? paper : ink;
  };
  let S = 1,
    DPR = 1,
    budget = 1.9e6,
    left = 0,
    skyTop = 0; // S: css px per unit; left, skyTop: first visible unit
  // Each thing that moves on its own is its own layer, so the browser only repaints what changed.
  const layer = (before) => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    if (before) host.insertBefore(c, before);
    return { c, g: c.getContext('2d') };
  };
  const sky = layer(canvas);

  const pine = (seed) => {
    // three pine shapes, ten units tall
    const L = [],
      R = [],
      n = 8;
    for (let k = 0; k < n; k++) {
      const u = k / n,
        w = 2.5 * (1 - u) ** 0.85 * (0.75 + 0.45 * rand(seed * 31 + k)),
        y = -(1 + 8.6 * u);
      L.push([-w, y], [-w * 0.38, y - 0.75]);
      R.push([w, y + 0.15], [w * 0.38, y - 0.7]);
    }
    const path = (p, P) => {
      P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
    };
    const body = new Path2D(),
      cut = new Path2D(),
      right = [...R].reverse();
    path(body, [...L, [0, -10.4], ...right]);
    path(cut, [[-0.5, -1], ...L.map(([x, y], i) => [x * (i % 2 ? 0.25 : -0.05), y]), [0, -10.4], ...right]);
    for (let i = 0; i < L.length; i += 2)
      path(cut, [L[i], [-0.2, L[i][1] - 0.2], [L[i][0] * 0.45, L[i][1] + 0.1]]);
    cut.rect(-0.3, -1, 0.6, 1.2);
    return { body, cut };
  };
  const PINES = [1, 2, 3].map(pine);
  const DEPTH = [
    { ink: 0.62, move: 2.5, wind: 0.022 },
    { ink: 0.84, move: 6, wind: 0.034 },
    { ink: 1, move: 13, wind: 0.045 },
  ];
  const bands = LAND.bands.map((b, i) => {
    const trees = [];
    for (let k = 0; k < b.trees.length; k += 4)
      trees.push({
        x: b.trees[k],
        y: b.trees[k + 1],
        h: b.trees[k + 2],
        lit: b.trees[k + 3],
        kind: (k / 4) % 3,
        ph: rand(k) * TAU,
      });
    const live = [99, 11, 0][i]; // smaller trees than this stand still
    return {
      ...b,
      ...DEPTH[i],
      outline: new Path2D(b.fill),
      edge: new Path2D(i < 2 ? b.fill : b.beach),
      cut: new Path2D(b.hatch),
      still: trees.filter((t) => t.h < live),
      sway: trees.filter((t) => t.h >= live),
      base0: layer(),
      out: layer(grip),
    };
  });
  const boat = layer(grip),
    BOX = { w: 170, h: 122, x: 85, y: 80 }; // the canoe's own small canvas, in world units
  // far shore: a low ridge on the horizon
  const ridge = (x) =>
    38 *
    step(60, 520, x) *
    (0.62 +
      0.25 * Math.sin(x * 0.008 + 5.1) +
      0.16 * Math.sin(x * 0.019 + 5.0) +
      0.05 * Math.sin(x * 0.05 + 3.2));
  const shoreAt = (a, x) => {
    const i = clamp((x + 40) / 20, 0, a.length - 1.001),
      k = i | 0;
    return mix(a[k], a[k + 1], i - k);
  };

  const drawTree = (g, b, t, sway, k) => {
    const s = (t.h / 10) * k,
      p = PINES[t.kind];
    g.setTransform(s, 0, -sway * s, s, (t.x + 45) * k, (t.y - b.top) * k); // shear about the foot, so only the crown moves
    g.fillStyle = paper;
    g.fill(p.body);
    g.fillStyle = tint(b.ink * (t.lit ? 0.66 : 1));
    g.fill(p.cut);
  };
  const wind = (t, x) => {
    // gusts travelling along the shore from the west
    const gust =
      0.35 + 0.65 * step(-0.3, 1, Math.sin(x * 0.006 - t * 0.42) + 0.5 * Math.sin(x * 0.0023 - t * 0.17 + 1));
    return gust;
  };
  const paintBand = (b, t) => {
    const k = S * DPR,
      g = b.out.g,
      c = b.out.c;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(b.base0.c, 0, 0);
    for (const r of b.sway) {
      const w = wind(t, r.x),
        s = calm.matches
          ? 0
          : b.wind *
            w *
            (1.1 + Math.sin(t * 1.7 + r.ph * 0.5 + r.x * 0.02) + 0.35 * Math.sin(t * 3.1 + r.ph));
      drawTree(g, b, r, s, k);
    }
  };
  const build = () => {
    colours();
    const r = host.getBoundingClientRect();
    if (!r.width) return false;
    S = Math.max(r.width / WW, r.height / WH);
    DPR = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (r.width * r.height)));
    left = WW - r.width / S;
    skyTop = WH - r.height / S;
    const k = S * DPR,
      size = (c, x, y, w, h) => {
        // place a layer by its world rectangle
        c.width = Math.ceil(w * k);
        c.height = Math.ceil(h * k);
        c.style.cssText = `position:absolute;left:0;top:${(y - skyTop) * S}px;width:${c.width / DPR}px;height:${c.height / DPR}px;transform:translateX(${(x - left) * S}px)`;
      };
    size(sky.c, left, skyTop, WW - left, HZ - skyTop + 2);
    size(canvas, left, HZ - 2, WW - left, WH - HZ + 2);
    size(boat.c, 0, skyTop, BOX.w, BOX.h);
    for (const b of bands) {
      b.at = NaN;
      for (const l of [b.base0, b.out]) size(l.c, -45, b.top, 1290, b.base - b.top);
      const g = b.base0.g;
      g.setTransform(k, 0, 0, k, 45 * k, -b.top * k);
      g.fillStyle = paper;
      g.fill(b.outline);
      g.fillStyle = tint(b.ink * 0.9);
      g.fill(b.cut);
      g.strokeStyle = tint(b.ink);
      g.lineWidth = 0.9;
      g.stroke(b.edge);
      for (const t of b.still) drawTree(g, b, t, 0, k);
    }
    for (const b of bands) paintBand(b, 0);
    return true;
  };

  // sun, moon and caption
  let orb = { x: 300, y: 120, moon: null };
  {
    const LAT = 48.4,
      LON = -89.2,
      RAD = Math.PI / 180,
      DAY = 864e5,
      J = Date.UTC(2000, 0, 1, 12);
    const clock = (t) =>
      new Date(t).toLocaleTimeString('en-CA', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'America/Toronto',
      });
    const sun = (k) => {
      // sunrise and sunset for solar day k
      const n = k - LON / 360,
        M = (357.529 + 0.98560028 * n) * RAD;
      const l = (280.459 + 0.98564736 * n + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * RAD,
        dec = Math.asin(Math.sin(23.44 * RAD) * Math.sin(l));
      const noon = n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * l);
      const h =
        Math.acos(
          (Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) /
            (Math.cos(LAT * RAD) * Math.cos(dec)),
        ) / TAU;
      return {
        rise: J + (noon - h) * DAY,
        set: J + (noon + h) * DAY,
        high: Math.sin((90 - LAT) * RAD + dec),
      };
    };
    var placeOrb = () => {
      const now = Date.now(),
        k = Math.floor((now - J) / DAY),
        days = [k - 1, k, k + 1, k + 2].map(sun);
      const day = days.find((d) => now >= d.rise && now <= d.set),
        next = days.find((d) => d.rise > now),
        prev = days.filter((d) => d.set < now).pop();
      const f = day ? (now - day.rise) / (day.set - day.rise) : (now - prev.set) / (next.rise - prev.set);
      orb = {
        x: left + 50 + f * (740 - left - 50),
        y: Math.max(skyTop + 30, 236 - Math.sin(Math.PI * f) * (day ? 180 * day.high : 150)),
        moon: day ? null : ((((now - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588) % 1) + 1) % 1,
      };
      let s = day
        ? `Lake Superior at ${clock(now)}, with the sun where it should be. It sets at ${clock(day.set)}`
        : `Lake Superior at ${clock(now)}, under tonight’s moon. The sun is up at ${clock(next.rise)}`;
      cap.textContent = s + (s.endsWith('.') ? '' : '.') + ' You can take the canoe out.';
    };
  }
  const drawOrb = (g) => {
    const r = 21,
      line = new Path2D();
    line.arc(orb.x, orb.y, r, 0, TAU);
    g.fillStyle = disc;
    g.fill(line);
    g.strokeStyle = ink;
    g.lineWidth = 1.1;
    g.stroke(line);
    if (orb.moon !== null) {
      // 0 is new, .5 is full
      const c = Math.cos(TAU * orb.moon),
        wax = orb.moon < 0.5,
        q = Math.PI / 2;
      g.beginPath();
      g.arc(orb.x, orb.y, r, -q, q, wax);
      g.ellipse(orb.x, orb.y, Math.abs(c) * r, r, 0, q, -q, c > 0 === wax);
      g.fillStyle = shade;
      g.fill();
    }
  };

  // ruled lines that swell and taper
  const ruled = (g, n, X, Y, W) => {
    // one engraved line: centre Y[i], width W[i]
    let i = 0;
    while (i < n) {
      while (i < n && W[i] <= 0) i++;
      if (i >= n) break;
      const a = i;
      while (i < n && W[i] > 0) i++;
      if (i - a < 2) continue;
      g.moveTo(X[a], Y[a] - W[a] / 2);
      for (let j = a + 1; j < i; j++) g.lineTo(X[j], Y[j] - W[j] / 2);
      for (let j = i - 1; j >= a; j--) g.lineTo(X[j], Y[j] + W[j] / 2);
      g.closePath();
    }
  };
  const X = new Float32Array(260),
    Y = new Float32Array(260),
    W = new Float32Array(260);
  const paintSky = (t, cam) => {
    const g = sky.g,
      k = S * DPR;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, sky.c.width, sky.c.height);
    g.setTransform(k, 0, 0, k, -left * k, -skyTop * k);
    g.fillStyle = ink;
    g.beginPath();
    // two decks of cloud: the higher one passes a little faster than the one behind it
    const a = t * 3.2 + cam * 3,
      b = t * 1.7 + cam * 1.5;
    for (let y = 5, r = 0; y < HZ - 40; y += 5.2, r++) {
      if (y < skyTop - 3) continue;
      const u = y / (HZ - 40);
      let n = 0;
      for (let x = left - 6; x <= WW + 12; x += 10, n++) {
        const xa = x - a,
          xb = x - b;
        const c =
          Math.sin(xa * 0.006 + y * 0.05) +
          0.6 * Math.sin(xb * 0.013 - y * 0.09 + 2) +
          0.3 * Math.sin(xa * 0.03 + rand(r) * 9);
        const d = (0.2 * (1 - u) + 0.07) * clamp((0.75 - c) / 1.1, 0, 1);
        X[n] = x;
        Y[n] = y;
        W[n] = d < 0.03 ? 0 : Math.max(0.2, 5.2 * d * 0.95) * clamp((d - 0.03) / 0.015, 0, 1);
      }
      ruled(g, n, X, Y, W);
    }
    g.fill();
    drawOrb(g);
    g.beginPath();
    g.moveTo(left - 9, HZ);
    const m = cam * 1;
    for (let x = left - 9; x <= 820; x += 6) g.lineTo(x, HZ - ridge(x + m));
    g.lineTo(820, HZ);
    g.fillStyle = paper;
    g.fill();
    g.beginPath();
    for (let x = Math.ceil((left - 9) / 3.6) * 3.6; x < 820; x += 3.6) {
      const q = ridge(x);
      if (q > 1.5) {
        g.moveTo(x - m, HZ - q);
        g.lineTo(x - m + 1 - (ridge(x + 8) - ridge(x - 8)) * 0.5, HZ - q * 0.04);
      }
    }
    g.strokeStyle = tint(0.55);
    g.lineWidth = 0.9;
    g.stroke();
  };

  // water
  // A coarse ripple tank under the ruled lines.
  const CX = 8,
    GX = 164,
    GY = 36,
    GX0 = -56,
    GY0 = HZ - 4,
    CY = 5;
  let now0 = new Float32Array(GX * GY),
    old = new Float32Array(GX * GY),
    nxt = new Float32Array(GX * GY);
  const far = (y) => Math.min(1.1, Math.pow(clamp((y - HZ) / 98, 0, 2), 1.4)); // disturbances shrink toward the horizon
  const push = (x, y, rx, ry, v) => {
    v *= far(y);
    const gx = (x - GX0) / CX,
      gy = (y - GY0) / CY,
      a = rx / CX,
      b = ry / CY;
    for (let j = Math.max(1, Math.ceil(gy - 2 * b)); j <= Math.min(GY - 2, gy + 2 * b); j++)
      for (let i = Math.max(1, Math.ceil(gx - 2 * a)); i <= Math.min(GX - 2, gx + 2 * a); i++)
        now0[j * GX + i] += v * Math.exp(-(((i - gx) / a) ** 2) - ((j - gy) / b) ** 2);
  };
  let energy = 0;
  const ripple = () => {
    // one step of 1/60 s; waves cross the picture faster than they come toward you
    let e = 0;
    const kx = 0.045,
      ky = 0.03;
    for (let j = 1; j < GY - 1; j++)
      for (let i = 1; i < GX - 1; i++) {
        const q = j * GX + i,
          u = now0[q];
        let v =
          u +
          (u - old[q]) * 0.982 +
          kx * (now0[q - 1] + now0[q + 1] - 2 * u) +
          ky * (now0[q - GX] + now0[q + GX] - 2 * u);
        v *= 0.994;
        nxt[q] = v;
        e += Math.abs(v);
      }
    [old, now0, nxt] = [now0, nxt, old];
    energy = e;
  };
  const surf = (x, y) => {
    const u = clamp((x - GX0) / CX, 0, GX - 1.001),
      v = clamp((y - GY0) / CY, 0, GY - 1.001),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      q = j * GX + i;
    return (
      (now0[q] * (1 - a) + now0[q + 1] * a) * (1 - b) + (now0[q + GX] * (1 - a) + now0[q + GX + 1] * a) * b
    );
  };
  const ROWS = [];
  for (let y = HZ + 1.5, i = 0; y < WH + 6; i++) {
    const t = (y - HZ) / (WH - HZ);
    ROWS.push({
      y,
      t,
      sp: 2.6 + 4.6 * t,
      a: rand(i * 3) * 9,
      b: rand(i * 3 + 1) * 9,
      c: rand(i * 3 + 2) * 9,
    });
    y += 2.6 + 4.6 * t;
  }
  const swell = (x, r, t) =>
    (0.3 + 1.5 * r.t) *
    (Math.sin(x * 0.03 + r.c + t * 0.55) * 0.7 + Math.sin(x * 0.013 - t * 0.32 + r.y * 0.05) * 0.6);
  const paintWater = (g, t, cam) => {
    g.fillStyle = ink;
    g.beginPath();
    for (const r of ROWS) {
      const m = cam * (2 + 14 * r.t),
        depth = Math.min(1.1, 0.02 + 1.7 * Math.pow(r.t, 1.5));
      let n = 0;
      for (let x = left - 8; x <= WW + 14; x += 7, n++) {
        const h = surf(x, r.y),
          dist = Math.min(1, Math.abs(h) / 2.2),
          wx = x + m;
        const top = shoreAt(LAND.shore.top, wx),
          base = shoreAt(LAND.shore.base, wx);
        // hills reflected in the water, broken up by the ripples
        const mirror = 2 * base - r.y - (r.y - HZ) * 0.5,
          refl = base > HZ + 1 ? step(top - 12, top + 16, mirror) * 0.3 : 0;
        const rip =
          0.5 +
          0.5 *
            Math.sin(
              wx * (0.035 - 0.02 * r.t) +
                r.a +
                t * 0.16 +
                1.7 * Math.sin(wx * 0.011 + r.b - t * 0.07) +
                h * 0.22,
            );
        const d =
          0.05 +
          0.24 * rip * (0.5 + r.t * 0.5) +
          0.55 * refl * (0.55 + 0.45 * rip) +
          0.045 * clamp(h, -1.5, 2.5) * depth;
        X[n] = x;
        Y[n] = r.y + swell(wx, r, t) * (1 - 0.75 * dist) - 7 * Math.tanh(h / 7) * depth;
        W[n] =
          d < 0.09
            ? 0
            : Math.max(0.22, Math.min(r.sp * 0.8, r.sp * d * 0.95)) * clamp((d - 0.09) / 0.025, 0, 1);
      }
      ruled(g, n, X, Y, W);
    }
    g.fill();
  };

  // the canoeist
  const C = {
    x: 560,
    y: 398,
    vx: 0,
    vy: 0,
    ax: 0,
    face: 1,
    turn: 1,
    lean: 0,
    vl: 0,
    hat: 0,
    vh: 0,
    tip: 0,
    vt: 0,
    phase: 0,
    row: 0,
    alarm: 0,
    look: 0,
    after: 0,
  };
  let hold = null; // where the hand is pulling, in world units
  const scaleAt = (y) => clamp((y - HZ) / 98, 0.42, 1.55);
  const bounds = () => ({ x0: Math.max(left, 0) + 46, x1: WW - 46, y1: WH - 20 });
  const shoreY = (x) => shoreAt(LAND.shore.base, x) + 14;
  const paddle = (dt, t) => {
    const s = scaleAt(C.y),
      pvx = C.vx,
      B = bounds();
    if (hold) {
      // follow the pointer with some lag
      C.vx += ((hold.x - C.x) * 26 - C.vx * 8.5) * dt;
      C.vy += ((hold.y - C.y) * 26 - C.vy * 8.5) * dt;
      const v = Math.hypot(C.vx, C.vy * 2),
        m = 620;
      if (v > m) {
        C.vx *= m / v;
        C.vy *= m / v;
      }
    } else {
      const f = Math.exp(-dt * 1.15);
      C.vx *= f;
      C.vy *= Math.exp(-dt * 2.2);
    }
    C.x += C.vx * dt;
    C.y += C.vy * dt;
    if (C.x < B.x0) {
      C.x = B.x0;
      C.vx = Math.abs(C.vx) * 0.25;
    }
    if (C.x > B.x1) {
      C.x = B.x1;
      C.vx = -Math.abs(C.vx) * 0.25;
    }
    const top = Math.max(HZ + 34, shoreY(C.x));
    if (C.y < top) {
      C.y = mix(C.y, top, 0.35);
      C.vy = Math.max(0, C.vy);
    }
    if (C.y > B.y1) {
      C.y = B.y1;
      C.vy = 0;
    }
    const ax = clamp((C.vx - pvx) / dt, -1600, 1600);
    C.ax = mix(C.ax, ax, 1 - Math.exp(-dt * 10));
    const speed = Math.hypot(C.vx, C.vy * 1.6) / s;
    if (Math.abs(C.vx) > 22) C.face = Math.sign(C.vx);
    C.turn += (C.face - C.turn) * (1 - Math.exp(-dt * 7));
    // springs for the body and hat
    const lean = clamp((-C.ax * C.face) / 1500 - (speed > 240 ? 0.16 : 0), -0.5, 0.42) + C.row * 0.1;
    C.vl += ((lean - C.lean) * 90 - C.vl * 11) * dt;
    C.lean += C.vl * dt;
    const lift = clamp((speed - 190) / 60, 0, 5.5) + clamp(-C.vl * 1.2, 0, 2);
    C.vh += ((lift - C.hat) * 120 - C.vh * 9) * dt;
    C.hat = Math.max(0, C.hat + C.vh * dt);
    if (C.hat === 0 && C.vh < 0) C.vh *= -0.3;
    const slope = (surf(C.x + 22 * s, C.y) - surf(C.x - 22 * s, C.y)) / (44 * s);
    C.vt += ((-slope * 0.9 - clamp(C.ax / 9000, -0.12, 0.12) * 1 - C.tip) * 70 - C.vt * 8) * dt;
    C.tip = clamp(C.tip + C.vt * dt, -0.17, 0.17);
    // slow drag: paddle. Fast drag: hold on.
    const scared = speed > 215 ? 1 : 0;
    C.alarm += (scared - C.alarm) * (1 - Math.exp(-dt * (scared ? 12 : 2.6)));
    if (scared) C.after = 2.6;
    else C.after = Math.max(0, C.after - dt);
    const work = speed > 9 || (C.after > 0 && !hold) ? 1 : 0;
    C.row += (work * (1 - C.alarm) - C.row) * (1 - Math.exp(-dt * 5));
    const was = C.phase;
    C.phase += dt * (2.2 + Math.min(speed, 200) * 0.022) * C.row;
    if (Math.floor(was / TAU) !== Math.floor(C.phase / TAU) && C.row > 0.4)
      push(C.x + C.face * 13 * s, C.y + 4 * s, 9, 5, -1.5);
    // wake: up at the bow, down at the stern
    const w = Math.min(speed, 420) / 420;
    if (w > 0.015) {
      const d = C.face * 26 * s;
      push(C.x + d, C.y + 3 * s, 13 * s, 6 * s, 1.15 * w * dt * 60);
      push(C.x - d * 0.8, C.y + 3 * s, 17 * s, 6 * s, -0.95 * w * dt * 60);
    }
  };
  const limb = (g, x0, y0, x1, y1, bend) => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2 + Math.abs(bend) * 0.8, x1, y1);
    g.stroke();
  };
  const HULL = new Path2D(
    'M-31-8Q-29-3-22-2.2Q0 .2 22-2.2Q29-3 31-8Q28.500 5.500 18 7H-18Q-28.500 5.500-31-8z',
  );
  const lift = (t) => (calm.matches ? 0 : Math.sin(t * 1.25) * 1.1 + Math.sin(t * 0.73 + 1) * 0.6);
  const paintCanoe = (g, t) => {
    const s = scaleAt(C.y),
      h = clamp(surf(C.x, C.y), -6, 6),
      bob = lift(t) - h * 0.55;
    const y = C.y + bob * s,
      f = Math.abs(C.turn) < 0.12 ? 0.12 * (Math.sign(C.turn) || 1) : C.turn;
    g.save();
    g.translate(C.x, y);
    // reflection: a few flat strokes that slide about with the ripples
    g.fillStyle = ink;
    for (let i = 0; i < 4; i++) {
      const w = (25 - i * 5) * s * (1 + 0.1 * Math.sin(t * 1.6 + i * 1.9)),
        o = (Math.sin(t * 1.1 + i * 1.3) * 1.6 - h * 0.8 * i * 0.5) * s;
      g.beginPath();
      g.ellipse(o, (10 + i * 3.1) * s - bob * s * 0.7, w, (0.75 - i * 0.1) * s, 0, 0, TAU);
      g.fill();
    }
    g.scale(s * f, s);
    g.rotate((C.tip + (calm.matches ? 0 : Math.sin(t * 0.9) * 0.018)) * C.face);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = ink;
    g.fillStyle = ink;

    // where the paddle is: at rest, in a stroke, or held overhead
    const p = C.phase,
      a = C.alarm,
      r = C.row * (1 - a),
      q = 1 - r - a;
    const T = [
      -6 * q + (4 + 3.5 * Math.cos(p)) * r + -11 * a,
      -10.5 * q + (-18 - Math.max(0, -Math.sin(p)) * 2) * r + -27.5 * a,
    ];
    const E = [
      19 * q + (8 + 12 * Math.cos(p)) * r + 17 * a,
      -1.5 * q + (4.5 - Math.max(0, -Math.sin(p)) * 10) * r + (-29.5 + Math.sin(t * 17) * a) * a,
    ];
    const sh = [Math.sin(C.lean) * 11, -3 - Math.cos(C.lean) * 9.5]; // shoulder
    const along = (k) => [mix(T[0], E[0], k), mix(T[1], E[1], k)];
    const h1 = along(0.06 + 0.12 * a),
      h2 = along(0.44 + 0.1 * a);

    g.lineWidth = 1.9;
    limb(g, sh[0] - 0.8, sh[1] + 0.8, h1[0], h1[1], a > 0.5 ? -2 : 2); // far arm
    // torso and head
    g.beginPath();
    g.moveTo(-4.6, -1.5);
    g.quadraticCurveTo(-4.4 + sh[0] * 0.35, -8, sh[0] - 3.1, sh[1] + 0.6);
    g.quadraticCurveTo(sh[0], sh[1] - 1.6, sh[0] + 2.8, sh[1] + 0.8);
    g.quadraticCurveTo(4.4 + sh[0] * 0.3, -6, 4.8, -1.5);
    g.closePath();
    g.fill();
    const hx = sh[0] * 1.28 + 0.6,
      hy = sh[1] - 4.3;
    g.beginPath();
    g.arc(hx, hy, 2.7, 0, TAU);
    g.fill();
    g.strokeStyle = paper;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(sh[0] - 2.2, sh[1] - 1);
    g.lineTo(sh[0] + 2.4, sh[1] - 0.9);
    g.stroke();
    g.save();
    g.translate(hx - C.hat * 0.5, hy - 1.5 - C.hat);
    g.rotate(C.lean * 0.6 - C.hat * 0.07);
    g.fillStyle = ink;
    g.beginPath();
    g.ellipse(0, 0, 5.6, 0.95, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-2.9, 0);
    g.quadraticCurveTo(-2.7, -3.7, -0.9, -3.3);
    g.quadraticCurveTo(0, -2.9, 0.9, -3.3);
    g.quadraticCurveTo(2.7, -3.7, 2.9, 0);
    g.fill();
    g.restore();

    // hull, with a cut line below the gunwale
    g.fillStyle = ink;
    g.fill(HULL);
    g.strokeStyle = paper;
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(-26, -0.6);
    g.quadraticCurveTo(0, 2.6, 26, -0.6);
    g.stroke();
    // paddle and near arm, in front of the hull
    const dx = E[0] - T[0],
      dy = E[1] - T[1],
      L = Math.hypot(dx, dy) || 1,
      ux = dx / L,
      uy = dy / L;
    const blade = () => {
      g.beginPath();
      g.moveTo(E[0] - ux * 2, E[1] - uy * 2);
      g.lineTo(E[0] - uy * 1.7, E[1] + ux * 1.7);
      g.lineTo(E[0] + ux * 6 - uy * 1.4, E[1] + uy * 6 + ux * 1.4);
      g.lineTo(E[0] + ux * 6 + uy * 1.4, E[1] + uy * 6 - ux * 1.4);
      g.lineTo(E[0] + uy * 1.7, E[1] - ux * 1.7);
      g.closePath();
    };
    for (const [col, w] of [
      [paper, 2.6],
      [ink, 1.1],
    ]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(T[0], T[1]);
      g.lineTo(E[0], E[1]);
      g.stroke();
      blade();
      g.lineWidth = w - 1;
      g.stroke();
      g.fillStyle = ink;
      g.fill();
    }
    g.strokeStyle = paper;
    g.lineWidth = 3;
    limb(g, sh[0] + 1, sh[1] + 1.4, h2[0], h2[1], a > 0.5 ? 2 : 1.5);
    g.strokeStyle = ink;
    g.lineWidth = 2;
    limb(g, sh[0] + 1, sh[1] + 1.4, h2[0], h2[1], a > 0.5 ? 2 : 1.5);
    g.restore();
  };

  // one frame
  let cam = 0,
    look = 0,
    clockT = 0,
    last = 0,
    lastSlow = -9,
    slow = 0.03,
    lastBob = 0,
    shown = true,
    raf = 0,
    ready = false,
    took = 0,
    due = 0,
    rest = 0.03,
    quiet = false;
  const still = () => calm.matches || quiet; // no idle motion: by the visitor's setting, or because the machine can't keep up
  const frame = () => {
    const k = S * DPR,
      snap = (v) => Math.round(v * DPR) / DPR;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, -left * k, -(HZ - 2) * k);
    paintWater(ctx, clockT, cam);
    for (const b of bands) {
      const x = snap((-45 - left - cam * b.move) * S);
      if (x !== b.at) b.out.c.style.transform = `translateX(${(b.at = x)}px)`;
    }
    const g = boat.g,
      x = C.x - BOX.x,
      y = C.y - BOX.y;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, boat.c.width, boat.c.height);
    g.setTransform(k, 0, 0, k, -x * k, -y * k);
    paintCanoe(g, clockT);
    boat.c.style.transform = `translate(${((x - left) * S).toFixed(2)}px,${((y - skyTop) * S).toFixed(2)}px)`;
    const s = scaleAt(C.y);
    grip.style.transform = `translate(${((C.x - left) * S).toFixed(1)}px,${((C.y - 8 * s - skyTop) * S).toFixed(1)}px) translate(-50%,-50%)`;
  };
  const scenery = () => {
    paintSky(clockT, cam);
    for (const b of bands) if (b.sway.length) paintBand(b, clockT);
  };
  const windy = bands.filter((b) => b.sway.length);
  let turn = 0;
  const refresh = () => {
    const i = turn++ % (windy.length + 1);
    i ? paintBand(windy[i - 1], clockT) : paintSky(clockT, cam);
  }; // one layer at a time, to keep every frame short
  const active = () => hold || energy > 260 || Math.abs(C.vx) + Math.abs(C.vy) > 2 || C.alarm > 0.02;
  const tick = (ms) => {
    raf = 0;
    if (!shown || document.hidden) return;
    if (!last) last = ms;
    const gap = (ms - last) / 1000;
    let dt = Math.min(gap, 0.05);
    if (gap < (active() ? 0.0145 : rest) && gap > 0) {
      raf = requestAnimationFrame(tick);
      return;
    } // 60 frames a second while disturbed, 30 at rest, on any screen
    // a machine that keeps falling behind gets a coarser drawing, twice; after that the scene rests until the canoe moves
    if (gap && gap < 0.6 && !quiet) {
      took += gap;
      due += active() ? 1 / 30 : Math.ceil(rest * 60) / 60;
      if (took > 2.5) {
        if (took > due * 1.28) {
          if (budget > 6e5) {
            budget *= 0.5;
            rest += 0.018;
            slow *= 1.8;
            build();
            placeOrb();
            scenery();
          } else quiet = true;
        }
        took = due = 0;
      }
    }
    last = ms;
    if (!still()) clockT += dt;
    if (!still() || active()) {
      for (let n = Math.max(1, Math.round(dt * 60)), d = dt / n; n--;) {
        paddle(d || 0.016, clockT);
        ripple();
      }
    }
    if (!still()) {
      const want = clamp((C.x - 640) / 560, -1, 1) * 0.8 + look * 0.35;
      cam += (want - cam) * (1 - Math.exp(-dt * 1.6));
      if (clockT - lastBob > 2.8) {
        lastBob = clockT;
        push(C.x, C.y + 3, 20 * scaleAt(C.y), 7 * scaleAt(C.y), 0.8);
      }
      if (clockT - lastSlow > slow) {
        lastSlow = clockT;
        refresh();
      }
    }
    frame();
    if (!still() || active()) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf && ready) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };
  const reset = () => {
    for (const b of bands) b.at = NaN;
    ready = build();
    if (!ready) return;
    const B = bounds();
    C.x = clamp(C.x, B.x0, B.x1);
    placeOrb();
    scenery();
    frame();
    wake();
  };

  // taking the canoe out
  const at = (e) => {
    const r = host.getBoundingClientRect();
    return { x: (e.clientX - r.left) / S + left, y: (e.clientY - r.top) / S + skyTop };
  };
  let off = { x: 0, y: 0 };
  grip.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const p = at(e);
    off = { x: C.x - p.x, y: C.y - p.y };
    hold = { x: C.x, y: C.y };
    grip.setPointerCapture(e.pointerId);
    grip.classList.add('held');
    C.vl -= 1.6;
    C.vh += 22;
    push(C.x, C.y + 3, 18, 7, -2.2);
    wake();
  });
  grip.addEventListener('pointermove', (e) => {
    if (!hold || !grip.hasPointerCapture(e.pointerId)) return;
    const p = at(e),
      B = bounds();
    hold.x = clamp(p.x + off.x, B.x0, B.x1);
    hold.y = clamp(p.y + off.y, Math.max(HZ + 34, shoreY(hold.x)), B.y1);
  });
  const drop = () => {
    hold = null;
    grip.classList.remove('held');
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(n, drop);
  grip.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    C.vx += d[0] * 48;
    C.vy += d[1] * 26;
    wake();
  });
  host.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      const r = host.getBoundingClientRect();
      look = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    }
  });
  host.addEventListener('pointerleave', () => {
    look = 0;
  });

  const seen = new IntersectionObserver((l) => {
    shown = l[l.length - 1].isIntersecting;
    if (shown) wake();
  });
  seen.observe(host);
  const sized = new ResizeObserver(reset);
  sized.observe(host);
  const themed = new MutationObserver(reset);
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', reset);
  calm.addEventListener('change', reset);
  document.addEventListener('visibilitychange', wake);
  setInterval(() => {
    placeOrb();
    if (still() && ready) {
      scenery();
      frame();
    }
  }, 60000);
}
