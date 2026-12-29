// Books in the order I read them, first to last. Add a line to add a book.
// spine: 'solid', 'woven', 'ruled' or 'plain'. thick and tall are in pixels. mark puts a ribbon in it.
// subtitle is optional and shows below the shelf when the book is open.
const BOOKS = [
  {
    title: 'Chip War',
    author: 'Chris Miller',
    status: 'Last read',
    about: 'How the semiconductor became something countries compete over.',
    spine: 'solid',
    art: 'chip',
    thick: 52,
    tall: 226,
  },
  {
    title: 'Why Nations Fail',
    author: 'Daron Acemoglu and James A. Robinson',
    status: 'Reading now',
    about: 'Why some countries grow rich and others stay poor, with the answer placed in their institutions.',
    spine: 'ruled',
    art: 'city',
    thick: 64,
    tall: 238,
    mark: true,
  },
  {
    title: 'The Invention of Nature',
    subtitle: 'Alexander von Humboldt’s New World',
    author: 'Andrea Wulf',
    status: 'Reading now',
    about:
      'Alexander von Humboldt’s travels through the New World, and how he came to see nature as one connected web.',
    spine: 'woven',
    art: 'volcano',
    thick: 58,
    tall: 246,
    mark: true,
  },
  {
    title: 'Range',
    author: 'David Epstein',
    status: 'Up next',
    about:
      'The case for breadth and late specialization, soon to be read by someone specializing in electrical engineering.',
    spine: 'plain',
    art: 'keys',
    thick: 46,
    tall: 214,
  },
];

