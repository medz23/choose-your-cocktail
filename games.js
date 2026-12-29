// The games on games.html. Plain JavaScript, no dependencies.
(() => {
  'use strict';

  // ---------- what the games say, change it here ----------

  // what comes after the name, then who drinks, for the score: 'me', 'both', 'rest', 'all', 'shot' or 'ask' when they choose.
  // {other} is somebody else, {shot} a shot from the menu. Written more than once = comes up more often
  const WHEEL = [
    ['bea o gură', 'me'], ['bea o gură', 'me'], ['bea o gură', 'me'], ['bea o gură', 'me'], ['bea o gură', 'me'],
    ['alege cine bea', 'ask'], ['alege cine bea', 'ask'],
    ['bea împreună cu {other}', 'both'], ['bea împreună cu {other}', 'both'],
    ['scapă de data asta'],
    ['stă pe margine, restul beau o gură', 'rest'],
    ['ține un toast, apoi bea toată lumea', 'all'],
    ['spune un adevăr sau bea o gură'],
    ['face o regulă nouă. Cine o încalcă bea'],
    ['alege din meniu ce bea {other} data viitoare'],
    ['primește un shot: {shot}', 'shot'],
    ['bea un pahar cu apă'],
  ];

  const BOMB = [
    'Cocktailuri', 'Mărci de bere', 'Orașe din România', 'Filme de Crăciun', 'Mâncăruri de sărbători', 'Lucruri din frigider',
    'Trupe românești', 'Țări din Europa', 'Lucruri pe care le iei la mare', 'Scuze când întârzii', 'Personaje din desene animate',
    'Feluri de brânză', 'Lucruri roșii', 'Capitale', 'Jocuri de societate', 'Lucruri pe care le uiți acasă', 'Sporturi cu minge',
    'Fructe', 'Mărci de mașini', 'Dansuri', 'Nume de băieți cu A', 'Nume de fete cu M', 'Lucruri care fac zgomot',
    'Rezoluții de Anul Nou', 'Feluri de ciorbă', 'Supereroi', 'Instrumente muzicale', 'Colinde', 'Animale cu blană', 'Lucruri mai mici decât un dop',
  ];
  const BOMB_SECONDS = [10, 30]; // it goes off at random between these

  const DEATHROLL_FROM = 1000;
  const CHALLENGE_PAUSE = 10; // minutes until the same two can be in a challenge again
  const GOALS = 5; // Air hockey and Ping-pong: the first one there wins

  // after so many rounds everybody drinks water, with one of these pictures from gif/
  const WATER_EVERY = 12;
  const WATER = [
    '33b9b7a67a16b7ced420aee5d609241f.jpg', 'images (1).jpeg', 'images (2).jpeg', 'images (3).jpeg', 'images (4).jpeg', 'images (5).jpeg', 'images (6).jpeg',
    'racoon-remember.gif', 'water-drink.gif',
  ];

  const DITTOS = 0.2; // how many drinks are only water in disguise, in Prinde băutura and Băutură sălbatică
  const MISTAKES = 3; // Prinde băutura: after so many it's over
  const THROWS = 4; // Băutură sălbatică: then it runs away

  // the glasses in the games: shape, colour (the letters from data.js), garnish
  const GLASSES = [
    ['highball', 'a', 'lime'], ['coupe', 'g', 'lemon'], ['wine', 'r', 'orange'], ['tumbler', 'v', 'lime'],
    ['flute', 'z', ''], ['highball', 'o', 'orange'], ['coupe', 'm', 'cherry'], ['tumbler', 'u', 'peel'],
  ];

  // ---------- small helpers ----------

  const $ = id => document.getElementById(id);
  const safe = text => String(text).replace(/[&<>"]/g, sign => `&#${sign.charCodeAt()};`);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffle = list => list.map(item => ({ item, turn: Math.random() })).sort((a, b) => a.turn - b.turn).map(x => x.item);
  const seconds = time => time.toFixed(2).replace('.', ',');
  const clamp = (value, least, most) => Math.max(least, Math.min(most, value));
  const plural = (count, one, many) => `${count} ${count === 1 ? one : count && (count % 100 === 0 || count % 100 > 19) ? `de ${many}` : many}`;

  // everything is kept in this browser only
  const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const kept = (key, otherwise) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === typeof otherwise ? value : otherwise;
    } catch { return otherwise; }
  };
  const colorOf = i => LIQUIDS[GLASSES[i][1]][0];
  function glass(i) {
    const [shape, color, garnish] = GLASSES[i % GLASSES.length], [liquid, shade, surface] = LIQUIDS[color];
    return drawGlass(shape, { liquid, shade, surface, garnish });
  }
  const waterGlass = () => drawGlass('tumbler', { liquid: '#bfe6f7', shade: '#98cfe8', surface: '#e6f7fd' });

  // the drinks for the games: without what is on minus in the menu or was not liked. What is on plus or fits the taste comes up more often
  const MENU_KEY = 'alege-cocktailul', recent = [];
  function offer(drinks) {
    const { liked = [], disliked = [], avoid = [] } = kept(MENU_KEY, {});
    let want = [];
    try { want = JSON.parse(sessionStorage.getItem(MENU_KEY))?.want || []; } catch {}
    taste.learn(liked, disliked);
    const possible = drinks.filter(drink => !drink.has.some(key => avoid.includes(key))), nicer = possible.filter(drink => !taste.isUnlikely(drink));
    const allowed = nicer.length ? nicer : possible;
    const fresh = allowed.filter(drink => !recent.slice(-Math.ceil(allowed.length / 2)).includes(drink));
    const drink = pick(fresh.flatMap(drink => Array(drink.has.some(key => want.includes(key)) || taste.isLikely(drink) ? 4 : 1).fill(drink)));
    if (drink) recent.push(drink);
    return drink; // nothing, when everything is on minus
  }
  const SHOTS = DRINKS.filter(drink => drink.type === 'shot');

  // everything comes up once, in random order, before anything repeats
  function deck(list) {
    let left = [];
    return () => {
      if (!left.length) left = shuffle(list);
      return left.pop();
    };
  }

  // ---------- who plays ----------

  const PLAYERS_KEY = 'alege-cocktailul-jucatori', MODE_KEY = 'alege-cocktailul-mod';
  let players = [], nextPlayer;
  let own = false; // everybody on their own phone, so without names
  const named = (least = 2) => !own && players.length >= least;

  function setPlayers(names) {
    players = names;
    nextPlayer = deck(players);
    $('players').innerHTML = players.map((name, i) => `<button data-out="${i}" aria-label="Scoate: ${safe(name)}">${safe(name)}</button>`).join('');
    keep(PLAYERS_KEY, players);
    showScoreButtons();
  }
  function addPlayers(text) {
    const names = [...players];
    text.split(/[,;\n]/).map(name => name.trim().slice(0, 20)).forEach(name => {
      if (name && !names.some(other => other.toLowerCase() === name.toLowerCase())) names.push(name);
    });
    setPlayers(names);
  }
  $('add').onsubmit = event => {
    event.preventDefault();
    addPlayers($('name').value);
    $('name').value = '';
    $('name').focus();
  };
  $('players').onclick = event => {
    const out = event.target.closest('[data-out]');
    if (out) setPlayers(players.filter((name, i) => i !== +out.dataset.out));
  };

  // ---------- the score: what everybody had to drink ----------

  const SCORE_KEY = 'alege-cocktailul-scor';
  let score = {}, listed = []; // the score by name, in small letters. listed: the order in the window

  const scoreOf = name => ({ sips: 0, shots: 0, won: 0, lost: 0, ...score[name.toLowerCase()] });
  function tally(name, what, by = 1) {
    score = kept(SCORE_KEY, score); // maybe changed in another tab
    const mine = scoreOf(name);
    score[name.toLowerCase()] = { ...mine, [what]: Math.max(0, mine[what] + by) };
    keep(SCORE_KEY, score);
  }

  // a GIF for whoever drinks, once they saw the result and unless the next round has begun. Without a name it still says "Noroc!"
  function cheer(text = '', wait = 900) {
    const result = $('stage').querySelector('.result > *') || $('stage').firstChild;
    gifs.load();
    setTimeout(() => gifs.show(text, () => $('game').open && result.isConnected, 4.5), wait);
  }
  function drinks(names, text = `${names[0]} bea o gură`, what = 'sips') {
    names.forEach(name => tally(name, what));
    cheer(text);
  }

  // names to press when only the people in the room know who it was. Another press moves it or takes it back
  function askWho(names) {
    if (!named()) return;
    let chosen;
    const box = document.createElement('div');
    box.className = 'picks ask';
    box.innerHTML = names.map(name => `<button class="pill" aria-pressed="false">${safe(name)}</button>`).join('');
    box.onclick = event => {
      const name = names[[...box.children].indexOf(event.target)];
      if (!name) return;
      if (chosen) tally(chosen, 'sips', -1);
      chosen = chosen === name ? '' : name;
      if (chosen) drinks([chosen]);
      [...box.children].forEach((button, i) => button.setAttribute('aria-pressed', names[i] === chosen));
    };
    ($('stage').querySelector('.result') || $('stage')).append(box);
    box.scrollIntoView({ block: 'nearest' });
  }

  const scoreButtons = document.querySelectorAll('[data-score]');
  function showScoreButtons() { scoreButtons.forEach(button => { button.hidden = !named(1); }); }
  function drawScore() {
    const counter = (name, i, what, word) => `<span class="counter"><button data-count="${i} ${what} -1" aria-label="${safe(name)}: ${word} mai puțin">−</button>` +
      `<b>${scoreOf(name)[what]}</b><button data-count="${i} ${what} 1" aria-label="${safe(name)}: ${word} în plus">+</button></span>`;
    $('score-list').innerHTML = '<li class="head"><span></span><span>guri</span><span>shoturi</span></li>' + listed.map((name, i) => {
      const { won, lost } = scoreOf(name);
      return `<li><span class="player"><b>${safe(name)}</b>${won || lost ? `<small>1v1: ${won}–${lost}</small>` : ''}</span>${counter(name, i, 'sips', 'o gură')}${counter(name, i, 'shots', 'un shot')}</li>`;
    }).join('');
  }
  scoreButtons.forEach(button => {
    button.onclick = () => {
      const total = name => scoreOf(name).sips + scoreOf(name).shots;
      score = kept(SCORE_KEY, score);
      listed = [...players].sort((a, b) => total(b) - total(a));
      $('score-clear').textContent = 'De la zero';
      drawScore();
      $('score').showModal();
      $('score').scrollTop = 0;
    };
  });
  $('score-list').onclick = event => {
    const at = event.target.dataset.count;
    if (!at) return;
    const [i, what, by] = at.split(' ');
    tally(listed[i], what, +by);
    drawScore();
    $('score-list').querySelector(`[data-count="${at}"]`).focus();
  };
  $('score-clear').onclick = ({ target }) => {
    if (target.textContent !== 'Sigur?') { target.textContent = 'Sigur?'; return; }
    score = {};
    keep(SCORE_KEY, score);
    target.textContent = 'De la zero';
    drawScore();
  };
  $('score-close').onclick = () => $('score').close();
  $('score').onclick = event => { if (event.target === $('score')) $('score').close(); };

  // ---------- on their own phone everybody has their records ----------

  const RECORDS_KEY = 'alege-cocktailul-recorduri';
  const records = kept(RECORDS_KEY, {});

  // keeps the best result of the game that is open and says how this one was
  function record(value) {
    if (!own) return '';
    const { best, least } = GAMES[current], before = records[current];
    if (typeof before === 'number' && (least ? value >= before : value <= before)) return `Record: ${best(before)}`;
    records[current] = value;
    keep(RECORDS_KEY, records);
    $('games').querySelector(`[data-game="${current}"] .best`).textContent = `Record: ${best(value)}`;
    return typeof before === 'number' ? 'Record nou!' : '';
  }

  // ---------- drawings ----------

  // a slice of citrus with one segment for each name; the first one starts at 3 o'clock, where the pointer is
  function drawWheel(names, colors = ['#ff9a2e', '#f4596a', '#f9d94a', '#8ccf4d'], rind = '#f28a1c', pith = '#fff1d6') {
    const count = names.length, half = Math.PI / count;
    const at = (radius, angle) => `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
    const segments = names.map((name, i) => {
      const color = colors[i === count - 1 && i % 4 === 0 ? 2 : i % 4], middle = (2 * i + 1) * half;
      // the edges run parallel to the middle of the pith, so the gaps are even
      const shape = (gap, radius) => {
        const start = middle - half + Math.asin(gap / radius), end = middle + half - Math.asin(gap / radius);
        return `M${at(Math.min(gap / Math.sin(half), radius * 0.6), middle)}L${at(radius, start)}A${radius} ${radius} 0 0 1 ${at(radius, end)}Z`;
      };
      // as big as the length of the segment and its narrow end allow
      const size = Math.min(13, 113 / (name.length || 1), (496 / count - 6) / (1 + 3.5 * name.length / count));
      return `<path d="${shape(4, 82)}" fill="${color}" stroke="${color}" stroke-width="5" stroke-linejoin="round"/>` +
        `<path d="${shape(9, 76)}" fill="#fff" opacity=".2"/>` +
        (name && `<text x="79" text-anchor="end" dominant-baseline="central" font-size="${size.toFixed(1)}" transform="rotate(${(middle * 180 / Math.PI).toFixed(2)})">${safe(name)}</text>`);
    }).join('');
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="${rind}"/><circle r="92" fill="${pith}"/>${segments}</svg>`;
  }

  const LIME = drawWheel(Array(8).fill(''), Array(4).fill('#a4d65e'), '#5f9e2f', '#f1fbd8');
  const mallet = (color, shade, light) => `<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="50" fill="${shade}"/><circle r="46" fill="${color}"/><circle r="25" fill="${shade}"/><circle cy="-2" r="21" fill="${light}"/></svg>`;
  const HOCKEY = `<svg viewBox="0 0 110 90" aria-hidden="true"><path d="M70 12h20M78 26h24" stroke="#f3c5c9" stroke-width="4" stroke-linecap="round" opacity=".6"/><svg x="4" y="26" width="60" height="60">${mallet('#ff8a1f', '#d9650c', '#ffb055')}</svg><svg x="60" y="36" width="38" height="38">${LIME}</svg></svg>`;
  const PADDLE = '<svg viewBox="0 0 110 100" aria-hidden="true"><g transform="rotate(38 46 46)"><rect x="39" y="58" width="14" height="40" rx="6" fill="#c98a4b"/><circle cx="46" cy="36" r="31" fill="#d91c37"/><path d="M46 5a31 31 0 0 1 0 62c12-7 18-18 18-31S58 12 46 5z" fill="#a5122a"/><path d="M24 58h44l-8 9H32z" fill="#e3ab6d"/></g><circle cx="90" cy="70" r="11" fill="#fff6ec"/><path d="M90 59a11 11 0 0 1 0 22c5-3 7-6 7-11s-2-8-7-11z" fill="#f3c5c9"/></svg>';

  const PLATE = '<svg viewBox="0 0 140 26" aria-hidden="true"><path d="M2 9c0 9 30 15 68 15s68-6 68-15z" fill="#c98f98"/><ellipse cx="70" cy="9" rx="68" ry="8" fill="#fff6ec"/><ellipse cx="70" cy="8.5" rx="57" ry="5.4" fill="#f3c5c9"/></svg>';
  const SHAKER = '<svg viewBox="0 0 70 122" aria-hidden="true"><path d="M12 46h46l-6 66q-.8 8-8 8H26q-7.2 0-8-8z" fill="#d5dae2"/><path d="M45 46h13l-6 66q-.8 8-8 8h-6z" fill="#a4acba"/>' +
    '<path d="M10 45c0-12 7-20 14-25h22c7 5 14 13 14 25z" fill="#e8ebf0"/><path d="M44 20h2c7 5 14 13 14 25H47c0-10-1-18-3-25z" fill="#b7bfcb"/><rect x="23" y="2" width="24" height="20" rx="7" fill="#d5dae2"/><path d="M39 2h1a7 7 0 0 1 7 7v6a7 7 0 0 1-7 7h-1z" fill="#a4acba"/>' +
    '<rect x="8" y="43" width="54" height="6" rx="3" fill="#f7f9fb"/><path d="M21 58l4 48" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".8"/></svg>';
  const FALLING = `<svg viewBox="0 0 100 104" aria-hidden="true"><path d="M22 4v22M78 10v18M88 30v12" stroke="#f3c5c9" stroke-width="4" stroke-linecap="round" opacity=".5"/><svg x="25" y="8" width="50" height="72">${glass(1)}</svg><svg x="6" y="82" width="88" height="17">${PLATE}</svg></svg>`;
  const THROWN = `<svg viewBox="0 0 110 104" aria-hidden="true"><path d="M12 96c2-22 8-36 20-48" fill="none" stroke="#f3c5c9" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/><g transform="rotate(24 66 54)"><svg x="38" y="4" width="57" height="99">${SHAKER}</svg></g></svg>`;

  // a cherry with a burning stem
  const CHERRY = '<svg class="cherry" viewBox="0 0 120 130" aria-hidden="true"><path d="M60 52C62 32 74 20 94 16" fill="none" stroke="#7cc443" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="58" cy="86" r="38" fill="#d91c37"/><path d="M58 48c30 6 30 70 0 76a38 38 0 0 0 0-76z" fill="#a5122a"/><path d="M48 52c6 6 16 6 22 0" fill="none" stroke="#8c0f22" stroke-width="4" stroke-linecap="round"/>' +
    '<ellipse cx="40" cy="74" rx="7" ry="11" fill="#fff" opacity=".6" transform="rotate(28 40 74)"/>' +
    '<path class="spark" d="M96 2l3 9 9-3-5 8 8 5-9 2 1 9-7-6-7 6 1-9-9-2 8-5-5-8 9 3z" fill="#f5df8b"/></svg>';
  const RINGS = `<svg viewBox="0 0 100 86" aria-hidden="true">${[[27, 28, 0], [68, 24, 5], [46, 62, 3]].map(([x, y, color]) =>
    `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${colorOf(color)}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="12" fill="${colorOf(color)}"/>`).join('')}</svg>`;
  const STOPWATCH = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6v12M40 6h20M80 24l7-7" stroke="#f3c5c9" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="56" r="37" fill="#fff6ec"/><path d="M50 19a37 37 0 0 1 0 74c14-8 20-22 20-37s-6-29-20-37z" fill="#f3c5c9"/><circle cx="50" cy="56" r="37" fill="none" stroke="#a8475d" stroke-width="6"/><path d="M50 56V31" stroke="#d91c37" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="56" r="5" fill="#d91c37"/></svg>';

  const SLOTS = '<svg viewBox="0 0 110 90" aria-hidden="true"><path d="M98 52V24" stroke="#f3c5c9" stroke-width="5" stroke-linecap="round"/><circle cx="98" cy="20" r="8" fill="#d91c37"/><rect x="4" y="12" width="84" height="68" rx="10" fill="#f5df8b"/><path d="M4 66h84v4a10 10 0 0 1-10 10H14A10 10 0 0 1 4 70z" fill="#d9ab3e"/>' +
    '<g fill="#3b0715"><rect x="12" y="24" width="21" height="34" rx="3"/><rect x="36" y="24" width="21" height="34" rx="3"/><rect x="60" y="24" width="21" height="34" rx="3"/></g><circle cx="22.5" cy="41" r="7" fill="#7cc443"/><circle cx="46.5" cy="41" r="7" fill="#7cc443"/><circle cx="70.5" cy="41" r="7" fill="#ff9a2e"/></svg>';
  const DIE = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-14 50 50)"><rect x="16" y="16" width="68" height="68" rx="14" fill="#fff6ec"/><path d="M68 16h2a14 14 0 0 1 14 14v40a14 14 0 0 1-14 14h-2z" fill="#f3c5c9"/><circle cx="50" cy="50" r="10" fill="#d91c37"/></g></svg>';
  const BOLT = '<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M52 4 12 56h22l-8 40 42-56H44z" fill="#f5df8b"/><path d="M34 56h10l14-16h10L26 96z" fill="#d9ab3e"/></svg>';
  const STICKS = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M16 82 74 18M84 82 26 18" stroke="#f5df8b" stroke-width="5" stroke-linecap="round"/><circle cx="72" cy="20" r="13" fill="#d91c37"/><circle cx="68" cy="16" r="3.5" fill="#fff" opacity=".8"/><circle cx="28" cy="20" r="13" fill="#7cc443"/><circle cx="28" cy="20" r="9.5" fill="#e6f7c4"/><path d="M28 11v18M20 15.5l16 9M20 24.5l16-9" stroke="#7cc443" stroke-width="2"/></svg>';

  // ---------- one window for all the games ----------

  let timer, beat, frame, awake, listener, rounds = 0, current;

  // buttons: [label, what it does, main or not]. The first one is always main
  function show(html, ...buttons) {
    $('stage').innerHTML = html;
    $('actions').replaceChildren(...buttons.map(([label, action, main], i) => {
      const button = document.createElement('button');
      button.className = main || !i ? 'pill main' : 'pill';
      button.textContent = label;
      button.onclick = action;
      return button;
    }));
    $('actions').querySelector('button')?.focus();
  }
  function stop() {
    clearTimeout(timer);
    clearInterval(beat);
    cancelAnimationFrame(frame);
    removeEventListener('devicemotion', listener);
    awake?.release();
    awake = document.onkeydown = document.onkeyup = null;
  }
  // so the phone doesn't lock in the middle of a game nobody touches
  async function stayAwake() {
    try { awake = await navigator.wakeLock.request('screen'); } catch {}
  }

  // every now and then the next round is a glass of water
  function next(play) {
    rounds += 1;
    if (rounds % WATER_EVERY) { play(); return; }
    show(`<img src="gif/${encodeURIComponent(waterPicture())}" alt=""><p class="big">Rundă de apă</p><p class="task">${own ? 'Bei un pahar.' : 'Toată lumea bea un pahar.'}</p>`, ['Gata', () => GAMES[current].start()]);
    $('stage').querySelector('img').onerror = event => event.target.remove();
  }
  function needPlayers() {
    show('<p class="say">Adaugă cel puțin două nume.</p>', ['Adaugă', () => { $('game').close(); $('name').focus(); }]);
  }

  // ---------- the games ----------

  const category = deck(BOMB), waterPicture = deck(WATER);

  // ----- Ruleta

  let angle;
  function wheel() {
    if (players.length < 2) { needPlayers(); return; }
    angle = 0;
    show(`<div class="wheel">${drawWheel(players)}<i></i></div><div class="result"></div>`, ['Învârte', () => next(spin)]);
  }
  function spin() {
    const winner = Math.floor(Math.random() * players.length), slice = 360 / players.length, length = calm() ? 0 : 4.6;
    const target = -(winner + 0.5 + (Math.random() - 0.5) * 0.8) * slice; // somewhere in the winner's segment, not on the edge
    angle += 360 * 5 + ((target - angle) % 360 + 360) % 360;
    const wheel = $('stage').querySelector('.wheel svg'), result = $('stage').querySelector('.result'), button = $('actions').firstChild;
    wheel.style.transition = `transform ${length}s cubic-bezier(0.12, 0.7, 0.1, 1)`;
    wheel.style.transform = `rotate(${angle}deg)`;
    result.replaceChildren();
    $('game').scrollTop = 0;
    button.disabled = true;
    timer = setTimeout(() => {
      const name = players[winner], others = players.filter(other => other !== name), other = pick(others), [task, who] = pick(WHEEL);
      const text = task.replace('{other}', () => other).replace('{shot}', () => offer(SHOTS)?.name || 'la alegere');
      result.innerHTML = `<p class="big">${safe(name)}</p><p class="task">${safe(text)}</p>`;
      if (who === 'me') drinks([name]);
      if (who === 'both') drinks([name, other], `${name} și ${other} beau o gură`);
      if (who === 'rest') drinks(others, `Toată lumea bea, în afară de ${name}`);
      if (who === 'all') drinks(players, 'Toată lumea bea');
      if (who === 'shot') drinks([name], `${name} bea un shot`, 'shots');
      if (who === 'ask') askWho(others);
      button.disabled = false;
      button.focus();
      navigator.vibrate?.(60);
    }, length * 1000 + 100);
  }

  // The next four are also played in a challenge: names are the two in it, lost() is what happens to the loser.
  // Without them everybody plays and the loser takes a sip
  const askLoser = (name, lost) => [`Ce bea ${name}?`, () => lost(name)];

  // ----- Cursa

  function race(names = players, lost) {
    if (names.length < 2) { needPlayers(); return; }
    show(`<ol class="race" style="--count: ${names.length}">${names.map((name, i) => `<li><span>${safe(name)}</span><div>${glass(i)}</div></li>`).join('')}</ol><div class="result"></div>`,
      ['Start', lost ? run : () => next(run)]);

    function run() {
      race(names, lost); // back to the start
      const lanes = [...$('stage').querySelectorAll('.race li')], button = $('actions').firstChild;
      const spots = names.map(() => 0), speeds = names.map(() => 0), arrived = [];
      let untilChange = 0;
      button.disabled = true;

      // true when only one is still on the way
      const move = passed => {
        untilChange -= passed;
        if (untilChange <= 0) { // everybody speeds up or slows down, the ones behind a bit more
          untilChange = 0.35;
          const middle = spots.reduce((sum, spot) => sum + spot, 0) / spots.length;
          speeds.forEach((speed, i) => { speeds[i] = (0.05 + Math.random() * 0.13) * (1 + (middle - spots[i]) * 1.5); });
        }
        spots.forEach((spot, i) => {
          if (spot === 1) return;
          spots[i] = Math.min(1, spot + speeds[i] * passed);
          if (spots[i] === 1) arrived.push(i);
        });
        return arrived.length >= names.length - 1;
      };
      const finish = () => {
        const last = spots.findIndex((spot, i) => !arrived.includes(i)), loser = last < 0 ? arrived.pop() : last;
        const [label, action] = lost ? askLoser(names[loser], lost) : ['Încă o cursă', () => next(run)];
        lanes[loser].className = 'last';
        $('stage').querySelector('.result').innerHTML = `<p class="big">${safe(names[loser])}</p>` +
          (lost ? '' : `<p class="task">bea o gură${names.length > 2 ? `. ${safe(names[arrived[0]])} a câștigat și alege cine mai bea.` : ''}</p>`);
        button.disabled = false;
        button.textContent = label;
        button.onclick = action;
        if (!lost) { drinks([names[loser]]); if (names.length > 2) askWho(names.filter((name, i) => i !== arrived[0])); }
        navigator.vibrate?.(60);
      };
      const draw = () => lanes.forEach((lane, i) => lane.style.setProperty('--at', spots[i].toFixed(4)));

      if (calm()) { while (!move(0.05)); draw(); finish(); return; }
      let before = performance.now();
      frame = requestAnimationFrame(function step(now) {
        const over = move(Math.min(now - before, 50) / 1000);
        before = now;
        draw();
        if (over) finish(); else frame = requestAnimationFrame(step);
      });
    }
  }

  // ----- Deathroll, as in World of Warcraft: everybody rolls up to the number before, until somebody gets 1

  function deathroll(names = shuffle(players), lost) {
    if (!lost && !named()) { rollAlone(); return; }
    const rolls = [];
    let most = DEATHROLL_FROM, turn = 0;
    const draw = (number, ...buttons) => show(`<p class="big">${safe(names[turn])}</p><p class="clock">${number}</p><ol class="rolls">${rolls.slice(-4).map(roll => `<li>${safe(roll)}</li>`).join('')}</ol>`, ...buttons);
    const ready = () => draw(most, [`/roll ${most}`, roll]);
    const roll = () => {
      const result = 1 + Math.floor(Math.random() * most), number = $('stage').querySelector('.clock');
      $('actions').firstChild.disabled = true;
      if (!calm()) beat = setInterval(() => { number.textContent = 1 + Math.floor(Math.random() * most); }, 60);
      timer = setTimeout(() => {
        const name = names[turn];
        stop();
        rolls.push(`${name} rolls ${result} (1-${most})`);
        if (result === 1) {
          draw(1, lost ? askLoser(name, lost) : ['Încă o dată', () => next(deathroll)]);
          $('stage').querySelector('.clock').classList.add('dead');
          if (!lost) { $('stage').querySelector('.rolls').insertAdjacentHTML('beforebegin', '<p class="task">bea o gură</p>'); drinks([name]); }
          navigator.vibrate?.([200, 60, 200]);
          return;
        }
        draw(result);
        timer = setTimeout(() => { most = result; turn = (turn + 1) % names.length; ready(); }, 1300);
      }, calm() ? 0 : 800);
    };
    ready();
  }

  // without names: the number stays there for the next one, or is typed in from the other phone
  function rollAlone() {
    const rolls = [];
    show(`<input class="clock" value="${DEATHROLL_FROM}" inputmode="numeric" enterkeyhint="go" maxlength="5" autocomplete="off" aria-label="Până la"><p class="task">&nbsp;</p><ol class="rolls"></ol>`, ['', roll]);
    const [number, text, list] = $('stage').children, button = $('actions').firstChild;
    const ready = () => {
      number.value = number.value.replace(/\D/g, '');
      button.disabled = number.value < 2;
      button.textContent = `/roll ${+number.value || ''}`;
    };
    number.oninput = ready;
    number.onfocus = () => number.select();
    number.onkeydown = ({ key }) => { if (key === 'Enter' && !button.disabled && !number.readOnly) roll(); };
    ready();

    function roll() {
      const most = +number.value, any = () => 1 + Math.floor(Math.random() * most), result = any();
      number.blur();
      number.readOnly = button.disabled = true;
      if (!calm()) beat = setInterval(() => { number.value = any(); }, 60);
      timer = setTimeout(() => {
        stop();
        number.value = result;
        rolls.push(`${result} (1-${most})`);
        list.innerHTML = rolls.slice(-4).map(line => `<li>${line}</li>`).join('');
        if (result > 1) { number.readOnly = false; ready(); button.focus(); return; }
        number.classList.add('dead');
        text.textContent = 'Bei o gură';
        cheer('Bei o gură');
        button.disabled = false;
        button.textContent = 'Încă o dată';
        button.onclick = () => next(deathroll);
        navigator.vibrate?.([200, 60, 200]);
      }, calm() ? 0 : 800);
    }
  }

  // ----- Bomba

  let audio;
  function bomb() {
    stop();
    show(`<p class="say">${category()}</p>${CHERRY}`, ['Aprinde', light], ['Altă categorie', bomb]);
  }
  function light() {
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
    const [least, most] = BOMB_SECONDS, life = (least + Math.random() * (most - least)) * 1000, lit = Date.now();
    const cherry = $('stage').querySelector('.cherry');
    $('actions').replaceChildren();
    cherry.classList.add('lit');
    stayAwake();
    beat = setInterval(() => cherry.style.setProperty('--shake', `${(0.7 - 0.55 * ((Date.now() - lit) / life) ** 2).toFixed(2)}s`), 1000);
    timer = setTimeout(() => {
      stop();
      boom();
      navigator.vibrate?.([250, 80, 450]);
      show('<p class="boom">BUM!</p><p class="task">Cine ține telefonul bea o gură.</p>', ['Încă o dată', () => next(bomb)]);
      if (named()) askWho(players); else cheer();
    }, life);
  }
  // a short burst of noise that fades out
  function boom() {
    if (!audio) return;
    const length = audio.sampleRate, buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    const noise = audio.createBufferSource(), low = audio.createBiquadFilter();
    noise.buffer = buffer;
    low.type = 'lowpass';
    low.frequency.value = 900;
    noise.connect(low).connect(audio.destination);
    noise.start();
  }

  // ----- Nu vărsa: the glass from above, filled to the brim more and more. The drink runs to the lower side

  const DRINK = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#1f9fe6"/><circle cx="50" cy="50" r="46" fill="none" stroke="#74cdfa" stroke-width="3" opacity=".8"/>' +
    '<g fill="#fff" opacity=".4"><rect x="20" y="38" width="25" height="25" rx="4" transform="rotate(-16 32 50)"/><rect x="47" y="57" width="23" height="23" rx="4" transform="rotate(20 58 68)"/></g>' +
    '<circle cx="62" cy="33" r="16" fill="#7cc443"/><circle cx="62" cy="33" r="13" fill="#e6f7c4"/><path d="M62 21v24M51.6 27l20.8 12M51.6 39l20.8-12" stroke="#7cc443" stroke-width="2.5"/></svg>';
  function tray() {
    show(`<div class="tray"><i>${DRINK}</i></div><p class="task">&nbsp;</p>`, ['Umple paharul', pour]);
  }
  async function pour() {
    const drink = $('stage').querySelector('.tray i'), text = $('stage').querySelector('.task'), SMALLEST = 0.7, FULLEST = 0.93, FULL_AFTER = 60;
    let x = 0, y = 0, level = SMALLEST, flatSince = 0, begin = 0;
    $('actions').replaceChildren();
    // iPhones ask first
    try { if (await DeviceMotionEvent.requestPermission?.() === 'denied') throw 0; } catch { noSensor(); return; }
    if (!$('game').open) return;

    listener = ({ accelerationIncludingGravity: pull }) => {
      if (!pull || pull.z === null) return;
      clearTimeout(timer);
      const now = performance.now(), up = Math.sign(pull.z) || 1, turn = (screen.orientation?.angle || 0) * Math.PI / 180; // iPhones and Androids have opposite signs
      const right = -pull.x * up / 9.81, top = -pull.y * up / 9.81;
      x += (right * Math.cos(turn) - top * Math.sin(turn) - x) * 0.25;
      y += (right * Math.sin(turn) + top * Math.cos(turn) - y) * 0.25;
      const lean = Math.hypot(x, y); // 0 is flat, 1 is on its side
      if (!begin) {
        if (lean > 0.1) flatSince = 0; else flatSince ||= now;
        if (flatSince && now - flatSince > 1000) { begin = now; text.textContent = own ? 'Plimbă-te cu el!' : 'Dă-l mai departe!'; navigator.vibrate?.(60); }
      } else {
        level = Math.min(FULLEST, SMALLEST + (FULLEST - SMALLEST) * (now - begin) / 1000 / FULL_AFTER);
        if (level + lean * 0.9 > 1) { spill(Math.floor((now - begin) / 1000)); return; }
      }
      const reach = Math.min(1, (1 - level) / 0.9 / (lean || 1)) * 45; // before it starts, it stops at the edge
      drink.style.transform = `translate(${(x * reach / level).toFixed(1)}%, ${(-y * reach / level).toFixed(1)}%)`;
      drink.style.setProperty('--level', level.toFixed(3));
    };
    text.textContent = 'Ține telefonul culcat, ca pe o tavă.';
    timer = setTimeout(noSensor, 1500);
    addEventListener('devicemotion', listener);
    stayAwake();
  }
  function noSensor() { stop(); show('<p class="say">Merge doar pe telefon.</p>'); }
  function spill(time) {
    stop();
    navigator.vibrate?.([200, 60, 200]);
    show(`<p class="boom splash">Pleosc!</p><p class="task">${own ? `Ai rezistat ${time} s.` : `Cine ține telefonul bea o gură.<br>A rezistat ${time} s.`}</p><p class="best">${record(time)}</p>`, ['Umple iar', () => next(tray)]);
    if (named()) askWho(players); else if (!own) cheer();
  }

  // ----- Degete

  function fingers() {
    if (navigator.maxTouchPoints < 2) { noSensor(); return; }
    show('<div class="touch"><p class="say">Puneți toți câte un deget</p></div>');
    const area = $('stage').firstChild, down = new Map(), colors = deck(GLASSES.map((glass, i) => colorOf(i)));
    let chosen = false;
    const place = (ring, { clientX, clientY }) => {
      const { left, top } = area.getBoundingClientRect();
      ring.style.left = clientX - left + 'px';
      ring.style.top = clientY - top + 'px';
    };
    const choose = () => {
      const winner = pick([...down.keys()]);
      chosen = true;
      area.classList.add(down.get(winner).offsetTop > area.clientHeight / 2 ? 'above' : 'below'); // the text, away from the finger
      down.forEach((ring, id) => ring.classList.add(id === winner ? 'chosen' : 'out'));
      area.firstChild.textContent = 'Bei o gură!';
      navigator.vibrate?.(200);
    };
    // starts again whenever a finger comes or goes
    const wait = () => {
      clearTimeout(timer);
      area.classList.toggle('busy', down.size > 0);
      if (down.size > 1) timer = setTimeout(choose, 2500);
    };
    area.onpointerdown = event => {
      if (chosen) return;
      const ring = document.createElement('i');
      ring.style.setProperty('--color', colors());
      place(ring, event);
      area.append(ring);
      down.set(event.pointerId, ring);
      wait();
    };
    area.onpointermove = event => { if (down.has(event.pointerId)) place(down.get(event.pointerId), event); };
    area.onpointerup = area.onpointercancel = event => {
      if (!down.has(event.pointerId)) return;
      const ring = down.get(event.pointerId);
      down.delete(event.pointerId);
      if (!chosen) { ring.remove(); wait(); }
      else if (!down.size) { cheer('', 200); timer = setTimeout(() => next(fingers), 1500); }
    };
  }

  // ----- Duel

  function duel(names = shuffle(players), lost) {
    const desk = navigator.maxTouchPoints < 2, keys = desk ? ['A', 'L'] : ['', ''], sentence = lost ? 'Ai pierdut' : 'Bei o gură';
    show(`<div class="duel${desk ? ' desk' : ''}">${[0, 1].map(i => `<button data-side="${i}"><b>${safe(names[1] ? names[i] : '')}</b><span>${keys[i] || '&nbsp;'}</span></button>`).join('')}<button class="pill main">Start</button></div>`);
    const area = $('stage').firstChild, sides = [...area.querySelectorAll('[data-side]')], start = area.lastChild;
    const say = (text, other = text) => sides.forEach((side, i) => { side.lastChild.textContent = i ? other : text; });
    let state = 'ready', lit;
    const over = (loser, winnerSays) => {
      state = 'over';
      clearTimeout(timer);
      area.classList.remove('go');
      sides[loser].className = 'lost';
      say(...(loser ? [winnerSays, sentence] : [sentence, winnerSays]));
      if (!lost && named()) drinks([names[loser]]); else if (!lost) cheer();
      start.hidden = false;
      [start.textContent, start.onclick] = lost ? ['Ce bea?', () => lost(names[loser])] : ['Alt duel', () => next(duel)];
      navigator.vibrate?.(60);
    };
    const press = side => {
      if (state === 'wait') over(side, 'S-a grăbit');
      else if (state === 'go') over(1 - side, `${seconds((performance.now() - lit) / 1000)} s`);
    };
    start.onclick = () => {
      state = 'wait';
      start.hidden = true;
      say('Așteaptă…');
      timer = setTimeout(() => { state = 'go'; lit = performance.now(); area.classList.add('go'); say('ACUM!'); }, 1800 + Math.random() * 4200);
    };
    sides.forEach((side, i) => { side.onpointerdown = () => press(i); });
    document.onkeydown = ({ key }) => { const side = ['a', 'l'].indexOf(key.toLowerCase()); if (side >= 0) press(side); };
  }

  // ----- Air hockey and Ping-pong: two halves as in the duel, with a finger on each one.
  // On their own phone, Air hockey is against the phone and Ping-pong against the wall

  const KEYS = { a: [0, -1, 0], d: [0, 1, 0], w: [0, 0, -1], s: [0, 0, 1], arrowleft: [1, -1, 0], arrowright: [1, 1, 0], arrowup: [1, 0, -1], arrowdown: [1, 0, 1] };
  const hockey = (names, lost) => table(true, names, lost), pingPong = (names, lost) => table(false, names, lost);

  function table(isHockey, names = shuffle(players), lost) {
    const robot = own && isHockey, alone = own && !isHockey, desk = navigator.maxTouchPoints < 2, sides = alone ? [1] : [0, 1]; // 0 is at the top
    const hints = !desk ? [] : [robot ? '' : isHockey ? 'W A S D' : 'A D', isHockey ? '← ↑ ↓ →' : '← →'], labels = robot ? ['Telefonul', 'Tu'] : !alone && names[1] ? names : [];
    show(`<div class="duel full rink${isHockey ? ' hockey' : ''}${alone ? ' one' : ''}${desk ? ' desk' : ''}">` +
      sides.map(side => `<div data-side="${side}"><b>${safe(labels[side] || '') || '&nbsp;'}</b><span>${hints[side] || '&nbsp;'}</span></div>`).join('') +
      `<i class="ring"></i><i class="puck">${isHockey ? LIME : ''}</i>${sides.map(side => `<i class="bat">${isHockey ? mallet(...(side ? ['#ff8a1f', '#d9650c', '#ffb055'] : ['#1f9fe6', '#1179bd', '#74cdfa'])) : ''}</i>`).join('')}` +
      '<button class="quit" aria-label="Închide">×</button><button class="pill main">Start</button></div>');

    const area = $('stage').firstChild, start = area.querySelector('.main'), held = new Set(); // keys
    const bats = sides.map((side, i) => ({ side, half: area.children[i], el: area.querySelectorAll('.bat')[i], points: 0, finger: null }));
    const puck = { el: area.querySelector('.puck') }, mine = own && bats[bats.length - 1];
    let width, height, big, small, goal, round, hits = 0, playing = false, moving = false, before;

    // the sizes follow the screen: half of a bat, half of the puck, half of the goal, the round corners
    const measure = () => {
      width = area.clientWidth;
      height = area.clientHeight;
      const unit = Math.min(width, height * 0.62);
      [big, small, goal, round] = isHockey ? [0.105, 0.06, 0.23, 0.18].map(size => size * unit) : [unit * 0.15, unit * 0.03, 0, 0];
      Object.entries({ big, small, goal, round }).forEach(([name, size]) => area.style.setProperty(`--${name}`, `${size.toFixed(1)}px`));
    };
    const line = side => height * (side ? 0.86 : 0.14); // where the bats wait, and where they stay in Ping-pong
    const pace = () => height * (alone ? 0.95 + hits * 0.045 : Math.min(2.2, 0.75 + hits * 0.05)); // faster with every hit

    start.onclick = () => {
      playing = true;
      start.hidden = true;
      area.classList.add('on'); // fills the window
      measure();
      bats.forEach(bat => {
        Object.assign(bat, { x: width / 2, y: line(bat.side), vx: 0, vy: 0, to: [width / 2, line(bat.side)] });
        bat.half.lastChild.textContent = 0;
      });
      serve(alone ? 0 : pick(sides));
      before = performance.now();
      frame = requestAnimationFrame(step);
    };
    // it waits a little, then it goes towards one side. In Air hockey it lies there, in front of the player
    function serve(side) {
      const sign = side ? 1 : -1, tilt = (Math.random() - 0.5) * 0.9;
      moving = false;
      Object.assign(puck, { x: width / 2, y: height / 2 + (isHockey ? sign * small * 2.5 : 0), vx: 0, vy: 0, inGoal: false, restX: 0, restY: 0, rest: 0 });
      timer = setTimeout(() => {
        moving = true;
        if (!isHockey) Object.assign(puck, { vx: Math.sin(tilt) * pace(), vy: sign * Math.cos(tilt) * pace() });
      }, 900);
    }

    function step(now) {
      const passed = clamp((now - before) / 1000, 0.001, 0.034);
      before = now;
      if (area.clientWidth !== width || area.clientHeight !== height) { // turned around, or the browser hid its bar
        const [x, y] = [width, height];
        measure();
        [puck, ...bats].forEach(thing => { thing.x *= width / x; thing.y *= height / y; });
        bats.forEach(bat => { bat.to = [bat.x, bat.y]; });
      }
      bats.forEach(aim);
      for (let i = 0; i < 6; i++) move(passed / 6);
      [puck, ...bats].forEach(({ el, x, y }) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; });
      if (playing) frame = requestAnimationFrame(step);
    }
    // the speed that takes a bat under its finger by the next frame, up to a limit
    function aim(bat) {
      const thinks = robot && bat !== mine, keys = thinks ? [] : [...held].map(key => KEYS[key]).filter(([side]) => own || side === bat.side);
      if (thinks) bat.to = think(bat);
      if (keys.length) bat.to = [bat.x, bat.y].map((at, i) => at + keys.reduce((sum, key) => sum + key[i + 1], 0) * height * 0.025);
      const middle = height / 2, [top, bottom] = !isHockey ? [line(bat.side), line(bat.side)] : bat.side ? [middle + big, height - big] : [big, middle - big];
      const vx = (clamp(bat.to[0], big, width - big) - bat.x) * 60, vy = (clamp(bat.to[1], top, bottom) - bat.y) * 60;
      const most = thinks ? clamp(0.3 + (mine.points - bat.points) * 0.1, 0.12, 0.7) : 3; // the phone plays better when you lead
      const limit = Math.min(1, most * height / (Math.hypot(vx, vy) || 1));
      bat.vx = vx * limit;
      bat.vy = vy * limit;
    }
    // the phone goes for the puck when it can, otherwise it guards the goal
    function think(bat) {
      const slow = Math.hypot(puck.vx, puck.vy) < height * 0.25, comes = puck.y > bat.y && puck.vy < height * 0.35;
      return moving && puck.y < height / 2 && (slow || comes) ? [puck.x, puck.y] : [width / 2 + (puck.x - width / 2) * 0.55, line(0)];
    }
    function move(time) {
      const last = puck.y;
      bats.forEach(bat => { bat.x += bat.vx * time; bat.y += bat.vy * time; });
      if (!moving) return;
      puck.x += puck.vx * time;
      puck.y += puck.vy * time;
      if (isHockey) slide(time); else bounce(last);
    }

    function slide(time) {
      bats.forEach(bat => { // a bat pushes it away
        const x = puck.x - bat.x, y = puck.y - bat.y, far = Math.hypot(x, y) || 1;
        if (far >= big + small) return;
        const hit = ((puck.vx - bat.vx) * x + (puck.vy - bat.vy) * y) / far;
        puck.x = bat.x + x / far * (big + small);
        puck.y = bat.y + y / far * (big + small);
        if (hit < 0) { puck.vx -= 1.7 * hit * x / far; puck.vy -= 1.7 * hit * y / far; }
      });
      const slower = (1 - 0.35 * time) * Math.min(1, 1.45 * height / (Math.hypot(puck.vx, puck.vy) || 1));
      puck.vx *= slower;
      puck.vy *= slower;
      sideWalls(0.9);

      // stuck for a few seconds: back in front of the player who has it
      if (Math.hypot(puck.x - puck.restX, puck.y - puck.restY) > small) Object.assign(puck, { restX: puck.x, restY: puck.y, rest: 0 });
      puck.rest += time;
      if (puck.rest > 4) { serve(puck.y < height / 2 ? 0 : 1); return; }

      // the corners are round, so it slides out of them
      const x = puck.x - clamp(puck.x, round, width - round), y = puck.y - clamp(puck.y, round, height - round), far = Math.hypot(x, y);
      if (x && y && far > round - small) {
        const hit = (puck.vx * x + puck.vy * y) / far, back = 1 - (round - small) / far;
        puck.x -= x * back;
        puck.y -= y * back;
        if (hit > 0) { puck.vx -= 1.9 * hit * x / far; puck.vy -= 1.9 * hit * y / far; }
        return;
      }
      if (puck.y > small && puck.y < height - small) { puck.inGoal = false; return; }
      const off = puck.x - width / 2, room = goal - small * 0.6;
      if (Math.abs(off) <= room) puck.inGoal = true;
      else if (puck.inGoal) { puck.x = width / 2 + Math.sign(off) * room; puck.vx = -Math.sign(off) * Math.abs(puck.vx) * 0.9; }
      else { puck.vy = Math.abs(puck.vy) * (puck.y > small ? -0.9 : 0.9); puck.y = clamp(puck.y, small, height - small); }
      if (puck.y < 0 || puck.y > height) point(puck.y < 0 ? 1 : 0);
    }
    function bounce(last) {
      sideWalls(1);
      if (alone && puck.y < small) { puck.y = small; puck.vy = Math.abs(puck.vy); }
      bats.forEach(bat => {
        const sign = bat.side ? 1 : -1, edge = bat.y - sign * (small + 8); // half of a bat is 8px thick
        if (puck.vy * sign <= 0 || (last - edge) * sign > 0 || (puck.y - edge) * sign < 0 || Math.abs(puck.x - bat.x) > big + small) return;
        const angle = clamp((puck.x - bat.x) / big, -1, 1) * 1.05; // the further from the middle, the more to the side
        hits += 1;
        Object.assign(puck, { y: edge, vx: Math.sin(angle) * pace(), vy: -sign * Math.cos(angle) * pace() });
        if (alone) bat.half.lastChild.textContent = hits;
      });
      if (puck.y < -small || puck.y > height + small) point(puck.y < 0 ? 1 : 0);
    }
    function sideWalls(speed) {
      if (puck.x > small && puck.x < width - small) return;
      puck.vx = Math.abs(puck.vx) * (puck.x > small ? -speed : speed);
      puck.x = clamp(puck.x, small, width - small);
    }

    function point(side) {
      moving = false;
      navigator.vibrate?.(80);
      if (alone) { over(bats[0], plural(hits, 'lovitură', 'lovituri'), record(hits)); return; }
      const winner = bats[side], loser = bats[1 - side];
      winner.points += 1;
      winner.half.lastChild.textContent = winner.points;
      winner.half.animate?.([{ background: '#f5df8b' }, {}], 500);
      hits = 0;
      if (winner.points < GOALS) { serve(1 - side); return; }
      winner.half.lastChild.textContent = `${winner.points}–${loser.points}`;
      loser.half.className = 'lost';
      if (own) { if (loser === mine) cheer('Bei o gură'); }
      else if (!lost) { if (named()) drinks([names[loser.side]]); else cheer(); }
      if (robot && winner === mine) winner.half.firstChild.textContent = 'Alegi cine bea';
      over(loser, robot && winner === mine ? 'A pierdut' : lost ? 'Ai pierdut' : 'Bei o gură');
    }
    function over(loser, text, above) {
      playing = false;
      stop();
      area.classList.remove('on');
      loser.half.lastChild.textContent = text;
      if (above) loser.half.firstChild.textContent = above;
      [start.textContent, start.onclick] = lost ? ['Ce bea?', () => lost(names[loser.side])] : [own ? 'Încă o dată' : 'Alt meci', () => next(isHockey ? hockey : pingPong)];
      timer = setTimeout(() => { start.hidden = false; }, 700); // not under a finger that is still playing
    }

    const spot = ({ clientX, clientY }) => { const { left, top } = area.getBoundingClientRect(); return [clientX - left, clientY - top]; };
    const batOf = ({ pointerId }) => bats.find(bat => bat.finger === pointerId);
    area.onpointerdown = event => {
      if (!playing || event.target.closest('button')) return;
      const to = spot(event), bat = mine || bats[to[1] < height / 2 ? 0 : 1];
      if (bat.finger !== null) return;
      Object.assign(bat, { finger: event.pointerId, to });
      if (event.pointerType === 'mouse') area.setPointerCapture(event.pointerId);
    };
    area.onpointermove = event => {
      const bat = batOf(event) || (event.pointerType === 'mouse' && mine);
      if (bat) bat.to = spot(event);
    };
    area.onpointerup = area.onpointercancel = event => { const bat = batOf(event); if (bat) bat.finger = null; };
    area.querySelector('.quit').onclick = () => $('game').close();
    document.onkeydown = event => { const key = event.key.toLowerCase(); if (playing && KEYS[key]) { event.preventDefault(); held.add(key); } };
    document.onkeyup = event => held.delete(event.key.toLowerCase());
  }

  // ----- Reflexe: the duel for one, each on their own phone

  function reflexes() {
    show('<div class="duel one"><button data-side="1"><b>&nbsp;</b><span>&nbsp;</span></button><button class="pill main">Start</button></div>');
    const area = $('stage').firstChild, [side, start] = area.children;
    const say = (text, above = '\u00a0') => { side.firstChild.textContent = above; side.lastChild.textContent = text; };
    let state = 'ready', lit;
    const over = () => {
      state = 'over';
      clearTimeout(timer);
      area.classList.remove('go');
      start.textContent = 'Încă o dată';
      start.onclick = () => next(reflexes);
      timer = setTimeout(() => { start.hidden = false; }, 700); // not under a finger that taps twice
    };
    start.onclick = () => {
      state = 'wait';
      start.hidden = true;
      say('Așteaptă…');
      timer = setTimeout(() => { state = 'go'; lit = performance.now(); area.classList.add('go'); say('ACUM!'); }, 1800 + Math.random() * 4200);
    };
    const press = () => {
      if (state === 'go') { const time = Math.round((performance.now() - lit) / 10) / 100; say(`${seconds(time)} s`, record(time) || undefined); over(); }
      else if (state === 'wait') { side.className = 'lost'; say('Bei o gură', 'Te-ai grăbit'); navigator.vibrate?.(200); over(); cheer('Bei o gură'); }
    };
    side.onpointerdown = press;
    document.onkeydown = event => {
      if (event.key !== ' ' || (state !== 'wait' && state !== 'go')) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
  }

  // one after the other, then the list, and the last one drinks. play(name, then) gives then() the result and what to show,
  // write(result) is how it looks in the list, distance(result) how far it is from the best one
  function takeTurns(names, play, write, distance, game, lost) {
    const order = shuffle(names), results = [];
    const turn = () => {
      const name = order[results.length];
      play(name, (result, html) => {
        results.push({ name, result });
        const following = order[results.length];
        show(html, following ? [`Urmează ${following}`, turn] : ['Clasament', ranking]);
      });
    };
    const ranking = () => {
      results.sort((a, b) => distance(a.result) - distance(b.result));
      const worst = distance(results[results.length - 1].result), losers = results.filter(({ result }) => distance(result) === worst).map(({ name }) => name);
      const all = losers.length === names.length, last = losers.pop(), who = losers.length ? `${losers.join(', ')} și ${last}` : last, drink = losers.length ? 'beau' : 'bea';
      losers.push(last);
      show(`<ol class="ranking">${results.map(({ name, result }) => `<li><span>${safe(name)}</span><b>${write(result)}</b></li>`).join('')}</ol><p class="big">${all ? 'Egalitate!' : safe(who)}</p>` +
        (lost ? '' : `<p class="task">${all ? 'bea toată lumea' : `${drink} o gură`}</p>`),
        !lost ? ['Încă o rundă', () => next(game)] : all ? ['Încă o dată', () => game(names, lost)] : askLoser(who, lost));
      if (!lost) drinks(losers, all ? 'Toată lumea bea' : `${who} ${drink} o gură`);
    };
    turn();
  }

  // ----- Fix 10 secunde

  function tenSeconds(names = players, lost) {
    if (!lost && !named()) {
      stopwatch('', (time, face) => {
        const off = Math.round(Math.abs(time - 10) * 100) / 100;
        show(`${face}<p class="task">${off ? `${seconds(off)} s prea ${time > 10 ? 'târziu' : 'devreme'}` : 'Fix! Alegi cine bea.'}</p><p class="best">${record(off)}</p>`, ['Încă o dată', () => next(tenSeconds)]);
      });
      return;
    }
    takeTurns(names, (name, then) => stopwatch(`<p class="big">${safe(name)}</p>`, then), seconds, time => Math.abs(time - 10), tenSeconds, lost);
  }
  // Start, then Stop, then what comes after, with the seconds and the clock that shows them
  function stopwatch(above, then) {
    const face = time => `${above}<p class="clock">${time}</p>`;
    show(face('0,00'), ['Start', () => {
      const begin = performance.now(), passed = () => (performance.now() - begin) / 1000;
      const halt = () => { const time = passed(); stop(); then(time, face(seconds(time))); };
      show(face('0,00'), ['Stop', halt]);
      const clock = $('stage').querySelector('.clock');
      beat = setInterval(() => { // after three seconds they are on their own
        clock.textContent = passed() < 3 ? seconds(passed()) : '?';
        if (passed() > 30) halt();
      }, 50);
    }]);
  }

  // ----- Prinde băutura: they fall and you catch them with a tray. The ones that wobble are dittos: water that looks like a drink

  function catching(names = players, lost) {
    const rain = []; // the same for everybody in this round
    const result = (name, caught) => `${name && `<p class="big">${safe(name)}</p>`}<p class="clock">${caught}</p><p class="task">${caught === 1 ? 'băutură prinsă' : 'băuturi prinse'}</p>`;
    if (!lost && !named()) {
      fall('', rain, caught => show(`${result('', caught)}<p class="best">${record(caught)}</p>`, ['Încă o dată', () => next(catching)]));
      return;
    }
    takeTurns(names, (name, then) => fall(name, rain, caught => then(caught, result(name, caught))), String, caught => -caught, catching, lost);
  }

  function fall(name, rain, then) {
    show(`<div class="duel one full fall"><div data-side="1"><b>${safe(name) || '&nbsp;'}</b><span>&nbsp;</span></div><p class="lives"></p><i class="plate">${PLATE}</i>` +
      '<button class="quit" aria-label="Închide">×</button><button class="pill main">Start</button></div>');
    const area = $('stage').firstChild, [table, lives, plate, quit, start] = area.children, count = table.lastChild, held = new Set();
    let falling = [], width, height, size, half, line, at, to, caught = 0, mistakes = 0, sent = 0, passed = 0, nextAt = 0.3, before;

    const measure = () => {
      if (width === area.clientWidth && height === area.clientHeight) return;
      [width, height] = [area.clientWidth, area.clientHeight];
      size = clamp(Math.min(width, height) * 0.2, 54, 96); // of a glass
      half = clamp(width * 0.17, 54, 100); // of the tray
      line = height * 0.86; // where the tray is
      area.style.setProperty('--size', `${size}px`);
      area.style.setProperty('--half', `${half}px`);
    };
    const drawLives = () => { lives.textContent = '●'.repeat(MISTAKES - mistakes) + '○'.repeat(mistakes); };
    const say = (x, y, text, kind = '') => { // a word that floats away
      const word = document.createElement('em');
      word.className = kind;
      word.textContent = text;
      word.style.left = `${clamp(x, 50, width - 50)}px`;
      word.style.top = `${y}px`;
      area.append(word);
      setTimeout(() => word.remove(), 700);
    };
    const mistake = (x, y, text) => {
      mistakes += 1;
      drawLives();
      say(x, y, text, 'bad');
      table.animate?.([{ background: '#d91c37' }, {}], 350);
      navigator.vibrate?.(120);
    };
    const reveal = drop => { // it was water all along
      drop.el.innerHTML = waterGlass();
      drop.el.classList.add('gone');
      setTimeout(() => drop.el.remove(), 600);
    };

    // more and more often, faster and faster
    function send() {
      const drop = rain[sent] ||= { x: Math.random(), kind: Math.floor(Math.random() * GLASSES.length), ditto: sent > 2 && Math.random() < DITTOS, turn: (Math.random() - 0.5) * 24 };
      const el = document.createElement('i');
      el.className = 'drop';
      el.innerHTML = glass(drop.kind);
      area.append(el);
      falling.push({ ...drop, el, y: -0.12, speed: 1.1 / (0.25 + 2.3 * 0.976 ** sent) });
      nextAt = passed + 0.12 + 1.1 * 0.979 ** sent;
      sent += 1;
    }
    function step(now) {
      const time = clamp((now - before) / 1000, 0.001, 0.034);
      before = now;
      passed += time;
      measure();
      const push = (held.has('arrowright') || held.has('d')) - (held.has('arrowleft') || held.has('a'));
      if (push) to = at + push * width * 0.06;
      at += (clamp(to, half, width - half) - at) * Math.min(1, time * 30);
      plate.style.transform = `translate(${at.toFixed(1)}px, ${line.toFixed(1)}px)`;
      if (passed >= nextAt) send();

      falling = falling.filter(drop => {
        const foot = drop.y * height + size / 2, x = size * 0.4 + drop.x * (width - size * 0.8);
        drop.y += drop.speed * time;
        const y = drop.y * height, wave = drop.ditto ? Math.sin(passed * 14 + drop.turn) * 0.09 : 0;
        drop.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${drop.turn}deg) scale(${1 + wave}, ${1 - wave})`;
        const onTray = foot < line && y + size / 2 >= line && Math.abs(x - at) < half + size * 0.1;
        if (!onTray && y + size / 2 < height) return true;
        if (drop.ditto) reveal(drop); else drop.el.remove();
        if (onTray && drop.ditto) mistake(x, line - size * 1.6, 'Ditto!');
        else if (onTray) { caught += 1; count.textContent = caught; say(x, line - size, '+1'); navigator.vibrate?.(12); }
        else if (!drop.ditto) mistake(x, height - 50, 'Poc!');
        return false;
      });
      if (mistakes < MISTAKES) { frame = requestAnimationFrame(step); return; }
      timer = setTimeout(() => { stop(); then(caught); }, 900); // a moment to see what happened
    }

    start.onclick = () => {
      start.hidden = true;
      area.classList.add('on'); // fills the window
      measure();
      at = to = width / 2;
      count.textContent = 0;
      drawLives();
      before = performance.now();
      frame = requestAnimationFrame(step);
    };
    area.onpointerdown = area.onpointermove = ({ clientX }) => { to = clientX - area.getBoundingClientRect().left; };
    quit.onclick = () => $('game').close();
    document.onkeydown = ({ key }) => held.add(key.toLowerCase());
    document.onkeyup = ({ key }) => held.delete(key.toLowerCase());
  }

  // ----- Băutură sălbatică: a random drink from the menu walks on the bar, you catch it by throwing a shaker

  function wild() {
    const name = named(1) ? nextPlayer() : '', drink = offer(DRINKS.filter(drink => !drink.plain)) || offer(DRINKS) || pick(DRINKS), ditto = Math.random() < DITTOS;
    const again = [name && players.length > 1 ? 'Următorul' : 'Încă una', () => next(wild)];
    show(`<div class="duel one wild"><div data-side="1"></div><p class="lives"></p><p class="tag">${name && `<b>${safe(name)}</b>`}<strong>${drink.name}</strong><small>${drink.abv ? `cam ${drink.abv}% alcool` : 'fără alcool'}</small></p>` +
      `<i class="prey">${drawDrink(drink).replace('<svg', '<svg preserveAspectRatio="xMidYMax meet"')}</i><i class="shaker">${SHAKER}</i></div>`);
    const area = $('stage').firstChild, [, lives, tag, prey, shaker] = area.children, title = tag.querySelector('strong');
    const pace = [0.7, 0.9, 1.2, 1.5][drink.strength], side = Math.random() * 6; // the strong ones run faster
    let left = THROWS, state = 'free', passed = 0, width, height, size, x = 0, flight, from, before = performance.now();

    const drawLives = () => { lives.textContent = '●'.repeat(left) + '○'.repeat(THROWS - left); };
    const bar = () => height * 0.56, rest = () => height - 76; // where the drink walks, where the shaker waits
    const put = (el, x, y, more = '') => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${more}`; };
    const wait = (action, time) => { timer = setTimeout(action, calm() ? time / 2 : time); };

    function step(now) {
      const time = clamp((now - before) / 1000, 0.001, 0.034);
      before = now;
      passed += time;
      [width, height] = [area.clientWidth, area.clientHeight];
      size = clamp(Math.min(width, height * 0.8) * 0.36, 84, 170);
      area.style.setProperty('--size', `${size}px`);
      if (state !== 'caught' && state !== 'fled') {
        const wave = ditto && passed % 2.2 > 1.7 ? Math.sin(passed * 34) * 0.06 : 0; // look closely
        x = width * (0.5 + 0.3 * Math.sin(passed * pace + side) + 0.04 * Math.sin(passed * pace * 2.7));
        put(prey, x, bar() - Math.abs(Math.sin(passed * pace * 3.4)) * size * 0.08, `scale(${1 + wave}, ${1 - wave})`);
      }
      if (state === 'free') put(shaker, width / 2, rest() - Math.max(0, Math.sin(passed * 5)) ** 3 * 9); // it hops, so you know what to throw
      if (state === 'flying') {
        flight.time = Math.min(1, flight.time + time / 0.42);
        put(shaker, width / 2 + (flight.x - width / 2) * flight.time, rest() + (bar() - size * 0.45 - rest()) * flight.time - Math.sin(Math.PI * flight.time) * height * 0.07,
          `rotate(${(flight.x < width / 2 ? -1 : 1) * 360 * flight.time}deg) scale(${1 - 0.25 * flight.time})`);
        if (flight.time === 1) { if (Math.abs(flight.x - x) < size * 0.26 + 16) catchIt(); else miss(); }
      }
      frame = requestAnimationFrame(step);
    }
    function miss() {
      state = 'missed';
      left -= 1;
      drawLives();
      shaker.classList.add('gone');
      wait(() => { shaker.classList.remove('gone'); if (left) state = 'free'; else flee(); }, 450);
    }
    // it goes into the shaker, which shakes three times. The strong ones sometimes get out
    function catchIt() {
      const escapes = !ditto && Math.random() < [0, 0.1, 0.2, 0.3][drink.strength] ? 1 + Math.floor(Math.random() * 2) : 0;
      let shakes = 0;
      state = 'caught';
      prey.classList.add('gone');
      put(prey, x, bar() - size * 0.4, 'scale(0)');
      shaker.classList.add('lands');
      put(shaker, x, bar() - 34, 'scale(0.75)');
      const shake = () => {
        if (shakes === escapes && escapes) { getOut(); return; }
        if (shakes === 3) { if (ditto) { title.textContent = 'Hm?'; wait(finish, 800); } else finish(); return; }
        shakes += 1;
        if (!calm()) shaker.firstChild.animate?.(['0', '-16deg', '16deg', '-8deg', '0'].map(turn => ({ transform: `rotate(${turn})` })), 380);
        navigator.vibrate?.(40);
        wait(shake, 620);
      };
      wait(shake, 420);
    }
    function getOut() {
      left -= 1;
      drawLives();
      state = 'missed';
      prey.classList.remove('gone');
      shaker.classList.add('gone');
      title.textContent = 'A scăpat!';
      wait(() => { title.textContent = drink.name; shaker.classList.remove('gone', 'lands'); if (left) state = 'free'; else flee(); }, 900);
    }
    function flee() {
      state = 'fled';
      prey.classList.add('runs');
      put(prey, x < width / 2 ? -size : width + size, bar());
      wait(() => {
        stop();
        show(`${name && `<p class="big">${safe(name)}</p>`}<p class="say">${drink.name} a fugit!</p><p class="task">${name ? 'bea' : 'Bei'} o gură</p>`, again);
        if (name) drinks([name]); else cheer('Bei o gură');
      }, 700);
    }
    function finish() {
      stop();
      navigator.vibrate?.([60, 60, 160]);
      if (ditto) {
        show(`<img src="gif/${encodeURIComponent(waterPicture())}" alt=""><p class="big">Ditto!</p><p class="task">Părea ${drink.name}, dar e apă. ${name ? `${safe(name)} bea` : 'Bei'} un pahar.</p>`, again);
        $('stage').querySelector('img').onerror = event => event.target.remove();
        return;
      }
      show(`<p class="big">${name ? safe(name) : 'Ai prins-o!'}</p>${name && '<p class="task">a prins</p>'}<div class="prize">${picture(drink, 'alt=""')}</div><p class="say">${drink.name}</p><p class="task">${drink.recipe.join(', ')}</p>`,
        again, ['Rețeta', () => { location.href = `index.html#${drink.n}`; }]);
    }

    // a flick goes in its direction, a tap goes where you tapped
    const spot = ({ clientX, clientY }) => { const { left, top } = area.getBoundingClientRect(); return [clientX - left, clientY - top]; };
    const launch = to => { if (state === 'free') { state = 'flying'; flight = { x: clamp(to, 0, width), time: 0 }; } };
    area.onpointerdown = event => { from = spot(event); };
    area.onpointerup = event => {
      if (!from) return;
      const [toX, toY] = spot(event), up = from[1] - toY;
      launch(up > 30 ? width / 2 + (toX - from[0]) / up * (rest() - bar() + size * 0.45) : toX);
      from = null;
    };
    document.onkeydown = event => { if (event.key === ' ') { event.preventDefault(); launch(width / 2); } };
    drawLives();
    frame = requestAnimationFrame(step);
  }

  // ----- Comanda: each one repeats the order and it gets one glass longer

  function takeOrder() {
    const order = [], shared = named(), wait = time => new Promise(resolve => { timer = setTimeout(resolve, time); });
    let at, listening = false;
    const listen = on => { listening = on; glasses.classList.toggle('live', on); };
    show(`<p class="big"></p><p class="task">&nbsp;</p><div class="orders">${[0, 1, 2, 3].map(i => `<button data-glass="${i}" aria-label="Paharul ${i + 1}">${glass(i)}</button>`).join('')}</div>`);
    const [who, text, glasses] = $('stage').children;
    const light = async (i, time) => { glasses.children[i].classList.add('on'); await wait(time); glasses.children[i].classList.remove('on'); };
    const turn = async () => {
      who.textContent = shared ? nextPlayer() : '';
      text.textContent = 'Uită-te bine';
      order.push(Math.floor(Math.random() * 4));
      await wait(1100);
      for (const i of order) { await light(i, 420); await wait(160); }
      text.textContent = 'Acum tu';
      at = 0;
      listen(true);
    };
    glasses.onpointerdown = async event => {
      const button = event.target.closest('[data-glass]');
      if (!button || !listening) return;
      const right = +button.dataset.glass === order[at];
      if (right && ++at < order.length) { button.classList.add('on'); setTimeout(() => button.classList.remove('on'), 180); return; }
      listen(false);
      if (right) {
        await light(+button.dataset.glass, 250);
        text.textContent = 'Corect!';
        await wait(500);
        turn();
      } else {
        navigator.vibrate?.(200);
        const player = who.textContent, glassesOf = count => `${plural(count, 'pahar', 'pahare')}.`;
        show(`<p class="big">${shared ? safe(player) : 'Greșit!'}</p><p class="task">${own ? `Ai ținut minte ${glassesOf(order.length - 1)}` : `${shared ? 'bea' : 'Bei'} o gură. Comanda avea ${glassesOf(order.length)}`}</p><p class="best">${record(order.length - 1)}</p>`,
          ['Altă comandă', () => next(takeOrder)]);
        if (shared) drinks([player]); else if (!own) cheer('Bei o gură');
      }
    };
    turn();
  }

  // ----- Păcănele

  function slots() {
    const name = named(1) ? nextPlayer() : '', kinds = 5, random = () => Math.floor(Math.random() * kinds);
    const cell = kind => `<li>${glass(kind)}</li>`;
    show(`${name && `<p class="big">${safe(name)}</p>`}<div class="slots">${[0, 1, 2].map(i => `<div><ul>${cell(i)}</ul></div>`).join('')}</div><div class="result"></div>`, ['Trage', pull]);

    function pull() {
      const reels = [...$('stage').querySelectorAll('.slots ul')], stops = reels.map(random), last = calm() ? 0 : 2.6;
      reels.forEach((reel, i) => { // each one turns longer than the one before
        const length = 14 + i * 8;
        reel.innerHTML = cell(i) + Array.from({ length }, () => cell(random())).join('') + cell(stops[i]);
        reel.getBoundingClientRect(); // so that it starts from the top
        reel.style.transition = `transform ${last * (0.5 + i * 0.25)}s cubic-bezier(0.2, 0.75, 0.25, 1)`;
        reel.style.transform = `translateY(-${((length + 1) / (length + 2) * 100).toFixed(3)}%)`;
      });
      $('actions').firstChild.disabled = true;
      timer = setTimeout(() => {
        const same = 3 - new Set(stops).size; // 2: all three, 1: a pair, 0: nothing
        const text = same === 2 ? `Toată lumea bea, în afară de ${name ? safe(name) : 'tine'}.` : same ? (name ? 'alege cine bea o gură' : 'Alegi cine bea o gură') : name ? 'bea o gură' : 'Bei o gură';
        $('stage').querySelector('.result').innerHTML = `${same === 2 ? '<p class="big">JACKPOT!</p>' : ''}<p class="task">${text}</p>`;
        if (same === 2) navigator.vibrate?.([80, 60, 80, 60, 300]);
        const others = players.filter(other => other !== name);
        if (same === 1 && name) askWho(others);
        if (same === 2) drinks(name ? others : [], `Toată lumea bea, în afară de ${name || 'tine'}`);
        if (same === 0) drinks(name ? [name] : [], `${name ? `${name} bea` : 'Bei'} o gură`);
        const button = $('actions').firstChild;
        button.disabled = false;
        button.textContent = own ? 'Încă o dată' : 'Următorul';
        button.onclick = () => next(slots);
      }, last * 1000 + 100);
    }
  }

  // ----- Provocare: one against one, the loser gets a shot, then both have a break

  const PAUSES_KEY = 'alege-cocktailul-pauze';
  const pauses = kept(PAUSES_KEY, {}); // name, in small letters: until when
  const pauseLeft = name => Math.min(CHALLENGE_PAUSE * 60e3, Math.max(0, (pauses[name.toLowerCase()] || 0) - Date.now()));

  function challenge() {
    if (players.length < 2) { needPlayers(); return; }
    choose(() => players.filter(name => !pauseLeft(name)).length < 2 ? 'Pauză' : 'Cine provoacă?', players, first =>
      choose(() => `Pe cine provoacă ${first}?`, players.filter(name => name !== first), second => {
        const pair = shuffle([first, second]);
        const lost = loser => {
          pair.forEach(name => { pauses[name.toLowerCase()] = Date.now() + CHALLENGE_PAUSE * 60e3; });
          keep(PAUSES_KEY, pauses);
          pair.forEach(name => tally(name, name === loser ? 'lost' : 'won'));
          tally(loser, 'shots');
          drinkShot(loser);
        };
        show(`<p class="say">${safe(first)} vs ${safe(second)}</p><div class="picks">${CHALLENGES.map(({ name }, i) => `<button class="pill" data-pick="${i}">${name}</button>`).join('')}</div>`,
          ['La întâmplare', () => pick(CHALLENGES).start(pair, lost)]);
        onPick(i => CHALLENGES[i].start(pair, lost));
      }));
  }
  // names as buttons, the ones on a break can't be picked and show how long it still takes
  function choose(question, names, then) {
    const time = name => { const left = Math.ceil(pauseLeft(name) / 1000); return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
    const draw = () => {
      const paused = names.filter(pauseLeft), free = names.length - paused.length > (names === players ? 1 : 0);
      stop();
      show(`<p class="say">${safe(question())}</p><div class="picks">${names.map((name, i) =>
        `<button class="pill" data-pick="${i}"${pauseLeft(name) || !free ? ' disabled' : ''}>${safe(name)}${pauseLeft(name) ? `<small>${time(name)}</small>` : ''}</button>`).join('')}</div>`);
      onPick(i => { stop(); then(names[i]); });
      if (!paused.length) return;
      const clocks = $('stage').querySelectorAll('.picks small');
      beat = setInterval(() => {
        if (paused.every(pauseLeft)) paused.forEach((name, i) => { clocks[i].textContent = time(name); }); else draw(); // one is free again
      }, 500);
    };
    draw();
  }
  function onPick(action) {
    $('stage').querySelector('.picks').onclick = event => {
      const button = event.target.closest('[data-pick]');
      if (button) action(+button.dataset.pick);
    };
  }
  function drinkShot(loser) {
    const shot = offer(SHOTS);
    show(`<p class="big">${safe(loser)}</p><p class="task">bea un shot${shot ? `</p><p class="say">${shot.name}</p><p class="task">${shot.recipe.join(', ')}` : ' la alegere'}</p>`,
      ['Gata', () => { next(challenge); cheer(`${loser} bea un shot`, 0); }], ['Alt shot', () => drinkShot(loser)]);
  }
  const CHALLENGES = [
    { name: 'Deathroll', start: deathroll }, { name: 'Duel', start: duel }, { name: 'Air hockey', start: hockey }, { name: 'Ping-pong', start: pingPong }, { name: 'Fix 10 secunde', start: tenSeconds }, { name: 'Cursa', start: race }, { name: 'Prinde băutura', start: catching },
  ];

  // own: what to do when everybody has their own phone. best: how a record is written, least: the smaller, the better
  const GAMES = {
    wheel: { name: 'Ruleta', rule: 'Roata alege cine bea.', icon: drawWheel(Array(8).fill('')), start: wheel },
    challenge: { name: 'Provocare 1v1', rule: `Cine pierde bea un shot. Apoi amândoi au pauză ${CHALLENGE_PAUSE} minute.`, icon: STICKS, start: challenge },
    hockey: { name: 'Air hockey', rule: `Doi pe același ecran, până la ${GOALS} goluri. Cine pierde bea.`, own: `Joci cu telefonul, până la ${GOALS} goluri. Dacă pierzi, bei.`, icon: HOCKEY, start: hockey },
    pong: { name: 'Ping-pong', rule: `Doi pe același ecran, până la ${GOALS} puncte. Cine pierde bea.`, own: 'Joci cu peretele. Cine ține cele mai puține lovituri bea.', best: value => plural(value, 'lovitură', 'lovituri'), icon: PADDLE, start: pingPong },
    catch: { name: 'Prinde băutura', rule: 'Prinzi băuturile cu tava. Cele care tremură sunt ditto: apă. Cine prinde cele mai puține bea.', best: value => plural(value, 'băutură', 'băuturi'), icon: FALLING, start: catching },
    wild: { name: 'Băutură sălbatică', rule: 'Arunci shakerul după o băutură din meniu. Ce prinzi, aia bei. Unele sunt ditto: apă.', icon: THROWN, start: wild },
    deathroll: { name: 'Deathroll', rule: `Tragi un număr până la cel dinainte, de la ${DEATHROLL_FROM} în jos. Cine nimerește 1 bea.`, own: 'Scrii numărul celui dinainte și tragi. Cine nimerește 1 bea.', icon: DIE, start: deathroll },
    slots: { name: 'Păcănele', rule: 'O pereche: alegi cine bea. Nimic: bei tu.', icon: SLOTS, start: slots },
    race: { name: 'Cursa', rule: 'Ultimul pahar ajuns la capăt bea.', icon: glass(5), start: race },
    bomb: { name: 'Bomba', rule: 'Spui ceva din categorie și dai telefonul mai departe, până explodează.', icon: CHERRY, start: bomb },
    tray: { name: 'Nu vărsa', rule: 'Ții telefonul ca pe o tavă și îl dai mai departe. Cine varsă bea.', own: 'Ții telefonul ca pe o tavă. Primul care varsă bea.', best: value => `${value} s`, icon: glass(1), start: tray },
    fingers: { name: 'Degete', rule: `Fiecare ține un deget pe ecran, maximum ${navigator.maxTouchPoints > 1 ? navigator.maxTouchPoints : 5}. Unul bea.`, icon: RINGS, start: fingers },
    duel: { name: 'Duel', rule: 'Telefonul stă între voi doi. Când se aprinde, cine apasă ultimul bea.', icon: glass(2) + glass(7), start: duel },
    ten: { name: 'Fix 10 secunde', rule: 'Oprești cronometrul din cap. Cine e cel mai departe bea.', best: value => `${seconds(value)} s`, least: true, icon: STOPWATCH, start: tenSeconds },
    reflexes: { name: 'Reflexe', rule: 'Când se aprinde, apeși. Cel mai lent bea.', best: value => `${seconds(value)} s`, least: true, icon: BOLT, start: reflexes },
    order: { name: 'Comanda', rule: 'Ții minte paharele și le apeși în ordine. Cine greșește bea.', own: 'Ții minte paharele și le apeși în ordine. Cine ajunge la cele mai puține bea.', best: value => plural(value, 'pahar', 'pahare'), icon: glass(0) + glass(1) + glass(3), start: takeOrder },
  };
  const LISTS = {
    one: ['wheel', 'challenge', 'hockey', 'pong', 'catch', 'wild', 'deathroll', 'slots', 'race', 'bomb', 'tray', 'fingers', 'duel', 'ten', 'order'],
    own: ['ten', 'reflexes', 'hockey', 'pong', 'catch', 'wild', 'tray', 'order', 'slots', 'deathroll'],
  };
  const ruleOf = game => (own && game.own) || game.rule;

  function setMode(mode) {
    own = mode === 'own';
    $('who').hidden = own;
    $('modes').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', (button.dataset.mode === 'own') === own));
    $('games').innerHTML = LISTS[own ? 'own' : 'one'].map(key => {
      const { name, icon, best } = GAMES[key];
      return `<button data-game="${key}"><span class="icon">${icon}</span><span><strong>${name}</strong><small>${ruleOf(GAMES[key])}</small>` +
        `${own && best ? `<small class="best">${typeof records[key] === 'number' ? `Record: ${best(records[key])}` : ''}</small>` : ''}</span></button>`;
    }).join('');
    showScoreButtons();
  }
  $('modes').onclick = event => {
    const { mode } = event.target.dataset;
    if (!mode) return;
    setMode(mode);
    keep(MODE_KEY, mode);
  };
  $('games').onclick = event => {
    const button = event.target.closest('[data-game]');
    if (!button) return;
    current = button.dataset.game;
    $('game-name').textContent = GAMES[current].name;
    $('rule').textContent = ruleOf(GAMES[current]);
    $('game').showModal();
    gifs.load();
    GAMES[current].start();
  };
  $('close').onclick = () => $('game').close();
  $('game').onclose = () => { stop(); $('stage').replaceChildren(); };

  setMode(kept(MODE_KEY, 'one'));
  setPlayers([].concat(kept(PLAYERS_KEY, [])).filter(name => typeof name === 'string'));
})();
