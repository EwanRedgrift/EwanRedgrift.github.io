// Books in the order I read them, first to last. Add a line to add a book.
// spine: 'solid', 'woven', 'ruled' or 'plain'. thick and tall are in pixels. mark puts a ribbon in it.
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
    title: 'The Invention of Nature',
    author: 'Andrea Wulf',
    status: 'Reading now',
    about:
      'Alexander von Humboldt’s travels through the New World, and how he came to see nature as one connected web.',
    spine: 'woven',
    art: 'mountain',
    thick: 58,
    tall: 246,
    mark: true,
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
    // Humboldt's mountain, with a different band of plants at each height
    mountain() {
      const edge = (y) => ((y - 9) / 73) ** 1.18 * 45;
      let rock = '';
      for (let y = 30; y < 82; y += 3.6) {
        const w = edge(y);
        const lean = Math.sin(y * 0.9) * 3;
        rock += `M${(50 + lean - w * 0.05).toFixed(1)} ${y}H${(50 + w).toFixed(1)}`;
      }
      let plants = '';
      for (const [y, n, h] of [
        [50, 4, 5],
        [62, 6, 7],
        [74, 8, 9],
      ]) {
        for (let i = 0; i < n; i++) {
          const w = edge(y) * 0.95;
          const x = 50 - w + (i / (n - 0.2)) * w;
          plants += `M${x.toFixed(1)} ${y + 3}v${-h}l${-h * 0.32} ${h * 0.8}h${h * 0.64}l${-h * 0.32} ${-h * 0.8}`;
        }
      }
      let sides = 'M4 82';
      for (let y = 82; y >= 9; y -= 4) sides += `L${(50 - edge(Math.max(y, 9))).toFixed(1)} ${y}`;
      for (let y = 10; y <= 82; y += 4) sides += `L${(50 + edge(y)).toFixed(1)} ${y}`;
      return `<path d="M62 30L78 20L99 60M6 58L20 40L30 48" stroke-width=".9"/><path class="back" d="${sides}z"/>
        <path d="${sides}L96 82H4" stroke-width="1.500"/><path d="${rock}"/><path class="fill" d="${plants}"/>
        <path d="M41 28L44.500 25L47 30L50.500 24.500L53.500 30L56 25L59.500 28.500M50 9Q46 3 53 1"/>`;
    },
    // a tower and a row of shacks, with a border between them
    city() {
      let windows = '';
      for (let y = 12; y < 80; y += 4) windows += `M14 ${y}H32`;
      for (let y = 34; y < 80; y += 4) windows += `M36 ${y}H46`;
      for (let y = 50; y < 80; y += 4) windows += `M4 ${y}H10`;
      let wire = 'M54 4';
      for (let y = 4; y <= 84; y += 2) wire += `L${(54 + Math.sin(y * 0.14) * 2.5).toFixed(1)} ${y}`;
      const shacks =
        'M62 82V70L69 64L76 70V82M76 82V73H86V82M74 73L88 70M86 82V68L92 63L98 68V82M67 82V75H71V82M90 82V76H94V82';
      return `<path d="M12 82V8H34V82M34 30H48V82M2 82V46H12M23 8V1" stroke-width="1.500"/><path d="${windows}" stroke-width="2.200"/>
        <path d="${wire}" stroke-width="1.600"/><path d="${shacks}" stroke-width=".9"/><path d="M0 82H100" stroke-width="1.500"/>`;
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
        aria-label="${b.title}, by ${b.author}. ${b.status}.">
        <span class="volume" aria-hidden="true">
          <span class="spine"><span>${b.title}</span></span>
          <span class="cover"><b>${b.title}</b>${picture(b.art)}<span>${b.author}</span></span>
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
      ? `<p class="status">${book.status}</p><div><h3>${book.title}</h3><p class="role">${book.author}</p><p>${book.about}</p></div>`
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
