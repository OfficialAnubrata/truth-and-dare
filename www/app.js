// Pure helpers (also loaded by check.js under node).
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Shuffle bag: every prompt once before any repeats.
function draw(bags, key, list) {
  if (!bags[key] || !bags[key].length) bags[key] = shuffle([...list]);
  return bags[key].pop();
}

function fill(text, players, i) {
  const others = players.filter((_, j) => j !== i);
  const other = others[Math.floor(Math.random() * others.length)];
  return text.replaceAll('{name}', players[i]).replaceAll('{other}', other);
}

// Wheel slices as player indexes, repeated so the wheel always has at least 6 slices.
function slices(n) {
  return Array.from({ length: n * Math.ceil(6 / n) }, (_, k) => k % n);
}

// Clockwise rotation (deg) that lands slice t of `count` under the top pointer after 5 extra turns.
// jitter shifts the landing point inside the slice so it doesn't always stop dead-centre.
function spinTo(rot, count, t, jitter = 0) {
  const a = 360 / count;
  const target = (360 - ((t * a + a / 2 + jitter) % 360)) % 360;
  return rot + 5 * 360 + ((target - (rot % 360) + 360) % 360);
}

if (typeof document === 'undefined') module.exports = { shuffle, draw, fill, slices, spinTo };
else init();

