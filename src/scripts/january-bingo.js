// Only the card number, marked positions and view preference stay on this device.
const $ = id => document.getElementById(id);
const cards = JSON.parse($('game').dataset.cards);
const board = $('board');
const cells = new Map([...board.children].map(c => [Number(c.dataset.square), c]));
const key = 'four-dogs.rewind.january-2027.v1';
const pad = index => String(index + 1).padStart(2, '0');
const imageURL = n => '/downloads/january-bingo/Spot-It-' + pad(n) + '.png';
const axis = [0, 1, 2, 3, 4];
const lines = [
  ...axis.map(row => axis.map(column => 5 * row + column)),
  ...axis.map(column => axis.map(row => 5 * row + column)),
  [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
];
let state = { which: 0, marks: cards.map(() => []), list: false };
try {
  const s = JSON.parse(localStorage.getItem(key));
  if (s && Number.isInteger(s.which) && cards[s.which] && typeof s.list === 'boolean'
    && Array.isArray(s.marks) && s.marks.length === cards.length
    && s.marks.every(a => Array.isArray(a) && a.every(i => Number.isInteger(i)
      && i >= 0 && i < 25 && i !== 12) && new Set(a).size === a.length)) state = s;
} catch { /* The board also works without storage. */ }

function remember() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    $('store').textContent = 'Your marks stay in this browser. Save an image to keep a copy.';
  } catch {
    $('store').textContent = 'This browser can’t save your progress. Save a card image before you leave.';
  }
}

function marks() { return state.marks[state.which]; }
function checked(i) { return i === 12 || marks().includes(i); }

