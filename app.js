// Filters the drinks in data.js and draws the page. Plain JavaScript, no dependencies.
(() => {
  'use strict';

  const STRENGTH = ['Fără alcool', 'Slab', 'Mediu', 'Tare'];
  const TASTE = { d: 'Dulce', a: 'Acrișor', m: 'Amărui', c: 'Cremos', b: 'Cu bule', h: 'Cald', s: 'Shot' };

  // the key used in data.js, then the label on the page
  const INGREDIENTS = {
    'Alcool': {
      prosecco: 'Prosecco', vodca: 'Vodcă', 'rom-spiced': 'Rom spiced', 'rom-cocos': 'Rom cu cocos',
      'rom-cafea': 'Rom cu cafea', tequila: 'Tequila', whisky: 'Whisky', fireball: 'Fireball',
      campari: 'Campari', jager: 'Jägermeister', rakomelo: 'Rakomelo', florentino: 'Vișine (Florentino)',
      sheridans: 'Sheridan’s', bere: 'Bere',
    },
    'Sucuri și mixere': {
      portocale: 'Suc de portocale', mere: 'Suc de mere', limonada: 'Limonadă', sprite: 'Sprite',
      pepsi: 'Pepsi Zero', fanta: 'Fanta', tonic: 'Tonic', 'tonic-roz': 'Tonic roz', minerala: 'Apă minerală',
    },
    'Restul': {
      curacao: 'Blue Curaçao', soc: 'Sirop de soc', citrice: 'Lămâie, lime', menta: 'Mentă',
      lapte: 'Lapte, frișcă', scortisoara: 'Scorțișoară',
    },
  };
  const LABEL = Object.assign({}, ...Object.values(INGREDIENTS));

  // the glasses on the shelf: label, glass shape, liquid, shaded side, surface, garnish
  const COLORS = {
    r: ['Roșu', 'wine', '#e0263b', '#b0142b', '#f4596a', 'orange'],
    z: ['Roz', 'flute', '#f58fb0', '#dc6a92', '#ffc0d2', ''],
    o: ['Portocaliu', 'highball', '#ff8a1f', '#e36a0a', '#ffb055', 'orange'],
    g: ['Galben', 'coupe', '#f7d33c', '#dcb11f', '#fff3b8', 'lemon'],
    v: ['Verde', 'tumbler', '#4fb53a', '#35902a', '#8bdc70', 'lime'],
    a: ['Albastru', 'highball', '#1f9fe6', '#1179bd', '#74cdfa', 'lime'],
    m: ['Mov', 'coupe', '#8a4fd0', '#6b35ad', '#b98af0', 'cherry'],
    u: ['Auriu', 'tumbler', '#e39a2b', '#bf7514', '#f7c56c', 'peel'],
    i: ['Închis', 'highball', '#4a2013', '#2c110a', '#7d4028', 'straw'],
    c: ['Crem', 'tumbler', '#ecd2ad', '#d2b08a', '#fff3df', 'cream'],
    l: ['Limpede', 'wine', '#d7ebe6', '#b3d3cc', '#f3fffb', 'mint'],
  };
  const VIVID = ['r', 'z', 'o', 'g', 'v', 'a', 'm']; // what the "Colorate" glass selects

  // ---------- drawn glasses (SVG, light from the left) ----------

  // out: glass outline, liquid: what is filled, shade: darker right side,
  // surface and rim: ellipses as [cx, cy, rx, ry], ice: [x, y, size, rotation], garnish: [x, y]
  const GLASS = {
    highball: {
      out: 'M21 20 25.5 111q.2 3 3 3h23q2.8 0 3-3L59 20Z', liquid: 'M22 36 25.3 105H54.7L58 36Z', shade: 'M46 36 44.5 105H54.7L58 36Z',
      surface: [40, 36, 18, 3.4], rim: [40, 20, 19, 3.6], ice: [[27, 44, 14, 14], [39, 62, 13, -10]], shine: 'M27 46 29.5 96', garnish: [58, 21],
    },
    tumbler: {
      out: 'M11 52 15.5 110q.4 4 4.5 4h40q4.1 0 4.5-4L69 52Z', liquid: 'M12.2 66 15.2 105H64.8L67.8 66Z', shade: 'M50 66 48.5 105H64.8L67.8 66Z',
      surface: [40, 66, 27.8, 4.4], rim: [40, 52, 29, 4.8], ice: [[20, 58, 20, 10], [42, 62, 17, -14]], shine: 'M18 72 20.5 100', garnish: [64, 52],
    },
    coupe: {
      out: 'M7 44c2 22 17 34 33 34s31-12 33-34Z', liquid: 'M8.3 51C12 68 26 76 40 76s28-8 31.7-25Z', shade: 'M52 51c0 13-4 22-12 25 14 0 28-8 31.7-25Z',
      surface: [40, 51, 31.7, 4.4], rim: [40, 44, 33, 5], stem: 78, shine: 'M15 56c3 7 8 12 14 15', garnish: [66, 43],
    },
    flute: {
      out: 'M27.5 10C25 44 27 70 40 85 53 70 55 44 52.5 10Z', liquid: 'M26.9 26C25.7 48 29 69 40 82.5 51 69 54.3 48 53.1 26Z', shade: 'M45 26c.8 24-1 43-5 56.5C51 69 54.3 48 53.1 26Z',
      surface: [40, 26, 13.1, 2.8], rim: [40, 10, 12.5, 2.8], stem: 85, bubbles: true, shine: 'M31 34c0 14 1 24 4 33', garnish: [52, 12],
    },
    wine: {
      out: 'M20 24C8 52 16 85 40 85S72 52 60 24Z', liquid: 'M14.7 46C13 65 22 82.5 40 82.5S67 65 65.3 46Z', shade: 'M50 46c2 17-2 30-10 36.5C58 82.5 67 65 65.3 46Z',
      surface: [40, 46, 25.3, 4.4], rim: [40, 24, 20, 3.8], stem: 85, ice: [[24, 50, 14, 12], [42, 58, 13, -12]], shine: 'M20 54c0 9 3 16 8 21', garnish: [59, 25],
    },
    shot: {
      out: 'M22 48 27 110q.4 4 4 4h18q3.6 0 4-4L58 48Z', liquid: 'M23 60 26.2 99H53.8L57 60Z', shade: 'M46 60 45 99H53.8L57 60Z',
      surface: [40, 60, 17, 3.4], rim: [40, 48, 18, 3.8], shine: 'M28 66 30 94', garnish: [56, 48], viewBox: '4 38 72 80',
    },
  };
  const FRUIT = { orange: ['#ff9a2e', '#ffd9a0'], lemon: ['#f9d94a', '#fff6c4'], lime: ['#7cc443', '#e6f7c4'] };
  const CREAM = '#fff6ec';
  let clipId = 0;

  const ellipse = ([cx, cy, rx, ry], attrs) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs}/>`;

  function citrusWheel([x, y], [peel, flesh]) {
    const spokes = [0, 60, 120].map(turn =>
      `<path d="M${x - 7.6} ${y}h15.2" stroke="${peel}" stroke-width="5.2" stroke-dasharray="6.2 2.8" transform="rotate(${turn} ${x} ${y})"/>`).join('');
    return `<circle cx="${x}" cy="${y}" r="11" fill="${peel}"/><circle cx="${x}" cy="${y}" r="8.8" fill="${flesh}"/>${spokes}`;
  }

  // layers: colours from top to bottom, for drinks that are not one flat colour
  function drawGlass(shape, { liquid, shade, surface, garnish = '', layers }) {
    const g = GLASS[shape], id = 'liquid-' + (++clipId), parts = [];
    const straw = garnish === 'straw' ? '#e0263b' : garnish === 'lime' && shape === 'highball' ? CREAM : '';

    if (g.stem) parts.push(`<path d="M38.5 ${g.stem - 2}h3v28h-3z" fill="${CREAM}" opacity=".62"/>`, ellipse([40, 111, 18, 3.6], `fill="${CREAM}" opacity=".5"`));
    if (straw) parts.push(`<path d="M38 98 50 2" stroke="${straw}" stroke-width="3.4" stroke-linecap="round"/>`);
    parts.push(`<path d="${g.out}" fill="${CREAM}" opacity=".17"/>`);

    parts.push(`<g clip-path="url(#${id})">`);
    if (layers) {
      const top = g.surface[1], height = (105 - top) / layers.length;
      layers.forEach((color, i) => parts.push(`<path d="M0 ${top + i * height}h80v${height + 1}H0z" fill="${color}"/>`));
      parts.push(`<path d="${g.shade}" fill="#000" opacity=".16"/>`);
    } else {
      parts.push(`<path d="M0 0h80v116H0z" fill="${liquid}"/><path d="${g.shade}" fill="${shade}"/>`);
    }
    if (garnish === 'cream') parts.push('<path d="M0 60h80v17c-9 5-15-3-25 1s-16 4-24 0-20 5-31 0z" fill="#fffaf0"/><path d="M0 88h80v30H0z" fill="#9b6238" opacity=".55"/>');
    (g.ice || []).forEach(([x, y, size, turn]) => parts.push(
      `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.5" fill="#fff" opacity=".34" transform="rotate(${turn} ${x + size / 2} ${y + size / 2})"/>`));
    if (g.bubbles) [[36, 70], [41, 58], [37, 48], [43, 40], [38, 36], [42, 70]].forEach(([x, y], i) => parts.push(
      `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.4}" fill="#fff" opacity=".75"/>`));
    parts.push('</g>');

    parts.push(ellipse(g.surface, `fill="${garnish === 'cream' ? '#fffaf0' : surface}"`));
    if (garnish === 'lemon') parts.push(ellipse([g.surface[0], g.surface[1] - 1.5, g.surface[2] - 1, g.surface[3]], 'fill="#fffbe6"'));
    parts.push(ellipse(g.rim, `fill="none" stroke="${CREAM}" stroke-width="1.7" opacity=".85"`));
    parts.push(`<path d="${g.out}" fill="none" stroke="${CREAM}" stroke-width="1.7" opacity=".7"/>`);
    parts.push(`<path d="${g.shine}" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".62"/>`);

    if (FRUIT[garnish]) parts.push(citrusWheel(g.garnish, FRUIT[garnish]));
    if (garnish === 'cherry') parts.push('<path d="M60 40c2-12 8-18 13-20" fill="none" stroke="#7cc443" stroke-width="1.8"/><circle cx="59" cy="44" r="6.5" fill="#d91c37"/><circle cx="57" cy="42" r="1.8" fill="#fff" opacity=".8"/>');
    if (garnish === 'peel') parts.push('<path d="M52 60c4-18 16-20 15-30 9 8 2 22-6 31z" fill="#ff9a2e"/>');
    if (garnish === 'mint') parts.push('<path d="M40 44C30 38 30 26 38 18c6 8 7 18 2 26z" fill="#58b368"/><path d="M41 45c-1-11 6-19 17-20 0 11-7 19-17 20z" fill="#3f9a51"/>');

    return `<svg viewBox="${g.viewBox || '0 0 80 116'}" aria-hidden="true"><clipPath id="${id}"><path d="${g.liquid}"/></clipPath>${parts.join('')}</svg>`;
  }

  function drawShot(drink) {
    const [bottom, top] = [...drink.colors].map(key => COLORS[key]);
    if (!top) return drawGlass('shot', { liquid: bottom[2], shade: bottom[3], surface: bottom[4] });
    return drawGlass('shot', { surface: top[4], layers: [top[2], top[2], bottom[2], bottom[2], bottom[2]] });
  }

  // ---------- small helpers ----------

  const $ = id => document.getElementById(id);
  const isShot = drink => drink.taste.includes('s');
  const photo = (drink, extra) => `<img src="img/${String(drink.n).padStart(2, '0')}.jpg" width="640" height="594" ${extra}>`;
  const strengthMeter = level =>
    `<span class="strength"><span class="levels" aria-hidden="true">${[1, 2, 3].map(i => `<i${i <= level ? ' class="full"' : ''}></i>`).join('')}</span>${STRENGTH[level]}</span>`;

  // Romanian needs "de" from 20 up, except when the last two digits are 01-19
  const plural = (n, one, many) => n === 1 ? `1 ${one}` : `${n} ${n % 100 > 0 && n % 100 < 20 ? '' : 'de '}${many}`;
  const drinksCount = n => n ? plural(n, 'băutură', 'băuturi') : 'Nicio băutură';

  // the recipe without amounts and ice, for the cards
  const ingredientNames = drink => drink.recipe
    .map(line => line.replace(/^[\d–]+ (ml |frunze de |lingurițe? de )?|^½ /, ''))
    .filter(line => !line.startsWith('gheață')).join(', ');

  const toggle = (set, value) => { set.has(value) ? set.delete(value) : set.add(value); };

  // ---------- filters ----------

  const picked = { color: new Set(), strength: new Set(), taste: new Set(), want: new Set(), avoid: new Set() };
  const STORAGE_KEY = 'alege-cocktailul';
  const allVivid = () => VIVID.every(key => picked.color.has(key));
  const clearAll = () => Object.values(picked).forEach(set => set.clear());

  // -1 when the drink is filtered out, otherwise how many of the wanted ingredients it has
  function score(drink) {
    if (picked.color.size && ![...drink.colors].some(key => picked.color.has(key))) return -1;
    if (picked.strength.size && !picked.strength.has(drink.strength)) return -1;
    if ([...picked.taste].some(key => !drink.taste.includes(key))) return -1;
    if ([...picked.avoid].some(key => drink.has.includes(key))) return -1;
    if (!picked.want.size) return 0;
    return [...picked.want].filter(key => drink.has.includes(key)).length || -1;
  }

  // ---------- build the page once ----------

  const shots = DRINKS.filter(isShot).length;
  $('total').textContent = `${plural(DRINKS.length - shots, 'cocktail', 'cocktailuri')} și ${plural(shots, 'shot', 'shoturi')}`;

  const rainbow = drawGlass('highball', { surface: '#f4596a', layers: ['#e0263b', '#ff8a1f', '#f7d33c', '#4fb53a', '#1f9fe6'] });
  $('colors').innerHTML = `<button data-vivid>${rainbow}<span>Colorate</span></button>` +
    Object.entries(COLORS).map(([key, [label, shape, liquid, shade, surface, garnish]]) =>
      `<button data-color="${key}">${drawGlass(shape, { liquid, shade, surface, garnish })}<span>${label}</span></button>`).join('');

  $('strength').innerHTML = STRENGTH.map((label, level) => `<button class="pill" data-strength="${level}">${label}</button>`).join('');
  $('taste').innerHTML = Object.entries(TASTE).map(([key, label]) => `<button class="pill" data-taste="${key}">${label}</button>`).join('');
  $('ingredients').innerHTML = Object.entries(INGREDIENTS).map(([group, items]) =>
    `<h3>${group}</h3><div class="ingredients">${Object.entries(items).map(([key, label]) =>
      `<div class="ingredient" data-ingredient="${key}"><button data-avoid aria-label="Nu vreau: ${label}">−</button><b>${label}</b><button data-want aria-label="Vreau: ${label}">+</button></div>`).join('')}</div>`).join('');

  // one card per drink, moved around instead of redrawn, so photos never reload
  const cards = new Map(DRINKS.map(drink => {
    const card = document.createElement('button');
    card.className = 'card';
    card.dataset.drink = drink.n;
    const line = !isShot(drink) ? ingredientNames(drink) : drink.recipe.length > 1 ? 'Shot: ' + ingredientNames(drink) : 'Shot simplu';
    card.innerHTML = `<span class="photo">${isShot(drink) ? drawShot(drink) : photo(drink, 'alt="" loading="lazy" decoding="async"')}</span>` +
      `<strong>${isShot(drink) ? '' : `<span class="number">${drink.n}</span>`}${drink.name}</strong>${strengthMeter(drink.strength)}<small>${line}</small>`;
    return [drink.n, card];
  }));

  // ---------- update after every tap ----------

  let shown = DRINKS; // what "Surprinde-mă" picks from

  function fill(group, title, drinks) {
    const [heading, grid] = group.children;
    heading.textContent = title;
    heading.hidden = !title;
    grid.replaceChildren(...drinks.map(drink => cards.get(drink.n)));
    group.hidden = !title && !drinks.length;
  }

  function activeChips() {
    const chip = (kind, value, label) => `<button data-remove="${kind}:${value}">${label}</button>`;
    const vivid = allVivid();
    const chips = [
      ...(vivid ? [chip('vivid', '', 'Colorate')] : []),
      ...[...picked.color].filter(key => !vivid || !VIVID.includes(key)).map(key => chip('color', key, COLORS[key][0])),
      ...[...picked.strength].map(level => chip('strength', level, STRENGTH[level])),
      ...[...picked.taste].map(key => chip('taste', key, TASTE[key])),
      ...[...picked.want].map(key => chip('want', key, '+ ' + LABEL[key])),
      ...[...picked.avoid].map(key => chip('avoid', key, '− ' + LABEL[key])),
    ];
    return chips.length ? chips.join('') + '<button class="all" data-remove="all:">Șterge tot</button>' : '';
  }

  function update() {
    const press = (selector, test) => document.querySelectorAll(selector).forEach(el => el.setAttribute('aria-pressed', test(el)));
    press('[data-vivid]', allVivid);
    press('[data-color]', el => picked.color.has(el.dataset.color));
    press('[data-strength]', el => picked.strength.has(+el.dataset.strength));
    press('[data-taste]', el => picked.taste.has(el.dataset.taste));
    $('colors').classList.toggle('some', picked.color.size > 0);
    document.querySelectorAll('[data-ingredient]').forEach(el => {
      const want = picked.want.has(el.dataset.ingredient), avoid = picked.avoid.has(el.dataset.ingredient);
      el.classList.toggle('want', want);
      el.classList.toggle('avoid', avoid);
      el.querySelector('[data-want]').setAttribute('aria-pressed', want);
      el.querySelector('[data-avoid]').setAttribute('aria-pressed', avoid);
    });

    // drinks with everything you want come first, then the ones with only some of it
    const scored = DRINKS.map(drink => ({ drink, points: score(drink) })).filter(x => x.points >= 0);
    const full = scored.filter(x => x.points === picked.want.size).map(x => x.drink);
    const some = scored.filter(x => x.points < picked.want.size).sort((a, b) => b.points - a.points || a.drink.n - b.drink.n).map(x => x.drink);
    shown = full.length ? full : some;

    $('count').textContent = drinksCount(shown.length);
    $('active').innerHTML = activeChips();
    fill($('matches'), !shown.length ? 'Nu iese nimic din combinația asta. Scoate unul dintre filtrele de mai sus.' : !full.length ? 'Niciuna nu le are pe toate. Astea au măcar una:' : '', shown);
    fill($('partial'), !full.length || !some.length ? '' : some.length === 1 ? 'Încă una are doar o parte din ce vrei' : `Încă ${some.length} au doar o parte din ce vrei`, full.length ? some : []);
    $('surprise').hidden = !shown.length;
    $('clear').hidden = !Object.values(picked).some(set => set.size);
    updateBar();

    // keep the filters if the page reloads; private windows may refuse storage
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(Object.entries(picked).map(([kind, set]) => [kind, [...set]])))); } catch {}
  }

  // ---------- bottom bar on phones ----------

  let atResults = false;
  function updateBar() {
    $('jump').textContent = atResults ? 'Schimbă filtrele' : shown.length ? 'Vezi ' + drinksCount(shown.length) : 'Nimic cu filtrele astea';
  }
  function checkPosition() {
    const now = $('results').getBoundingClientRect().top < innerHeight * 0.55;
    if (now !== atResults) { atResults = now; updateBar(); }
  }
  addEventListener('scroll', checkPosition, { passive: true });
  addEventListener('resize', checkPosition);
  $('jump').onclick = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $(atResults ? 'top' : 'results').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };

  // ---------- recipe window ----------

  let current = 0;
  function openRecipe(n, random = false) {
    const drink = DRINKS.find(d => d.n === n);
    current = n;
    $('recipe-photo').innerHTML = isShot(drink) ? drawShot(drink) : photo(drink, `alt="${drink.name}"`);
    $('recipe-name').textContent = drink.name;
    $('recipe-meta').innerHTML = strengthMeter(drink.strength) + (drink.abv ? `<span>cam ${drink.abv}% alcool</span>` : '') +
      `<span>${isShot(drink) ? 'Shot, pagina 12 în catalog' : `Nr. ${n} în catalog`}</span>`;
    $('recipe-list').innerHTML = drink.recipe.map(line => {
      const m = line.match(/^([\d–]+ ml|½|\d+ frunze|\d+ lingurițe?) (?:de )?(.+)$/);
      return m ? `<li><b>${m[1]}</b><span>${m[2]}</span></li>` : `<li class="plain">${line}</li>`;
    }).join('');
    $('recipe-how').textContent = drink.how;
    $('another').hidden = !random || shown.length < 2;
    if (!$('recipe').open) $('recipe').showModal();
    $('recipe').scrollTop = 0;
  }
  function surprise() {
    const others = shown.filter(drink => drink.n !== current);
    const pool = others.length ? others : shown;
    openRecipe(pool[Math.floor(Math.random() * pool.length)].n, true);
  }
  $('surprise').onclick = () => { current = 0; surprise(); };
  $('another').onclick = surprise;
  $('close').onclick = () => $('recipe').close();
  $('recipe').onclick = event => { if (event.target === $('recipe')) $('recipe').close(); };

  // ---------- taps ----------

  document.addEventListener('click', event => {
    const el = event.target.closest('[data-drink],[data-vivid],[data-color],[data-strength],[data-taste],[data-ingredient],[data-remove],#clear');
    if (!el) return;
    const data = el.dataset;
    if (data.drink) { openRecipe(+data.drink); return; }

    if (el.id === 'clear') clearAll();
    else if ('vivid' in data) { const all = allVivid(); VIVID.forEach(key => all ? picked.color.delete(key) : picked.color.add(key)); }
    else if (data.color) toggle(picked.color, data.color);
    else if (data.strength) toggle(picked.strength, +data.strength);
    else if (data.taste) toggle(picked.taste, data.taste);
    else if (data.ingredient) {
      const [set, other] = event.target.closest('[data-avoid]') ? [picked.avoid, picked.want] : [picked.want, picked.avoid];
      other.delete(data.ingredient);
      toggle(set, data.ingredient);
    } else if (data.remove) {
      const [kind, value] = data.remove.split(':');
      if (kind === 'all') clearAll();
      else if (kind === 'vivid') VIVID.forEach(key => picked.color.delete(key));
      else picked[kind].delete(kind === 'strength' ? +value : value);
    }
    update();
  });

  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    for (const kind in picked) (saved?.[kind] || []).forEach(value => picked[kind].add(value));
  } catch {}
  update();
})();