function init() {
  const $ = (s) => document.querySelector(s);
  const saved = JSON.parse(localStorage.getItem('tod') || '{}');
  const st = {
    mode: saved.mode || 'party',
    level: saved.level || 'mild',
    players: saved.players || { party: [], couples: [] },
    adult: saved.level === 'extreme', // already confirmed on a previous visit
    current: 0, // index of the player whose turn it is
    last: -1, // previous pick, so nobody goes twice in a row (3+ players)
    rot: 0, // wheel rotation in degrees
    bags: {},
  };
  const save = () => localStorage.setItem('tod', JSON.stringify({ mode: st.mode, level: st.level, players: st.players }));
  const show = (id) => document.querySelectorAll('.screen').forEach((s) => (s.hidden = s.id !== id));
  const list = () => st.players[st.mode];
  const couples = () => st.mode === 'couples';

  // ---- Home ----
  const form = $('#setup');
  const gate = $('#gate');
  form.mode.value = st.mode;
  form.level.value = st.level;
  document.body.dataset.level = st.level;

  function sync() {
    st.mode = form.mode.value;
    st.level = form.level.value;
    document.body.dataset.level = st.level;
    save();
  }
  form.addEventListener('change', (e) => {
    if (e.target.name === 'level' && e.target.value === 'extreme' && !st.adult) {
      gate.returnValue = '';
      gate.showModal();
      return;
    }
    sync();
  });
  gate.addEventListener('close', () => {
    if (gate.returnValue === 'yes') st.adult = true;
    else form.level.value = st.level; // declined or dismissed: back to previous level
    sync();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    renderPlayers();
    show('players');
  });

  // ---- Players ----
  function renderPlayers() {
    const names = list();
    const n = names.length;
    $('#chips').replaceChildren(
      ...names.map((name, i) => {
        const li = document.createElement('li');
        const x = document.createElement('button');
        x.type = 'button';
        x.textContent = '×';
        x.setAttribute('aria-label', `Remove ${name}`);
        x.onclick = () => {
          names.splice(i, 1);
          save();
          renderPlayers();
        };
        li.append(name, x);
        return li;
      })
    );
    $('#playersTitle').textContent = couples() ? 'The two of you' : "Who's playing?";
    $('#addForm').hidden = n >= (couples() ? 2 : 12);
    $('#nameInput').placeholder = couples() ? (n ? "Your partner's name" : 'Your name') : 'Add a player';
    $('#start').disabled = couples() ? n !== 2 : n < 2;
    $('#playerHint').textContent = couples()
      ? n < 2 ? 'Add both names to start' : 'Ready when you are 💞'
      : n < 2 ? 'Add at least 2 players' : `${n} players — the more the messier`;
  }
  $('#addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#nameInput');
    const v = input.value.trim();
    if (v && !list().includes(v)) list().push(v);
    save();
    input.value = '';
    renderPlayers();
    if (!$('#addForm').hidden) input.focus();
  });
  $('#start').onclick = () => {
    st.last = -1;
    buildWheel();
    nextTurn();
    show('game');
  };

  // ---- Game ----
  const LEVELS = { mild: '😇 Mild', spicy: '🌶️ Spicy', extreme: '🔥 Extreme' };
  const KINDS = { truth: 'Truth', dare: 'Dare', forfeit: 'Forfeit' };
  const COLORS = ['#6D4BFF', '#E8245F', '#1F8FCC', '#E8641F', '#9B3DEB', '#D63384', '#2F6BFF'];
  const wheel = $('#wheel');
  let spinSeq = 0; // bumps on every new turn so a stale spin can't flip the screen

  function buildWheel() {
    const names = list();
    const sl = slices(names.length);
    const a = 360 / sl.length;
    // dark 0.6deg gap at the end of each slice draws the separators
    wheel.style.background = `conic-gradient(${sl
      .map((p, k) => `${COLORS[p % COLORS.length]} ${k * a}deg ${(k + 1) * a - 0.6}deg, #0B0710 0 ${(k + 1) * a}deg`)
      .join(',')})`;
    wheel.replaceChildren(
      ...sl.map((p, k) => {
        const s = document.createElement('span');
        s.textContent = names[p];
        s.style.transform = `rotate(${k * a + a / 2 - 90}deg)`;
        return s;
      })
    );
  }

  function nextTurn() {
    spinSeq++;
    $('#badge').textContent = LEVELS[st.level];
    $('#eyebrow').textContent = 'spin the wheel';
    $('#who').textContent = "Who's next?";
    $('#who').classList.remove('landed');
    $('#wheelBtn').disabled = $('#spinCta').disabled = false;
    $('#spin').hidden = false;
    $('#pick').hidden = true;
    $('#reveal').hidden = true;
  }

  async function spin() {
    const seq = spinSeq;
    const names = list();
    const sl = slices(names.length);
    $('#wheelBtn').disabled = $('#spinCta').disabled = true;
    // 3+ players: never the same person twice in a row
    const options = sl.map((_, k) => k).filter((k) => names.length < 3 || sl[k] !== st.last);
    const t = options[Math.floor(Math.random() * options.length)];
    const to = spinTo(st.rot, sl.length, t, (Math.random() - 0.5) * (360 / sl.length) * 0.7);
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anim = wheel.animate([{ transform: `rotate(${st.rot}deg)` }, { transform: `rotate(${to}deg)` }], {
      duration: fast ? 0 : 4200,
      easing: 'cubic-bezier(.12,.7,.1,1)',
      fill: 'forwards',
    });
    await anim.finished;
    st.rot = to;
    wheel.style.transform = `rotate(${to}deg)`;
    anim.cancel();
    if (seq !== spinSeq) return; // user left the game mid-spin
    st.current = st.last = sl[t];
    const who = $('#who');
    who.textContent = names[st.current];
    who.classList.remove('landed');
    void who.offsetWidth; // restart the pop animation
    who.classList.add('landed');
    setTimeout(() => {
      if (seq !== spinSeq) return;
      $('#eyebrow').textContent = 'your turn';
      $('#spin').hidden = true;
      $('#pick').hidden = false;
    }, fast ? 0 : 900);
  }
  $('#wheelBtn').onclick = spin;
  $('#spinCta').onclick = spin;
  function reveal(type, text) {
    const card = $('#card');
    card.dataset.type = type;
    $('#kind').textContent = KINDS[type];
    $('#prompt').textContent = text;
    card.style.animation = 'none';
    void card.offsetWidth; // restart the flip animation
    card.style.animation = '';
    $('#pick').hidden = true;
    $('#reveal').hidden = false;
    $('#chicken').hidden = type === 'forfeit';
  }
  $('#pick').addEventListener('click', (e) => {
    const type = e.target.closest('[data-type]')?.dataset.type;
    if (!type) return;
    const deck = DECKS[st.mode][st.level][type];
    reveal(type, fill(draw(st.bags, `${st.mode}.${st.level}.${type}`, deck), list(), st.current));
  });
  $('#chicken').onclick = () => reveal('forfeit', fill(draw(st.bags, 'forfeit', FORFEITS), list(), st.current));
  $('#done').onclick = nextTurn;

  document.querySelectorAll('[data-go]').forEach(
    (b) =>
      (b.onclick = () => {
        spinSeq++; // cancel any spin in progress
        show(b.dataset.go);
      })
  );
}