// A line unlocks the entry link. The server controls the entry window.
let entryState = 'unknown';
let checking = false;
let timer;
function displayEntry(won) {
  $('win-entry').hidden = !won || entryState === 'closed';
  if (!won || entryState === 'closed') return;
  $('enter-giveaway').href = '/january-bingo/enter/?card=' + pad(state.which);
  $('win-note').textContent = entryState === 'upcoming'
    ? 'Opens January 1 at midnight Eastern.'
    : 'Save your card for the Facebook comment.';
}
async function checkEntryWindow() {
  if (checking || $('win-entry').hidden) return;
  checking = true;
  clearTimeout(timer);
  try {
    const response = await fetch('/january-bingo/status.json', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const status = await response.json();
    entryState = status.state;
    if (status.refreshIn > 0) timer = setTimeout(checkEntryWindow, Math.min(status.refreshIn + 250, 2_000_000_000));
  } catch {
    entryState = 'unknown'; // The entry page will still check the date on the server.
  } finally {
    checking = false;
    displayEntry(lines.some(line => line.every(checked)));
  }
}
window.addEventListener('pageshow', event => { if (event.persisted) checkEntryWindow(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkEntryWindow(); });

function markBoard() {
  const wins = lines.filter(line => line.every(checked));
  const winning = new Set(wins.flat());
  const hadNoEntryLink = $('win-entry').hidden;
  displayEntry(wins.length > 0);
  if (hadNoEntryLink && !$('win-entry').hidden) checkEntryWindow();
  [...board.children].forEach((cell, i) => {
    cell.classList.toggle('win', winning.has(i));
    if (i === 12) return;
    cell.setAttribute('aria-pressed', String(checked(i)));
    const coord = 'BINGO'[i % 5] + ', row ' + (Math.floor(i / 5) + 1);
    const name = cell.querySelector('.name').textContent;
    const detail = state.list ? ' ' + cell.querySelector('.desc').textContent : '';
    cell.setAttribute('aria-label', name + '. ' + coord + '.' + detail + (winning.has(i) ? ' Winning line.' : ''));
  });
  $('clear').disabled = !marks().length;
  const nearest = Math.min(...lines.map(line => line.filter(i => !checked(i)).length));
  $('status').classList.toggle('bingo', wins.length > 0);
  $('status').textContent = wins.length
    ? 'Bingo! ' + wins.length + (wins.length === 1 ? ' line.' : ' lines.') + ' Save your card or keep playing.'
    : marks().length ? marks().length + ' marked. ' + nearest + ' more for your closest line.'
    : 'The free space is yours. Tap your first find.';
  remember();
}

function showCard() {
  const num = state.which;
  $('which').value = String(num);
  $('letters').hidden = state.list;
  $('view').textContent = state.list ? 'Show grid' : 'Large text list';
  $('view').setAttribute('aria-pressed', String(state.list));
  board.classList.toggle('list', state.list);
  board.setAttribute('aria-label', 'Bingo card ' + pad(num));
  $('blank').href = imageURL(num);
  $('blank').firstChild.textContent = 'Save blank Card ' + pad(num) + ' ';
  cards[num].forEach((id, i) => {
    const cell = cells.get(id);
    cell.dataset.i = String(i);
    if (i !== 12) cell.disabled = false;
    board.append(cell);
  });
  markBoard();
}

board.addEventListener('click', event => {
  const cell = event.target.closest('button.cell');
  if (!cell) return;
  const pos = Number(cell.dataset.i);
  if (checked(pos)) marks().splice(marks().indexOf(pos), 1);
  else marks().push(pos);
  markBoard();
});
$('which').onchange = () => { state.which = Number($('which').value); showCard(); };
$('view').onclick = () => { state.list = !state.list; showCard(); };
$('clear').onclick = () => {
  $('whichClear').textContent = 'Clear marks on Card ' + pad(state.which) + '?';
  $('clearBox').showModal();
};
$('keep').onclick = () => $('clearBox').close();
$('reset').onclick = () => {
  state.marks[state.which] = [];
  $('clearBox').close();
  markBoard();
  $('which').focus();
};
$('close').onclick = () => $('photo').close();

// The phone artwork is a 612 × 1020 point page at 2.5 pixels per point.
// Load only the selected PNG, and only when the player wants an image.
$('save').onclick = async () => {
  const n = state.which;
  const marked = [...marks()];
  $('save').disabled = true;
  $('save').textContent = 'Preparing image…';
  try {
    const pic = new Image();
    pic.src = imageURL(n);
    await pic.decode();
    const canvas = document.createElement('canvas');
    canvas.width = pic.naturalWidth;
    canvas.height = pic.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(pic, 0, 0);
    ctx.scale(canvas.width / 612, canvas.height / 1020);
    for (const i of marked) {
      const x = 14 + (i % 5) * 116.8;
      const y = 172 + 140 * Math.floor(i / 5);
      ctx.fillStyle = 'rgba(245,172,38,.25)';
      ctx.fillRect(x + 1, y + 1, 114.8, 138);
      ctx.strokeStyle = '#9b370b';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 3, y + 3, 110.8, 134);
      ctx.beginPath();
      ctx.arc(x + 104, y + 12, 8.4, 0, Math.PI * 2);
      ctx.fillStyle = '#93320a';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 99.8, y + 12);
      ctx.lineTo(x + 103.2, y + 15.4);
      ctx.lineTo(x + 108.4, y + 8.4);
      ctx.strokeStyle = 'white';
      ctx.stroke();
    }
    $('photoTitle').textContent = 'Card ' + pad(n) + ' · ' + marked.length + ' marked';
    const labels = marked.map(i => cells.get(cards[n][i]).querySelector('.name').textContent);
    $('saved').alt = 'Card ' + pad(n) + ', free center and ' + (labels.join(', ') || 'no other marks');
    $('get').download = 'Spot-It-' + pad(n) + (marked.length ? '-marked' : '') + '.png';
    $('get').href = $('saved').src = canvas.toDataURL('image/png');
    $('photo').showModal();
  } catch {
    $('store').textContent = 'Couldn’t load your card image. Check your connection or take a screenshot of the grid.';
  } finally {
    $('save').disabled = false;
    $('save').textContent = 'Save card image';
  }
};

showCard();
$('game').querySelector('.controls').hidden = false;
$('progress').hidden = false;
