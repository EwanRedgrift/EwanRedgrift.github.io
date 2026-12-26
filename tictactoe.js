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

  function render() {
    cells.forEach((cell, i) => {
      const mark = (x >> i) & 1 ? 'X' : (o >> i) & 1 ? 'O' : '';
      cell.textContent = mark;
      cell.className = mark && (mark === 'X') === aiIsX ? 'o' : '';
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
