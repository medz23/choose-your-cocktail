// Filters the drinks in data.js and draws the page. Plain JavaScript, no dependencies.
(() => {
  'use strict';

  const STRENGTH = ['Fără alcool', 'Slab', 'Mediu', 'Tare'];
  const TYPE = {
    long: 'Long drink', short: 'Short drink', shot: 'Shot', champagne: 'Șampanie și spritz', beer: 'Bere', soft: 'Soft drink',
  };
  const SERVED = { hot: 'Caldă', cold: 'Rece' };
  const TIME_ZONE = 'Europe/Bucharest'; // for the times in "Ce am băut", whatever the phone is set to
  const TASTE = { d: 'Dulce', a: 'Acrișor', m: 'Amărui', c: 'Cremos', b: 'Cu bule' };

  // the key used in data.js, then the label on the page
  const INGREDIENTS = {
    'Alcool': {
      prosecco: 'Prosecco, șampanie', vodca: 'Vodcă', 'rom-spiced': 'Rom spiced', diplomatico: 'Rom Diplomático',
      'rom-cafea': 'Rom cu cafea', tequila: 'Tequila', whisky: 'Whisky', coniac: 'Coniac', fireball: 'Fireball',
      campari: 'Campari', aprezzo: 'Aprezzo', limoncello: 'Limoncello', jager: 'Jägermeister', rakomelo: 'Rakomelo', florentino: 'Vișine (Florentino)',
      sheridans: 'Sheridan’s', bere: 'Bere', vin: 'Vin roșu',
    },
    'Sucuri și mixere': {
      portocale: 'Suc de portocale', mere: 'Suc de mere', merisoare: 'Suc de merișoare', padure: 'Fructe de pădure', limonada: 'Limonadă', sprite: 'Sprite',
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
  // truer colours for some drinks, by glass and colour
  const GOLD = ['#f1cd6a', '#d9ab3e', '#fbe7ae'], WINE = ['#9b1830', '#6d0d1f', '#c4405a'], BERRY = ['#7d2a5c', '#581a3f', '#a9527f'];
  const TINTS = {
    'flute u': GOLD, 'coupe u': GOLD, 'cup r': WINE, 'wine r': WINE, 'tumbler r': WINE, 'highball m': BERRY, 'flute m': BERRY,
    'coupe i': ['#3a180d', '#220c06', '#c99a6b'],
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
    beer: {
      out: 'M14 24 17 109q.3 5 5 5h28q4.7 0 5-5L58 24Z', liquid: 'M15.6 38 18.3 104H53.7L56.4 38Z', shade: 'M45 38 44 104H53.7L56.4 38Z',
      surface: [36, 38, 20.4, 3.6], rim: [36, 24, 22, 4], handle: 'M57 43c15-3 19 5 18 20s-6 22-20 22', bubbles: true, shine: 'M21 50 22.8 94', garnish: [58, 24],
    },
    cup: {
      out: 'M14 48 17 109q.3 5 5 5h28q4.7 0 5-5L58 48Z', liquid: 'M14.9 60 17.6 104H54.4L57.1 60Z', shade: 'M46 60 45 104H54.4L57.1 60Z',
      surface: [36, 60, 21.1, 4], rim: [36, 48, 22, 4.2], handle: 'M57 60c14-3 18 4 17 16s-6 18-19 18', shine: 'M20.5 67 22 96', garnish: [17, 48],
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

    if (g.stem) parts.push(`<path d="M38.5 ${g.stem - 2}h3V111h-3z" fill="${CREAM}" opacity=".62"/>`, ellipse([40, 111, 18, 3.6], `fill="${CREAM}" opacity=".5"`));
    if (straw) parts.push(`<path d="M38 98 50 2" stroke="${straw}" stroke-width="3.4" stroke-linecap="round"/>`);
    if (g.handle) parts.push(`<path d="${g.handle}" fill="none" stroke="${CREAM}" stroke-width="4.6" stroke-linecap="round" opacity=".55"/>`);
    if (garnish === 'spiced') parts.push(`<path d="M27 38c-5-6 5-9 0-17M38 36c-5-6 5-9 0-17" fill="none" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/><path d="M36 98 53 30" stroke="#a5622f" stroke-width="5.5" stroke-linecap="round"/>`);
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
    if (garnish === 'foam') parts.push('<path d="M14 42c-7-7-2-18 6-17 1-8 11-10 16-5 5-5 15-3 16 5 8-1 12 10 6 17-5 5-39 5-44 0z" fill="#fffaf0"/><path d="M44 25c6 1 9 6 7 12" fill="none" stroke="#e3cdb4" stroke-width="1.5" stroke-linecap="round"/>');
    if (garnish === 'beans') parts.push('<g fill="#2c110a"><ellipse cx="35" cy="50.5" rx="3" ry="1.6"/><ellipse cx="41.5" cy="52.5" rx="3" ry="1.6"/><ellipse cx="46" cy="50" rx="3" ry="1.6"/></g>');
    if (garnish === 'whipped') parts.push(`<g transform="translate(${g.surface[0]} ${g.surface[1]}) scale(${+(g.surface[2] / 17).toFixed(2)}) translate(-40 -60)">`, '<path d="M24 59c-4-6 1-10 5-9-2-5 3-8 6-7 0-3 4-3 6-5 1 3 4 3 4 6 4-1 8 2 6 6 5-1 9 4 5 9-4 4-28 4-32 0z" fill="#fffaf0"/><path d="M28 52c7 4 18 3 24-2M34 45c4 2 8 1 11-1" fill="none" stroke="#e3cdb4" stroke-width="1.5" stroke-linecap="round"/>', '</g>');
    parts.push(ellipse(g.rim, `fill="none" stroke="${CREAM}" stroke-width="1.7" opacity=".85"`));
    parts.push(`<path d="${g.out}" fill="none" stroke="${CREAM}" stroke-width="1.7" opacity=".7"/>`);
    parts.push(`<path d="${g.shine}" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".62"/>`);

    const fruit = FRUIT[garnish === 'spiced' ? 'orange' : garnish];
    if (fruit) parts.push(citrusWheel(g.garnish, fruit));
    if (garnish === 'cherry') parts.push('<path d="M60 40c2-12 8-18 13-20" fill="none" stroke="#7cc443" stroke-width="1.8"/><circle cx="59" cy="44" r="6.5" fill="#d91c37"/><circle cx="57" cy="42" r="1.8" fill="#fff" opacity=".8"/>');
    if (garnish === 'peel') parts.push('<path d="M52 60c4-18 16-20 15-30 9 8 2 22-6 31z" fill="#ff9a2e"/>');
    if (garnish === 'mint') parts.push('<path d="M40 44C30 38 30 26 38 18c6 8 7 18 2 26z" fill="#58b368"/><path d="M41 45c-1-11 6-19 17-20 0 11-7 19-17 20z" fill="#3f9a51"/>');

    return `<svg viewBox="${g.viewBox || '0 0 80 116'}" aria-hidden="true"><clipPath id="${id}"><path d="${g.liquid}"/></clipPath>${parts.join('')}</svg>`;
  }

  function drawShot(drink) {
    const [bottom, middle, top] = [...drink.colors].map(key => COLORS[key]);
    const garnish = drink.recipe.some(line => line.startsWith('frișcă')) ? 'whipped' : '';
    if (!middle) return drawGlass('shot', { liquid: bottom[2], shade: bottom[3], surface: bottom[4], garnish });
    if (!top) return drawGlass('shot', { surface: middle[4], layers: [middle[2], middle[2], bottom[2], bottom[2], bottom[2]], garnish });
    return drawGlass('shot', { surface: top[4], layers: [top[2], top[2], middle[2], middle[2], bottom[2], bottom[2], bottom[2]], garnish });
  }

  function drawServed(drink) {
    const [shape, garnish] = drink.glass.split(' ');
    const [bottom, top] = [...drink.colors].map(key => TINTS[`${shape} ${key}`] || COLORS[key].slice(2));
    if (!top) return drawGlass(shape, { liquid: bottom[0], shade: bottom[1], surface: bottom[2], garnish });
    return drawGlass(shape, { surface: top[2], layers: [top[0], bottom[0], bottom[0]], garnish });
  }

  // ---------- small helpers ----------

  const $ = id => document.getElementById(id);
  const isShot = drink => drink.type === 'shot';
  const servedAs = drink => drink.type === 'hot' ? 'hot' : 'cold';
  const isPlain = drink => !!drink.plain;        // poured as it is, so not counted as a cocktail
  const inCatalogue = drink => drink.n <= 106;   // the printed one; newer drinks show no number
  const photo = (drink, extra) => `<img src="img/${String(drink.n).padStart(2, '0')}.jpg" width="640" height="594" ${extra}>`;
  const picture = (drink, extra) => isShot(drink) ? drawShot(drink) : drink.glass ? drawServed(drink) : photo(drink, extra);
  const strengthMeter = level =>
    `<span class="strength"><span class="levels" aria-hidden="true">${[1, 2, 3].map(i => `<i${i <= level ? ' class="full"' : ''}></i>`).join('')}</span>${STRENGTH[level]}</span>`;

  // Romanian needs "de" from 20 up, except when the last two digits are 01-19
  const plural = (n, one, many) => n === 1 ? `1 ${one}` : `${n} ${n % 100 > 0 && n % 100 < 20 ? '' : 'de '}${many}`;
  const drinksCount = n => n ? plural(n, 'băutură', 'băuturi') : 'Nicio băutură';

  // the recipe without amounts and ice, for the cards
  const ingredientNames = drink => drink.recipe
    .map(line => line.replace(/^[\d–]+ (ml |frunze de |linguriț[eă] de )?|^½ /, ''))
    .filter(line => !line.startsWith('gheață')).join(', ');

  const safe = text => String(text).replace(/[&<>"]/g, sign => `&#${sign.charCodeAt()};`);

  const toggle = (set, value) => { set.has(value) ? set.delete(value) : set.add(value); };

  // ---------- favourites and what you drank ----------

  // both stay in this browser (localStorage), so everyone has their own and nothing is sent anywhere
  const STORAGE_KEY = 'alege-cocktailul';
  const saved = { liked: [], log: [] }; // liked: drink numbers, log: { n, name, at }, with at in milliseconds
  let canSave = true;
  const isLiked = n => saved.liked.includes(n);
  const isSame = (entry, drink) => entry.n === drink.n && entry.name === drink.name; // a number may get another recipe later

  function load() {
    try {
      const { liked = [], log = [] } = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      Object.assign(saved, { liked: liked.filter(Number.isInteger), log: log.filter(entry => Number.isFinite(entry?.at)) });
    } catch {}
  }
  function change(edit) {
    if (canSave) load(); // the page may be open in another tab too
    edit();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { canSave = false; }
    showSaved();
  }

  const inRomania = (at, options) => new Intl.DateTimeFormat('ro-RO', { timeZone: TIME_ZONE, ...options }).format(at);
  const clock = at => inRomania(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  // an evening lasts until 8 in the morning: a drink at 02:00 counts for the day before
  function evening(at) {
    const lastYear = Date.now() - at > 300 * 24 * 36e5;
    const name = inRomania(at - 8 * 36e5, { weekday: 'long', day: 'numeric', month: 'long', ...(lastYear && { year: 'numeric' }) });
    return name[0].toUpperCase() + name.slice(1);
  }

  // ---------- filters ----------

  const picked = { mine: new Set(), served: new Set(), color: new Set(), type: new Set(), strength: new Set(), taste: new Set(), want: new Set(), avoid: new Set() };
  const allVivid = () => VIVID.every(key => picked.color.has(key));
  const clearAll = () => Object.values(picked).forEach(set => set.clear());

  // -1 when the drink is filtered out, otherwise how many of the wanted ingredients it has
  function score(drink) {
    if (picked.mine.has('liked') && !isLiked(drink.n)) return -1;
    if (picked.color.size && ![...drink.colors].some(key => picked.color.has(key))) return -1;
    if (picked.type.size && !picked.type.has(drink.type)) return -1;
    if (picked.served.size && !picked.served.has(servedAs(drink))) return -1;
    if (picked.strength.size && !picked.strength.has(drink.strength)) return -1;
    if ([...picked.taste].some(key => !drink.taste.includes(key))) return -1;
    if ([...picked.avoid].some(key => drink.has.includes(key))) return -1;
    if (!picked.want.size) return 0;
    return [...picked.want].filter(key => drink.has.includes(key)).length || -1;
  }

  // ---------- build the page once ----------

  const shots = DRINKS.filter(isShot).length;
  $('total').textContent = `${plural(DRINKS.length - shots - DRINKS.filter(isPlain).length, 'cocktail', 'cocktailuri')} și ${plural(shots, 'shot', 'shoturi')}`;

  const rainbow = drawGlass('highball', { surface: '#f4596a', layers: ['#e0263b', '#ff8a1f', '#f7d33c', '#4fb53a', '#1f9fe6'] });
  $('colors').innerHTML = `<button data-vivid>${rainbow}<span>Colorate</span></button>` +
    Object.entries(COLORS).map(([key, [label, shape, liquid, shade, surface, garnish]]) =>
      `<button data-color="${key}">${drawGlass(shape, { liquid, shade, surface, garnish })}<span>${label}</span></button>`).join('');

  $('type').innerHTML = Object.entries(TYPE).map(([key, label]) => `<button class="pill" data-type="${key}">${label}</button>`).join('');
  $('served').innerHTML = Object.entries(SERVED).map(([key, label]) => `<button class="pill" data-served="${key}">${label}</button>`).join('');
  $('strength').innerHTML = STRENGTH.map((label, level) => `<button class="pill" data-strength="${level}">${label}</button>`).join('');
  $('taste').innerHTML = Object.entries(TASTE).map(([key, label]) => `<button class="pill" data-taste="${key}">${label}</button>`).join('');
  $('ingredients').innerHTML = Object.entries(INGREDIENTS).map(([group, items]) =>
    `<h3>${group}</h3><div class="ingredients">${Object.entries(items).map(([key, label]) =>
      `<div class="ingredient" data-ingredient="${key}"><button data-avoid aria-label="Nu vreau: ${label}">−</button><b>${label}</b><button data-want aria-label="Vreau: ${label}">+</button></div>`).join('')}</div>`).join('');

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C5.2 15.8 2.6 12.3 2.6 8.7 2.6 5.9 4.7 3.8 7.4 3.8c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.8 2.1 4.8 4.9 0 3.6-2.6 7.1-9.4 11.9z"/></svg>';
  document.querySelector('[data-mine="liked"]').insertAdjacentHTML('afterbegin', HEART);
  $('recipe-like').innerHTML = HEART;

  // one card per drink, moved around instead of redrawn, so photos never reload
  const cards = new Map(DRINKS.map(drink => {
    const item = document.createElement('div');
    item.className = 'item';
    const line = !isShot(drink) ? ingredientNames(drink) : drink.recipe.length > 1 ? 'Shot: ' + ingredientNames(drink) : 'Shot simplu';
    item.innerHTML = `<button class="card" data-drink="${drink.n}"><span class="photo">${picture(drink, 'alt="" loading="lazy" decoding="async"')}</span>` +
      `<strong>${isShot(drink) || !inCatalogue(drink) ? '' : `<span class="number">${drink.n}</span>`}${drink.name}</strong>${strengthMeter(drink.strength)}<small>${line}</small></button>` +
      `<button class="like" data-like="${drink.n}" aria-label="Preferată: ${drink.name}">${HEART}</button>`;
    return [drink.n, item];
  }));

  // ---------- update after every tap ----------

  let shown = DRINKS;
  // "Surprinde-mă" skips the plain drinks, unless nothing else is left
  const surprises = () => shown.every(isPlain) ? shown : shown.filter(drink => !isPlain(drink));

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
      ...[...picked.mine].map(key => chip('mine', key, 'Preferate')),
      ...(vivid ? [chip('vivid', '', 'Colorate')] : []),
      ...[...picked.color].filter(key => !vivid || !VIVID.includes(key)).map(key => chip('color', key, COLORS[key][0])),
      ...[...picked.type].map(key => chip('type', key, TYPE[key])),
      ...[...picked.served].map(key => chip('served', key, SERVED[key])),
      ...[...picked.strength].map(level => chip('strength', level, STRENGTH[level])),
      ...[...picked.taste].map(key => chip('taste', key, TASTE[key])),
      ...[...picked.want].map(key => chip('want', key, '+ ' + LABEL[key])),
      ...[...picked.avoid].map(key => chip('avoid', key, '− ' + LABEL[key])),
    ];
    return chips.length ? chips.join('') + '<button class="all" data-remove="all:">Șterge filtrele</button>' : '';
  }

  function update() {
    const press = (selector, test) => document.querySelectorAll(selector).forEach(el => el.setAttribute('aria-pressed', test(el)));
    press('[data-mine]', el => picked.mine.has(el.dataset.mine));
    press('[data-vivid]', allVivid);
    press('[data-color]', el => picked.color.has(el.dataset.color));
    press('[data-type]', el => picked.type.has(el.dataset.type));
    press('[data-served]', el => picked.served.has(el.dataset.served));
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
    // plain beer before beer cocktails, mulled wine before the other hot drinks
    if (picked.type.size || picked.served.has('hot')) scored.sort((a, b) => isPlain(b.drink) - isPlain(a.drink));
    const full = scored.filter(x => x.points === picked.want.size).map(x => x.drink);
    const some = scored.filter(x => x.points < picked.want.size).sort((a, b) => b.points - a.points).map(x => x.drink);
    shown = full.length ? full : some;

    const nothing = picked.mine.size && !saved.liked.length ? 'Nu ai încă preferate. Apasă inima de pe o băutură și o găsești aici.' :
      'Nu iese nimic din combinația asta. Scoate unul dintre filtrele de mai sus.';
    $('count').textContent = drinksCount(shown.length);
    $('active').innerHTML = activeChips();
    fill($('matches'), !shown.length ? nothing : !full.length ? 'Niciuna nu le are pe toate. Astea au măcar una:' : '', shown);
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

  let current = 0, justLogged = 0, timer;
  function openRecipe(n, random = false) {
    const drink = DRINKS.find(d => d.n === n);
    current = n;
    justLogged = 0;
    $('recipe-photo').innerHTML = picture(drink, `alt="${drink.name}"`);
    $('recipe-name').textContent = drink.name;
    $('recipe-meta').innerHTML = strengthMeter(drink.strength) + (drink.abv ? `<span>cam ${drink.abv}% alcool</span>` : '') +
      (isShot(drink) ? `<span>Shot${inCatalogue(drink) ? ', pagina 12 în catalog' : ''}</span>` : inCatalogue(drink) ? `<span>Nr. ${n} în catalog</span>` : '');
    $('recipe-list').innerHTML = drink.recipe.map(line => {
      const m = line.match(/^([\d–]+ ml|½|\d+ frunze|\d+ linguriț[eă]) (?:de )?(.+)$/);
      return m ? `<li><b>${m[1]}</b><span>${m[2]}</span></li>` : `<li class="plain">${line}</li>`;
    }).join('');
    $('recipe-how').textContent = drink.how;
    $('recipe-like').dataset.like = n;
    $('recipe-like').setAttribute('aria-label', `Preferată: ${drink.name}`);
    $('another').hidden = !random || surprises().length < 2;
    showSaved();
    if (!$('recipe').open) $('recipe').showModal();
    $($('another').hidden ? 'close' : 'another').focus();
    loadGif();
    $('recipe').scrollTop = 0;
  }
  function surprise() {
    const others = surprises().filter(drink => drink.n !== current);
    const pool = others.length ? others : surprises();
    openRecipe(pool[Math.floor(Math.random() * pool.length)].n, true);
  }
  $('surprise').onclick = () => { current = 0; surprise(); };
  $('another').onclick = surprise;
  $('close').onclick = () => $('recipe').close();
  $('recipe').onclick = event => { if (event.target === $('recipe')) $('recipe').close(); };

  $('drank').onclick = () => {
    if (!$('undo').hidden) return; // a double tap is still one drink
    const { n, name } = DRINKS.find(drink => drink.n === current);
    justLogged = Date.now();
    change(() => saved.log.push({ n, name, at: justLogged }));
    clearTimeout(timer);
    timer = setTimeout(() => { justLogged = 0; showSaved(); }, 60e3); // ready for the next one
    cheer(name);
  };
  $('undo').onclick = () => {
    change(() => { saved.log = saved.log.filter(entry => entry.at !== justLogged); });
    $('drank').focus();
  };

  // ---------- a GIF or a picture for every drink you add ----------

  let gif, queue = [], cheersTimer;
  // loaded ahead, so it shows at once. All of them come up before one repeats
  function loadGif() {
    if (gif) return;
    if (!queue.length) queue = GIFS.map(file => ({ file, turn: Math.random() })).sort((a, b) => a.turn - b.turn).map(x => x.file);
    if (!queue.length) return;
    const img = gif = new Image();
    img.alt = '';
    img.onerror = () => { if (gif === img) gif = null; if (queue.length) loadGif(); }; // a wrong name in the list
    img.src = 'gif/' + encodeURIComponent(queue.pop());
  }
  function cheer(name) {
    loadGif(); // it is there already, except for the second drink in the same window
    const img = gif, at = justLogged;
    gif = null;
    const show = () => {
      if (!$('recipe').open || justLogged !== at || $('undo').hidden) return; // closed or undone before it loaded
      img.style.setProperty('--ratio', img.naturalWidth / img.naturalHeight);
      $('cheers-gif').replaceChildren(img);
      $('cheers-word').textContent = inRomania(at, { day: '2-digit', month: '2-digit' }) === '01.01' ? 'La mulți ani!' : 'Noroc!';
      $('cheers-drink').textContent = `${name}, ${clock(at)}`;
      $('cheers').showModal();
      clearTimeout(cheersTimer);
      cheersTimer = setTimeout(() => $('cheers').close(), 6000);
    };
    if (img?.naturalWidth) show(); else if (img) img.onload = show;
  }
  $('cheers').onclick = () => $('cheers').close();

  // ---------- the window with what you drank ----------

  let removed = []; // taken out while the window is open, so they can be put back

  function drawLog() {
    const evenings = new Map();
    [...saved.log, ...removed].sort((a, b) => a.at - b.at).forEach(entry => {
      const name = evening(entry.at);
      evenings.set(name, [...(evenings.get(name) || []), entry]);
    });
    const kept = entries => entries.filter(entry => !removed.includes(entry)).length;
    const row = entry => {
      const drink = DRINKS.find(d => isSame(entry, d)), name = safe(entry.name), time = clock(entry.at);
      const what = `<span class="photo">${drink ? picture(drink, 'alt="" loading="lazy" decoding="async"') : ''}</span><span>${name}</span>`;
      if (removed.includes(entry)) return `<li class="gone"><time>${time}</time><span class="name">${what}</span><button class="link" data-restore="${entry.at}">Pune la loc</button></li>`;
      return `<li><time>${time}</time>${drink ? `<button class="name" data-drink="${drink.n}">${what}</button>` : `<span class="name">${what}</span>`}` +
        `<button class="remove" data-unlog="${entry.at}" aria-label="Scoate din listă: ${name}, ${time}">×</button></li>`;
    };

    const nights = [...evenings.values()].filter(kept).length;
    $('log-total').textContent = saved.log.length ? drinksCount(saved.log.length) + (nights > 1 ? ` în ${plural(nights, 'seară', 'seri')}` : '') :
      'Încă nimic. Deschide o băutură din meniu și apasă „Am băut asta”. Ora se notează singură.';
    $('log-list').innerHTML = [...evenings].reverse().map(([name, entries]) =>
      `<h3>${name}<span>${drinksCount(kept(entries))}</span></h3><ul>${entries.map(row).join('')}</ul>`).join('');
    $('log-note').textContent = canSave ? 'Doar tu vezi lista. E salvată în browserul ăsta, nu pe internet.' :
      'Browserul ăsta nu permite salvarea, așa că lista dispare când închizi pagina.';
  }
  $('open-log').onclick = () => { removed = []; drawLog(); $('log').showModal(); $('log').scrollTop = 0; };
  $('log-close').onclick = () => $('log').close();
  $('log').onclick = event => { if (event.target === $('log')) $('log').close(); };

  // hearts, counts, the recipe window and the list, after every change
  function showSaved() {
    cards.forEach((item, n) => item.lastElementChild.setAttribute('aria-pressed', isLiked(n)));
    $('liked-count').textContent = DRINKS.filter(drink => isLiked(drink.n)).length || '';
    $('log-count').textContent = saved.log.length || '';
    if ($('log').open) drawLog();

    const drink = DRINKS.find(d => d.n === current);
    if (!drink) return;
    const noted = saved.log.some(entry => entry.at === justLogged);
    const before = saved.log.some(entry => isSame(entry, drink));
    $('recipe-like').setAttribute('aria-pressed', isLiked(current));
    $('drank').textContent = noted ? `Notat la ${clock(justLogged)}` : before ? 'Am mai băut una' : 'Am băut asta';
    $('drank').classList.toggle('main', noted);
    $('undo').hidden = !noted;
  }
  addEventListener('storage', event => { if (event.storageArea === localStorage) { load(); showSaved(); } });

  // ---------- taps ----------

  document.addEventListener('click', event => {
    const el = event.target.closest('[data-drink],[data-like],[data-unlog],[data-restore],[data-mine],[data-vivid],[data-color],[data-type],[data-served],[data-strength],[data-taste],[data-ingredient],[data-remove],#clear');
    if (!el) return;
    const data = el.dataset;
    if (data.drink) { openRecipe(+data.drink); return; }
    if (data.like) {
      const n = +data.like;
      change(() => { saved.liked = isLiked(n) ? saved.liked.filter(other => other !== n) : [...saved.liked, n]; });
      if (picked.mine.size && isLiked(n)) update(); // one you take out stays in sight until the next filter
      return;
    }
    if (data.unlog || data.restore) {
      const at = +(data.unlog || data.restore), here = entry => entry.at === at, others = entry => entry.at !== at;
      change(() => {
        if (data.unlog) { removed.push(...saved.log.filter(here)); saved.log = saved.log.filter(others); }
        else { saved.log.push(...removed.filter(here)); removed = removed.filter(others); }
      });
      $('log-list').querySelector(`[data-unlog="${at}"],[data-restore="${at}"]`)?.focus();
      return;
    }

    if (el.id === 'clear') clearAll();
    else if (data.mine) toggle(picked.mine, data.mine);
    else if ('vivid' in data) { const all = allVivid(); VIVID.forEach(key => all ? picked.color.delete(key) : picked.color.add(key)); }
    else if (data.color) toggle(picked.color, data.color);
    else if (data.type) toggle(picked.type, data.type);
    else if (data.served) { // one or the other
      const off = picked.served.has(data.served);
      picked.served.clear();
      if (!off) picked.served.add(data.served);
    }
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
    const filters = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    const known = { mine: { liked: true }, color: COLORS, type: TYPE, served: SERVED, strength: STRENGTH, taste: TASTE, want: LABEL, avoid: LABEL };
    for (const kind in picked) (filters?.[kind] || []).filter(value => value in known[kind]).forEach(value => picked[kind].add(value));
  } catch {}
  load();
  showSaved();
  update();
})();