{
  const shelf = document.getElementById('shelf');
  const row = document.getElementById('books');
  const card = document.getElementById('book-card');
  const wall = document.getElementById('shelf-lines');

  // A ruled line that swells and tapers, the same way the lake is drawn.
  function ruledLine(x0, x1, y, step, width) {
    const top = [];
    const bottom = [];
    let path = '';
    const close = () => {
      if (top.length > 1) path += `M${top.join('L')}L${bottom.reverse().join('L')}z`;
      top.length = bottom.length = 0;
    };
    for (let k = 0; k <= Math.ceil((x1 - x0) / step); k++) {
      const x = Math.min(x1, x0 + k * step);
      const w = width(x);
      if (w <= 0) {
        close();
        continue;
      }
      top.push(`${x.toFixed(1)} ${(y - w / 2).toFixed(2)}`);
      bottom.push(`${x.toFixed(1)} ${(y + w / 2).toFixed(2)}`);
    }
    close();
    return path;
  }

  const noise = (i) => {
    const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };

  function drawShelf() {
    const W = shelf.clientWidth;
    const H = shelf.clientHeight;
    const board = H - 40;
    let lines = '';

    // back wall: darker into the corners and down behind the books
    for (let y = 9, i = 0; y < board - 2; y += 5.2, i++) {
      const down = y / board;
      lines += ruledLine(15, W - 15, y, 9, (x) => {
        const corner = Math.max(0, 1 - Math.min(x, W - x) / (W * 0.16));
        const drift =
          Math.sin(x * 0.009 + y * 0.045) + 0.6 * Math.sin(x * 0.021 - y * 0.08 + 2) + 0.3 * noise(i);
        const tone = 0.05 + 0.16 * corner + 0.13 * down * down + 0.05 * drift;
        return tone < 0.05 ? 0 : tone * 5.2;
      });
    }
    // the board: a bright top edge, then wood grain
    for (let y = board + 5, i = 0; y < board + 25; y += 3.1, i++) {
      lines += ruledLine(0, W, y, 9, (x) => {
        const grain = Math.sin(x * 0.012 + i * 0.9 + noise(i) * 6) + 0.5 * Math.sin(x * 0.034 + i * 2.1);
        return 1.35 + 0.55 * grain;
      });
    }
    // the shadow underneath it
    for (let y = board + 29, i = 0; y < H; y += 3, i++) {
      lines += ruledLine(15, W - 15, y, 12, () => 1.9 - i * 0.45);
    }
    // uprights at either end
    let posts = '';
    for (const x0 of [0, W - 14]) {
      for (let k = 0; k < 5; k++) posts += `M${x0 + 1.5 + k * 2.8} 0V${board}`;
    }
    wall.setAttribute('viewBox', `0 0 ${W} ${H}`);
    wall.innerHTML =
      `<path d="${lines}" fill="var(--wine)"/>` +
      `<path d="${posts}" stroke="var(--wine)" stroke-width="1.1" fill="none"/>` +
      `<path d="M0 ${board}H${W}M0 ${board + 27}H${W}M14.500 0V${board}M${W - 14.5} 0V${board}" stroke="var(--wine)" stroke-width="1.3" fill="none"/>`;
  }

  // small engraved pictures for the covers
  const ART = {
    // a silicon wafer with the American flag planted in it
    chip() {
      const [cx, cy, r, cell] = [42, 58, 30, 6.6];
      let grid = '';
      for (let i = -4; i <= 4; i++) {
        const half = Math.sqrt(r * r - (i * cell) ** 2);
        grid += `M${cx + i * cell} ${cy - half}V${cy + half}M${cx - half} ${cy + i * cell}H${cx + half}`;
      }
      let dies = '';
      for (let i = 0; i < 54; i++) {
        const a = Math.floor(noise(i) * 8) - 4;
        const b = Math.floor(noise(i + 90) * 8) - 4;
        if (Math.hypot(a + 0.5, b + 0.5) < 3.7)
          dies += `M${cx + 1.3 + a * cell} ${cy + 1.3 + b * cell}h4v4h-4z`;
      }
      const wave = (x) => Math.sin((x - 44) * 0.14) * 2.6;
      let stripes = '';
      for (let k = 0; k < 7; k++) {
        const y = 5 + k * 4;
        const top = [];
        const bottom = [];
        for (let x = 44; x <= 96; x += 4) {
          top.push(`${x} ${(y + wave(x)).toFixed(1)}`);
          bottom.unshift(`${x} ${(y + 2.1 + wave(x)).toFixed(1)}`);
        }
        stripes += `M${top.join('L')}L${bottom.join('L')}z`;
      }
      let stars = '';
      for (let i = 0; i < 9; i++) {
        const x = 48.5 + (i % 3) * 6;
        stars += `M${x - 0.9} ${8.2 + Math.floor(i / 3) * 4.6 + wave(x)}h1.8v1.800h-1.800z`;
      }
      const canton = `M44 ${4.5 + wave(44)}L54 ${4.5 + wave(54)}L65 ${4.5 + wave(65)}V${21 + wave(65)}L54 ${21 + wave(54)}L44 ${21 + wave(44)}z`;
      return `<circle cx="${cx}" cy="${cy}" r="${r}"/><path d="${grid}"/><path class="fill" d="${dies}"/>
        <path class="back" d="M41 2H98V36H41z"/><path class="fill" d="${stripes}${canton}"/><path class="back" d="${stars}"/>
        <path stroke-width="2" d="M42.500 1V58"/>`;
    },
    // a snow-capped volcano above a line of jungle, with smoke drifting off it
    volcano() {
      const crater = 17;
      const foot = 76;
      const flank = (y) => 5 + 45 * ((y - crater) / (foot - crater)) ** 1.55;
      let sides = `M${50 - flank(foot)} ${foot}`;
      for (let y = foot; y >= crater; y -= 3) sides += `L${(50 - flank(y)).toFixed(1)} ${y}`;
      sides += `L47 19L50 18L53 19.500L55 ${crater}`;
      for (let y = crater; y <= foot; y += 3) sides += `L${(50 + flank(y)).toFixed(1)} ${y}`;

      // gullies run down from the snow: many and heavy on the shaded side, a few on the lit side
      let gullies = '';
      const gully = (across, from, to, width) => {
        const near = [];
        const far = [];
        for (let y = from; y <= to; y += 3) {
          const x = 50 + across * flank(y) + Math.sin(y * 0.5 + across * 9) * 0.5;
          const w = width * Math.sin((Math.PI * (y - from + 1.5)) / (to - from + 3));
          near.push(`${(x - w / 2).toFixed(1)} ${y}`);
          far.unshift(`${(x + w / 2).toFixed(1)} ${y}`);
        }
        gullies += `M${near.join('L')}L${far.join('L')}z`;
      };
      for (let i = 0; i < 9; i++) gully(0.1 + i * 0.1, 34 + noise(i) * 9 - i * 0.6, 77, 1.1 + i * 0.17);
      for (let i = 0; i < 6; i++)
        gully(-0.08 - i * 0.14, 37 + noise(i + 30) * 12, 60 + noise(i + 50) * 14, 0.9);
      const snow = 'M39.500 34L42 30.500L44 37L46.500 32L49 40L52 33L54.500 41L57 32.500L59.500 36L61 33.500';

      let sky = '';
      for (let y = 7, i = 0; y < 66; y += 3.7, i++) {
        const gap = y < crater ? 0 : flank(y) + 3;
        const start = 2 + noise(i + 7) * 13;
        if (y > 24) sky += `M${start.toFixed(1)} ${y}H${(50 - gap).toFixed(1)}`;
        if (y > 28) sky += `M${(50 + gap).toFixed(1)} ${y}H${(98 - noise(i + 21) * 14).toFixed(1)}`;
      }

      const smoke =
        'M48 16C44 12 47 8 51 9C50 4 57 2 60 5C63 1 70 1 72 5C77 2 83 4 83 8C89 7 93 11 90 14C86 17 80 15 78 13C75 17 68 17 66 14C63 17 58 17 56 14C55 16 53 17 52 17z';
      const curls = 'M54 11C56 8 59 9 60 11M66 10C68 6 72 7 73 10M79 10C81 7 85 8 85 11';

      let jungle = 'M0 83V79';
      for (let i = 0; i < 17; i++)
        jungle += `q3 ${-4 - noise(i + 3) * 5} 5.900 ${(noise(i + 60) - 0.5) * 1.5}`;
      jungle += 'V83z';
      const mist = 'M3 85.300H97M9 87.400H90M20 89.400H78';
      const palm = (x, y, size, lean) => {
        const top = [x + lean, y - size];
        let d = `M${x - 0.8} ${y}Q${x + lean * 0.3} ${y - size * 0.5} ${top[0] - 0.4} ${top[1]}h1.200Q${x + lean * 0.4 + 1.4} ${y - size * 0.5} ${x + 1.2} ${y}z`;
        for (const [dx, dy] of [
          [-10, 3],
          [-8, -3],
          [-3, -7],
          [4, -7],
          [9, -2],
          [10, 4],
          [-6, 7],
          [6, 8],
        ]) {
          const [fx, fy] = [dx * size * 0.036, dy * size * 0.036];
          d += `M${top[0]} ${top[1]}q${fx * 0.45} ${fy * 0.5 - 2.6} ${fx} ${fy}q${-fx * 0.5} ${-fy * 0.3 - 0.4} ${-fx} ${-fy}z`;
        }
        return d;
      };
      return `<path d="${sky}" stroke-width=".8"/><path class="back" d="${sides}z"/>
        <path class="fill" d="${gullies}"/><path d="${sides}" stroke-width="1.500"/><path d="${snow}" stroke-width="1.100"/>
        <path d="${mist}" stroke-width="1"/><path class="back" d="${smoke}"/><path d="${smoke}${curls}" stroke-width="1.200"/>
        <path class="fill" d="${jungle}${palm(13, 82, 25, 4)}${palm(24, 83, 16, -3)}${palm(86, 82, 21, -4)}"/>`;
    },
    // small houses in the shadow of a row of towers
    city() {
      const ground = 80;
      let sky = '';
      for (let y = 6, i = 0; y < 60; y += 3.7, i++) {
        const sun = Math.abs(y - 20) < 12 ? Math.sqrt(144 - (y - 20) ** 2) : 0;
        const start = 53 + noise(i) * 3;
        const end = 98 - noise(i + 9) * 9;
        sky += sun ? `M${start} ${y}H${76 - sun}M${76 + sun} ${y}H${end}` : `M${start} ${y}H${end}`;
      }
      // each tower: a lit face with rows of windows, and a dark side
      let faces = '';
      let dark = '';
      let glass = '';
      const tower = (x, top, face, side, gapX, gapY) => {
        faces += `M${x} ${ground}V${top}H${x + face}V${ground}z`;
        dark += `M${x + face} ${top}l${side} 3V${ground}h${-side}z`;
        for (let y = top + 3; y < ground - 5; y += gapY)
          for (let a = x + 2; a < x + face - 2; a += gapX)
            glass += `M${a} ${y}h${gapX - 1.5}v${gapY - 1.7}h${1.5 - gapX}z`;
      };
      tower(2, 34, 11, 4, 4, 4.4);
      tower(36, 26, 11, 5, 4.7, 3.6);
      tower(16, 9, 15, 7, 3.9, 4.2);
      const mast = 'M23.500 9V1M20 9V6H27V9';

      let walls = '';
      let roofs = '';
      let holes = '';
      let tin = '';
      const house = (x, y, w, h, pitch) => {
        walls += `M${x} ${y}V${y - h}H${x + w}V${y}z`;
        roofs += `M${x - 1.5} ${y - h}L${x + w * pitch} ${y - h - 6.5}L${x + w + 1.5} ${y - h}z`;
        holes += `M${x + w * 0.18} ${y}v-5h2.800v5zM${x + w * 0.62} ${y - 5.5}h2.400v2.400h-2.400z`;
        for (let a = x + 1.5; a < x + w; a += 2.9) tin += `M${a} ${y - h + 0.5}V${y - h + 2}`;
      };
      house(59, 71, 13, 9, 0.4);
      house(78, 71, 14, 10, 0.6);
      const back = [walls, roofs, holes, tin];
      walls = roofs = holes = tin = '';
      house(52, 82, 16, 11, 0.6);
      house(72, 83, 18, 12, 0.35);
      const row = ([w, r, o, t]) =>
        `<path class="back" d="${w}"/><path d="${w}${t}" stroke-width=".9"/><path class="fill" d="${r}${o}"/>`;

      let shadow = '';
      for (let y = ground + 2.5, i = 0; y < 90; y += 2.2, i++) shadow += `M${4 + i * 3} ${y}H${96 - i * 6}`;
      return `<path d="${sky}" stroke-width=".8"/><circle cx="76" cy="20" r="9.500" stroke-width="1.300"/>
        <path class="back" d="${faces}"/><path d="${faces}${mast}" stroke-width="1.300"/><path class="fill" d="${dark}${glass}"/>
        ${row(back)}${row([walls, roofs, holes, tin])}
        <path d="M0 ${ground}H51" stroke-width="1.300"/><path d="${shadow}" stroke-width="1.300"/>`;
    },
    // four different keys on a rail
    keys() {
      const teeth = (x, y) => `M${x + 1.5} ${y}h6v3h-3v3h4v3.500h-7z`;
      return `<path d="M4 8H96" stroke-width="2.500"/><path d="M16 8V15M39 8V15M62 8V15M85 8V15"/>
        <path d="M16 15a8 8 0 1 0 .1 0zM16 19a4 4 0 1 0 .1 0z"/>
        <path d="M31 16h16v13H31zM35 20h8v5h-8z"/>
        <path d="M62 15l9 8l-9 8l-9-8zM62 19.500l4 3.500l-4 3.500l-4-3.500z"/>
        <path d="M85 15a4.500 4.500 0 0 1 4 6.500a4.500 4.500 0 1 1-4 7a4.500 4.500 0 1 1-4-7a4.500 4.500 0 0 1 4-6.500z"/>
        <path d="M16 31V82M39 29V72M62 31V86M85 30V77" stroke-width="3"/>
        <path class="fill" d="${teeth(16, 70)}${teeth(39, 60)}${teeth(62, 74)}${teeth(85, 65)}"/>`;
    },
  };

  const picture = (name) => `<svg viewBox="0 0 100 90" aria-hidden="true">${ART[name]()}</svg>`;

  row.innerHTML = BOOKS.map(
    (b, i) => `<li style="--size:${b.thick}px;--tall:${b.tall}px">
      <button type="button" class="book ${b.spine}" data-book="${i}" aria-expanded="false" aria-controls="book-card"
        aria-label="${b.title}${b.subtitle ? `: ${b.subtitle}` : ''}, by ${b.author}. ${b.status}.">
        <span class="volume" aria-hidden="true">
          <span class="spine"><span>${b.title}</span></span>
          <span class="cover"><b>${b.title}</b>${picture(b.art)}<span>${b.author.replace(' and ', '<br />')}</span></span>
          ${b.mark ? '<span class="ribbon"></span>' : ''}
        </span>
      </button>
    </li>`,
  ).join('');

  const buttons = [...row.querySelectorAll('button')];

  function take(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-expanded', i === index));
    const book = BOOKS[index];
    card.innerHTML = book
      ? `<p class="status">${book.status}</p><div><h3>${book.title}${book.subtitle ? `: ${book.subtitle}` : ''}</h3><p class="role">${book.author}</p><p>${book.about}</p></div>`
      : '<p class="status"></p><div><p>Press a book to take it off the shelf.</p></div>';
  }

  row.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    take(button.getAttribute('aria-expanded') === 'true' ? -1 : Number(button.dataset.book));
    // on a full shelf, bring the opened book into view
    setTimeout(() => {
      const view = row.getBoundingClientRect();
      const spot = button.parentElement.getBoundingClientRect();
      const move = Math.max(0, spot.right + 16 - view.right) + Math.min(0, spot.left - 16 - view.left);
      if (move) row.scrollBy({ left: move, behavior: 'smooth' });
    }, 600);
  });

  new ResizeObserver(drawShelf).observe(shelf);
  drawShelf();
  take(BOOKS.findIndex((b) => b.status === 'Reading now'));
}
