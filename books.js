// Books in the order I read them, first to last. Add a line to add a book.
// spine: 'solid', 'ruled' or 'plain'. thick and tall are in pixels. mark puts a ribbon in it.
const BOOKS = [
  {
    title: 'Chip War',
    author: 'Chris Miller',
    status: 'Last read',
    about: 'How the semiconductor became something countries compete over.',
    spine: 'solid',
    art: 'wafer',
    thick: 52,
    tall: 226,
  },
  {
    title: 'Why Nations Fail',
    author: 'Daron Acemoglu and James A. Robinson',
    status: 'Reading now',
    about: 'Why some countries grow rich and others stay poor, with the answer placed in their institutions.',
    spine: 'ruled',
    art: 'border',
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
    art: 'hills',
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
    wafer() {
      let d = '';
      for (let i = -4; i <= 4; i++) {
        const half = Math.sqrt(38 * 38 - (i * 8.4) ** 2);
        d += `M${50 + i * 8.4} ${45 - half}V${45 + half}M${50 - half} ${45 + i * 8.4}H${50 + half}`;
      }
      let dies = '';
      for (let i = 0; i < 60; i++) {
        const a = Math.floor(noise(i) * 8) - 4;
        const b = Math.floor(noise(i + 90) * 8) - 4;
        if (Math.hypot(a + 0.5, b + 0.5) < 3.8)
          dies += `M${51.6 + a * 8.4} ${46.6 + b * 8.4}h5.200v5.200h-5.200z`;
      }
      return `<circle cx="50" cy="45" r="38"/><path d="${d}"/><path class="fill" d="${dies}"/>`;
    },
    border() {
      let rich = '';
      let poor = '';
      for (let y = 10; y < 82; y += 4) {
        const edge = 50 + Math.sin(y * 0.12) * 5;
        rich += `M6 ${y}H${edge - 3}`;
        if (y % 12 === 2) poor += `M${edge + 3} ${y}H94`;
      }
      let wire = 'M50 6';
      for (let y = 6; y <= 84; y += 2) wire += `L${(50 + Math.sin(y * 0.12) * 5).toFixed(1)} ${y}`;
      return `<path d="${rich}" stroke-width="2"/><path d="${poor}" stroke-width=".8"/><path d="${wire}" stroke-width="1.6"/>`;
    },
    hills() {
      let d = '';
      for (let k = 0; k < 11; k++) {
        const base = 26 + k * 5.4;
        for (let x = 4; x <= 96; x += 3) {
          const lift =
            (11 - k) * (1.15 * Math.sin(x * 0.075 + k * 0.1) + 0.5 * Math.sin(x * 0.16 + k * 0.16));
          d += `${x === 4 ? 'M' : 'L'}${x} ${(base - lift).toFixed(1)}`;
        }
      }
      return `<path d="${d}"/>`;
    },
  };

  const picture = (name) => `<svg viewBox="0 0 100 90" aria-hidden="true">${ART[name]()}</svg>`;

  row.innerHTML = BOOKS.map(
    (b, i) => `<li style="--thick:${b.thick}px;--tall:${b.tall}px">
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
      const past = button.parentElement.getBoundingClientRect().right - row.getBoundingClientRect().right;
      if (past > 0) row.scrollBy({ left: past + 16, behavior: 'smooth' });
    }, 600);
  });

  new ResizeObserver(drawShelf).observe(shelf);
  drawShelf();
  take(BOOKS.findIndex((b) => b.status === 'Reading now'));
}
