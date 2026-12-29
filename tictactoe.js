// Same bitboards, scoring and tie-breaking as the SystemVerilog version.
{
  const LINES = [0b111, 0b111000, 0b111000000, 0b1001001, 0b10010010, 0b100100100, 0b100010001, 0b1010100];
  const FULL = 0b111111111;
  const NAMES = [
    'top left',
    'top centre',
    'top right',
    'middle left',
    'centre',
    'middle right',
    'bottom left',
    'bottom centre',
    'bottom right',
  ];

  const board = document.getElementById('board');
  const message = document.getElementById('say');

  let x = 0;
  let o = 0;
  let aiIsX = true;
  let over = false;
  let searched = 0;

  const hasLine = (bits) => LINES.some((line) => (bits & line) === line);
  const countBits = (bits) => {
    let n = 0;
    for (; bits; bits &= bits - 1) n++;
    return n;
  };

  // Scored from X's side. Fewer pieces on the board means a faster win, so a better score.
  function minimax(x, o, xTurn) {
    searched++;
    if (hasLine(x)) return { score: 10 - countBits(x | o) };
    if (hasLine(o)) return { score: countBits(x | o) - 10 };
    if ((x | o) === FULL) return { score: 0 };

    let best = null;
    for (let moves = ~(x | o) & FULL; moves; moves &= moves - 1) {
      const move = moves & -moves;
      const { score } = xTurn ? minimax(x | move, o, false) : minimax(x, o | move, true);
      if (!best || (xTurn ? score > best.score : score < best.score)) best = { score, move };
    }
    return best;
  }

  // A ruled line that swells and tapers, the same way the lake and the shelf are drawn.
  function ruled(from, to, step, centre, width, upright = false) {
    const near = [];
    const far = [];
    let path = '';
    const point = (p, q) => (upright ? `${q.toFixed(2)} ${p.toFixed(1)}` : `${p.toFixed(1)} ${q.toFixed(2)}`);
    const close = () => {
      if (near.length > 1) path += `M${near.join('L')}L${far.reverse().join('L')}z`;
      near.length = far.length = 0;
    };
    for (let k = 0; k <= Math.ceil((to - from) / step); k++) {
      const p = Math.min(to, from + k * step);
      const w = width(p);
      if (w <= 0) {
        close();
        continue;
      }
      near.push(point(p, centre(p) - w / 2));
      far.push(point(p, centre(p) + w / 2));
    }
    close();
    return path;
  }

  // Wood grain, bending around two knots.
  function grain() {
    let path = '';
    const knots = [
      [58, 121],
      [186, 48],
    ];
    for (let y = 19, i = 0; y < 219; y += 4, i++) {
      const centre = (x) => {
        let at = y + 0.8 * Math.sin(x * 0.022 + y * 0.03);
        for (const [kx, ky] of knots) {
          const away = y - ky;
          at += Math.sign(away) * 3 * Math.exp(-((x - kx) ** 2) / 420 - away ** 2 / 110);
        }
        return at;
      };
      path += ruled(16, 220, 4, centre, (x) =>
        Math.max(0.15, 0.6 + 0.3 * Math.sin(x * 0.017 + i * 0.8) + 0.18 * Math.sin(x * 0.041 - i * 1.9)),
      );
    }
    return path;
  }

  // Everything is lit from the top left. On a dark page the ink is the light, so the tones swap over.
  function frame(night) {
    let path = '';
    const lit = [0.5, 0.35, 0.5, 0.8];
    const shaded = [1.1, 1.4, 1.2, 0.8];
    const [first, second] = night ? [shaded, lit] : [lit, shaded];
    for (let k = 0; k < 4; k++) {
      const a = 3.2 + k * 3.3;
      const b = 236 - a;
      for (const upright of [false, true]) {
        const weight = (w, n) => (p) => w * (1 + 0.2 * Math.sin(p * 0.05 + k * 1.7 + n));
        path += ruled(a, b, 8, () => a, weight(first[k], 0), upright);
        path += ruled(a, b, 8, () => b, weight(second[k], 2), upright);
      }
    }
    return path;
  }

  function drawBoard() {
    let channels = '';
    let walls = '';
    let lips = '';
    for (const at of [84, 152]) {
      channels += `M${at - 2.5} 16h5v204h-5zM16 ${at - 2.5}h204v5h-204z`;
      for (const upright of [false, true]) {
        const swell = (w) => (p) => w * (1 + 0.15 * Math.sin(p * 0.07 + at));
        walls += `<path d="${ruled(16, 220, 6, () => at - 1, swell(2.2), upright)}"/>`;
        lips += ruled(16, 220, 6, () => at + 2.4, swell(0.6), upright);
      }
    }
    return `<svg class="wood" viewBox="0 0 236 236" aria-hidden="true">
      <path class="grain" d="${grain()}"/><path class="paper" d="${channels}"/>${walls}<path d="${lips}"/>
      <path class="day" d="${frame(false)}"/><path class="night" d="${frame(true)}"/>
      <path class="line" d="M.7 .7H235.3V235.3H.7zM16 16H220V220H16zM.7 .7L16 16M235.3 .7L220 16M.7 235.3L16 220M235.3 235.3L220 220"/></svg>`;
  }

  // The pieces are carved wood: a ring, and two crossed slats with square ends and bevelled edges.
  // Returns the way the surface faces, or null off the piece.
  const ROUND = 6.6;
  function surface(mark, x, y) {
    if (mark === 'O') {
      const r = Math.hypot(x, y) || 1;
      const off = (r - 16.5) / ROUND;
      return Math.abs(off) < 1 ? [(x / r) * off, (y / r) * off, Math.sqrt(1 - off * off)] : null;
    }
    // the first slat lies over the second
    for (const s of [1, -1]) {
      const along = (x + s * y) * Math.SQRT1_2;
      const across = (y - s * x) * Math.SQRT1_2;
      const side = ROUND - Math.abs(across);
      const end = 26 - Math.abs(along);
      if (side <= 0 || end <= 0) continue;
      if (Math.min(side, end) > 2.4) return [0, 0, 1];
      const tilt = 0.6 * Math.SQRT1_2;
      if (end < side) return [Math.sign(along) * tilt, s * Math.sign(along) * tilt, 0.8];
      return [-s * Math.sign(across) * tilt, Math.sign(across) * tilt, 0.8];
    }
    return null;
  }

  // How much ink a point on the piece takes, from 0 to 1.
  function density([nx, ny, nz], dark, night) {
    const lit = Math.max(0, -0.5 * nx - 0.6 * ny + 0.62 * nz);
    if (night) return dark ? 0.12 + 0.36 * lit : 0.2 + 0.62 * lit;
    return dark ? 0.86 - 0.34 * lit : 0.1 + 0.5 * (1 - lit);
  }

  function drawPiece(mark, dark) {
    const shape =
      mark === 'X'
        ? 'M-13.7 -13.7L13.7 13.7M13.7 -13.7L-13.7 13.7'
        : 'M-16.5 0a16.5 16.5 0 1 0 33 0a16.5 16.5 0 1 0-33 0z';
    const tones = (night) => {
      let path = '';
      for (let k = -23.1; k < 24; k += 2.2) {
        // lines lift as they pass over the wood
        const lift = (x) => k - 1.1 * (surface(mark, x, k)?.[2] ?? 0);
        path += ruled(-24, 24, 0.7, lift, (x) => {
          const facing = surface(mark, x, k);
          return facing ? 2.1 * density(facing, dark, night) : 0;
        });
      }
      return path;
    };
    let shadow = '';
    for (let y = -20; y < 28; y += 2.2)
      shadow += ruled(
        -22,
        28,
        0.7,
        () => y,
        (x) => (surface(mark, x - 2, y - 2.6) ? 1 : 0),
      );
    return `<svg class="piece" viewBox="-34 -34 68 68" aria-hidden="true">
      <path class="back" stroke-width="13.2" transform="translate(2 2.6)" d="${shape}"/><path class="day" d="${shadow}"/>
      <path class="rim" stroke-width="14.2" d="${shape}"/><path class="back" stroke-width="12.6" d="${shape}"/>
      <path class="day" d="${tones(false)}"/><path class="night" d="${tones(true)}"/></svg>`;
  }

  function render() {
    cells.forEach((cell, i) => {
      const mark = (x >> i) & 1 ? 'X' : (o >> i) & 1 ? 'O' : '';
      // the AI plays the dark pieces, the visitor the light ones
      const dark = (mark === 'X') === aiIsX;
      const piece = mark && mark + (dark ? ' dark' : ' light');
      if (cell.dataset.piece !== piece) {
        cell.dataset.piece = piece;
        cell.innerHTML = mark ? drawPiece(mark, dark) : '';
      }
      cell.setAttribute('aria-label', `${NAMES[i]}, ${mark || 'empty'}`);
      cell.setAttribute('aria-disabled', Boolean(mark) || over);
    });
  }

  function place(bit, isX) {
    if (isX) x |= bit;
    else o |= bit;
    over = hasLine(x) || hasLine(o) || (x | o) === FULL;
  }

  function aiMove() {
    searched = 0;
    place(minimax(x, o, aiIsX).move, aiIsX);
    const count = `It looked at ${searched.toLocaleString('en-CA')} position${searched === 1 ? '' : 's'}. `;
    if (hasLine(aiIsX ? x : o)) message.textContent = count + 'It wins. It does not gloat.';
    else if (over) message.textContent = count + 'A draw, which is the best anyone can do.';
    else message.textContent = count + 'Your move.';
  }

  function playerMove(i) {
    if (over || ((x | o) >> i) & 1) return;
    place(1 << i, !aiIsX);
    if (over) message.textContent = 'A draw, which is the best anyone can do.';
    else aiMove();
    render();
  }

  function newGame(aiFirst) {
    x = 0;
    o = 0;
    over = false;
    aiIsX = aiFirst;
    if (aiFirst) aiMove();
    else message.textContent = 'You are X and move first. It is O.';
    render();
  }

  board.innerHTML = drawBoard();
  const cells = NAMES.map((_, i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.addEventListener('click', () => playerMove(i));
    board.append(cell);
    return cell;
  });

  document.getElementById('again').addEventListener('click', () => newGame(true));
  document.getElementById('first').addEventListener('click', () => newGame(false));

  const intro = message.textContent;
  newGame(true);
  message.textContent = intro;
}
