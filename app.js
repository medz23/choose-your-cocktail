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
      prosecco: 'Prosecco, șampanie', vodca: 'Vodcă', soplica: 'Soplica cu alune', linie: 'Linie', gin: 'Gin roz', 'rom-spiced': 'Rom spiced', diplomatico: 'Rom Diplomático',
      'rom-cafea': 'Rom cu cafea', tequila: 'Tequila', whisky: 'Whisky', coniac: 'Coniac', fireball: 'Fireball',
      campari: 'Campari', aprezzo: 'Aprezzo', martini: 'Martini Bianco', limoncello: 'Limoncello', jager: 'Jägermeister', rakomelo: 'Rakomelo', florentino: 'Florentino',
      angelli: 'Angelli', vin: 'Vin roșu',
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
  // a few words under the names that guests may not know, in the filters and in the recipes
  const ABOUT = { rakomelo: 'rachiu cu miere', linie: 'aquavit cu chimen', angelli: 'cremă de whisky', martini: 'vermut alb dulce' };
  const about = name => Object.keys(ABOUT).filter(key => LABEL[key] === name).map(key => `<small>${ABOUT[key]}</small>`).join('');

  // the glasses on the shelf: label, glass shape, garnish. Their colours are in glass.js
  const COLORS = {
    r: ['Roșu', 'wine', 'orange'],
    z: ['Roz', 'flute', ''],
    o: ['Portocaliu', 'highball', 'orange'],
    g: ['Galben', 'coupe', 'lemon'],
    v: ['Verde', 'tumbler', 'lime'],
    a: ['Albastru', 'highball', 'lime'],
    m: ['Mov', 'coupe', 'cherry'],
    u: ['Auriu', 'tumbler', 'peel'],
    i: ['Închis', 'highball', 'straw'],
    c: ['Crem', 'tumbler', 'cream'],
    l: ['Limpede', 'wine', 'mint'],
  };
  const VIVID = ['r', 'z', 'o', 'g', 'v', 'a', 'm']; // what the "Colorate" glass selects

  // ---------- small helpers ----------

  const $ = id => document.getElementById(id);
  const isShot = drink => drink.type === 'shot';
  const servedAs = drink => drink.type === 'hot' ? 'hot' : 'cold';
  const isPlain = drink => !!drink.plain;        // poured as it is, so not counted as a cocktail
  const inCatalogue = drink => drink.n <= 106;   // the printed one; newer drinks show no number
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
  // liked and disliked: drink numbers, avoid: the ingredients on minus, log: { n, name, at }, with at in milliseconds
  const saved = { liked: [], disliked: [], avoid: [], log: [] };
  let canSave = true;
  const isLiked = n => saved.liked.includes(n), isDisliked = n => saved.disliked.includes(n);
  const isSame = (entry, drink) => entry.n === drink.n && entry.name === drink.name; // a number may get another recipe later

  function load() {
    try {
      const { liked = [], disliked = [], avoid = [], log = [] } = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      Object.assign(saved, { liked: liked.filter(Number.isInteger), disliked: disliked.filter(Number.isInteger),
        avoid: avoid.filter(key => key in LABEL), log: log.filter(entry => Number.isFinite(entry?.at)) });
    } catch {}
    taste.learn(saved.liked, saved.disliked);
  }
  function change(edit) {
    if (canSave) load(); // the page may be open in another tab too
    edit();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { canSave = false; }
    taste.learn(saved.liked, saved.disliked);
    showSaved();
  }
  // the heart and "Nu-mi place", one or the other. Another tap takes it back
  function judge(n, list) {
    change(() => {
      const had = saved[list].includes(n);
      ['liked', 'disliked'].forEach(name => { saved[name] = saved[name].filter(other => other !== n); });
      if (!had) saved[list].push(n);
    });
  }

  const format = options => { const f = new Intl.DateTimeFormat('ro-RO', { timeZone: TIME_ZONE, ...options }); return at => f.format(at); };
  const clock = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const day = format({ weekday: 'long', day: 'numeric', month: 'long' });
  const dayAndYear = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // an evening lasts until 8 in the morning: a drink at 02:00 counts for the day before
  function evening(at) {
    const lastYear = Date.now() - at > 300 * 24 * 36e5;
    const name = (lastYear ? dayAndYear : day)(at - 8 * 36e5);
    return name[0].toUpperCase() + name.slice(1);
  }

  // ---------- filters ----------

  const picked = { mine: new Set(), served: new Set(), color: new Set(), type: new Set(), strength: new Set(), taste: new Set(), want: new Set(), avoid: new Set() };
  const allVivid = () => VIVID.every(key => picked.color.has(key));
  const clearAll = () => { Object.values(picked).forEach(set => set.clear()); $('search').value = ''; search(''); };

  // ---------- search ----------

  // without capitals, diacritics and apostrophes
  const simplify = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '');
  const texts = new Map(DRINKS.map(drink => [drink, {
    name: simplify(drink.name),
    all: simplify([drink.name, ...drink.recipe, ...drink.has.flatMap(key => [LABEL[key], ABOUT[key]]), TYPE[drink.type] || SERVED[drink.type], STRENGTH[drink.strength],
      ...[...drink.colors].map(key => COLORS[key][0]), ...[...drink.taste].map(key => TASTE[key])].join(' ')),
  }]));
  const SMALL_WORDS = ['cu', 'si', 'de', 'din', 'la', 'o', 'un', 'and', 'with'];
  let query = '', found = null; // found: drink, how well it fits: 0 is the best

  // how many letters of a are wrong, missing or too many, next to the start of b
  function distance(a, b) {
    let row = [...b, ''].map((letter, i) => i);
    for (let i = 1; i <= a.length; i++) row = row.reduce((next, up, j) => [...next, j ? Math.min(next[j - 1] + 1, up + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
    return Math.min(...row);
  }
  function search(text) {
    query = text.trim();
    const parts = simplify(query).split(/\s+/).filter(Boolean), whole = parts.join(' ');
    const telling = parts.filter(part => !SMALL_WORDS.includes(part));
    const everyPart = test => (telling.length ? telling : parts).every(test);
    const collect = fit => new Map(DRINKS.map(drink => [drink, fit(texts.get(drink))]).filter(([, points]) => points >= 0));
    found = !parts.length ? null : collect(({ name, all }) =>
      name.startsWith(whole) ? 0 : everyPart(part => name.split(' ').some(word => word.startsWith(part))) ? 1 : everyPart(part => name.includes(part)) ? 2 : everyPart(part => all.includes(part)) ? 3 : -1);
    // nothing: maybe it was typed wrong
    const near = text => everyPart(part => text.includes(part) || text.split(/[^a-z0-9]+/).some(word => distance(part, word) <= (part.length > 6 ? 2 : part.length > 3 ? 1 : 0)));
    if (found && !found.size) found = collect(({ name, all }) => near(name) ? 0 : near(all) ? 1 : -1);
  }

  // -1 when the drink is filtered out, otherwise how many of the wanted ingredients it has
  function score(drink) {
    if (found && !found.has(drink)) return -1;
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
    Object.entries(COLORS).map(([key, [label, shape, garnish]]) => {
      const [liquid, shade, surface] = LIQUIDS[key];
      return `<button data-color="${key}">${drawGlass(shape, { liquid, shade, surface, garnish })}<span>${label}</span></button>`;
    }).join('');

  $('type').innerHTML = Object.entries(TYPE).map(([key, label]) => `<button class="pill" data-type="${key}">${label}</button>`).join('');
  $('served').innerHTML = Object.entries(SERVED).map(([key, label]) => `<button class="pill" data-served="${key}">${label}</button>`).join('');
  $('strength').innerHTML = STRENGTH.map((label, level) => `<button class="pill" data-strength="${level}">${label}</button>`).join('');
  $('taste').innerHTML = Object.entries(TASTE).map(([key, label]) => `<button class="pill" data-taste="${key}">${label}</button>`).join('');
  $('ingredients').innerHTML = Object.entries(INGREDIENTS).map(([group, items]) =>
    `<h3>${group}</h3><div class="ingredients">${Object.entries(items).map(([key, label]) =>
      `<div class="ingredient" data-ingredient="${key}"><button data-avoid aria-label="Nu vreau: ${label}">−</button><b>${label}${about(label)}</b><button data-want aria-label="Vreau: ${label}">+</button></div>`).join('')}</div>`).join('');

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C5.2 15.8 2.6 12.3 2.6 8.7 2.6 5.9 4.7 3.8 7.4 3.8c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.8 2.1 4.8 4.9 0 3.6-2.6 7.1-9.4 11.9z"/></svg>';
  const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 13.6V3.6h9.3c1.5 0 2.7 1 3 2.4l1.1 5.2c.4 1.8-.9 3.4-2.7 3.4h-4.4l.8 3.6c.3 1.4-.7 2.6-2 2.6-.6 0-1.1-.3-1.4-.9zM3.2 3.6h4.2v10H3.2z"/></svg>';
  document.querySelector('[data-mine="liked"]').insertAdjacentHTML('afterbegin', HEART);
  $('recipe-like').innerHTML = HEART;
  $('recipe-nope').innerHTML = THUMB;

  // one card per drink, moved around instead of redrawn, so photos never reload
  const cards = new Map(DRINKS.map(drink => {
    const item = document.createElement('div');
    item.className = 'item';
    const line = !isShot(drink) ? ingredientNames(drink) : drink.recipe.length > 1 ? 'Shot: ' + ingredientNames(drink) : 'Shot simplu';
    const repeats = line.toLowerCase() === drink.name.toLowerCase();
    item.innerHTML = `<button class="card" data-drink="${drink.n}"><span class="photo">${picture(drink, 'alt="" loading="lazy" decoding="async"')}</span>` +
      `<strong>${isShot(drink) || !inCatalogue(drink) ? '' : `<span class="number">${drink.n}</span>`}${drink.name}</strong>${strengthMeter(drink.strength)}${repeats ? '' : `<small>${line}</small>`}</button>` +
      `<button class="like" data-like="${drink.n}" aria-label="Preferată: ${drink.name}">${HEART}</button>`;
    return [drink.n, item];
  }));

  // ---------- update after every tap ----------

  let shown = DRINKS;
  // "Surprinde-mă" skips the plain drinks and the ones you probably won't like, unless nothing else is left
  const surprises = () => [drink => !isPlain(drink) && !taste.isUnlikely(drink), drink => !isPlain(drink), () => true].map(test => shown.filter(test)).find(list => list.length) || [];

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
      ...(query ? [chip('query', '', `„${safe(query)}”`)] : []),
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

    if (found) shown.sort((a, b) => found.get(a) - found.get(b));

    // your taste: a few recommendations first, and what you probably won't like at the end
    const personal = !found && !picked.mine.size;
    const grid = [...$('results').querySelectorAll('.grid')].find(grid => grid.offsetWidth);
    const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 2;
    const { tips, because } = personal && shown.length > 12 ? taste.recommend(shown.filter(drink => !isPlain(drink)), columns > 3 ? columns : columns * 2) : { tips: [], because: [] };
    const unlikely = personal ? shown.filter(taste.isUnlikely) : [];
    const rest = shown.filter(drink => !tips.includes(drink) && !unlikely.includes(drink));

    const nothing = query && !found.size ? `Nimic pentru „${query}”.` : picked.mine.size && !saved.liked.length ? 'Nu ai încă preferate.' : 'Nimic cu filtrele astea.';
    $('count').textContent = drinksCount(shown.length);
    $('active').innerHTML = activeChips();
    fill($('tips'), tips.length ? `Dacă ${because.length > 1 ? 'ți-au' : 'ți-a'} plăcut ${because.map(drink => drink.name).join(' și ')}, încearcă:` : '', tips);
    fill($('matches'), !shown.length ? nothing : !full.length ? 'Niciuna nu le are pe toate. Astea au măcar una:' : tips.length ? 'Celelalte' : '', rest);
    fill($('unlikely'), unlikely.length ? 'Probabil nu-ți plac' : '', unlikely);
    fill($('partial'), !full.length || !some.length ? '' : some.length === 1 ? 'Încă una are doar o parte din ce vrei' : `Încă ${some.length} au doar o parte din ce vrei`, full.length ? some : []);
    $('surprise').hidden = !shown.length;
    $('clear').hidden = !query && !Object.values(picked).some(set => set.size);
    $('see-tips').hidden = true;
    stale = false;
    updateBar();

    // keep the filters if the page reloads; private windows may refuse storage
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(Object.entries(picked).map(([kind, set]) => [kind, [...set]])))); } catch {}
    // what is on minus stays for next time, and the games leave it out too
    if (String(saved.avoid) !== String([...picked.avoid])) change(() => { saved.avoid = [...picked.avoid]; });
  }

  // after a heart or "Nu-mi place" the list has another order. It changes when a window closes or a filter is tapped,
  // so nothing moves under your finger, and what you were looking at stays where it is
  let stale = false;
  function rearrange() {
    if (!stale) return;
    const inSight = item => { const { top, bottom } = item.getBoundingClientRect(); return bottom > 0 && top < innerHeight; };
    const seen = $('results').getBoundingClientRect().top < -80 ? [...$('results').querySelectorAll('.item')].filter(inSight).map(item => [item, item.getBoundingClientRect().top]) : [];
    update();
    const [item, top] = seen.find(([item]) => item.closest('#matches')) || [];
    if (item) scrollBy({ top: item.getBoundingClientRect().top - top, behavior: 'instant' });
  }
  $('recipe').addEventListener('close', rearrange);
  $('log').addEventListener('close', rearrange);
  // a heart in the list: the recommendations are one tap away
  let hint;
  function offerTips() {
    $('see-tips').hidden = !taste.recommend(shown.filter(drink => !isPlain(drink)), 1).tips.length;
    clearTimeout(hint);
    hint = setTimeout(() => { $('see-tips').hidden = true; }, 7000);
  }
  $('see-tips').onclick = () => {
    if (found || picked.mine.size) clearAll();
    update();
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  // ---------- the search bar, with the first results under it ----------

  function showHits() {
    const hits = found ? shown.slice(0, 5) : [];
    $('hits').innerHTML = hits.map(drink => `<li><button data-drink="${drink.n}"><span class="photo">${picture(drink, 'alt="" loading="lazy" decoding="async"')}</span><span><b>${drink.name}</b><small>${ingredientNames(drink)}</small></span></button></li>`).join('') +
      (found && !hits.length ? `<li class="none">Nimic pentru „${safe(query)}”</li>` : shown.length > hits.length && hits.length ? `<li><button class="link" id="all-hits">Vezi toate ${shown.length}</button></li>` : '');
    $('hits').hidden = !found;
  }
  $('search').oninput = () => { search($('search').value); update(); showHits(); };
  $('search').onfocus = () => {
    if (found) showHits();
    if (matchMedia('(pointer: coarse)').matches) $('search').parentElement.scrollIntoView({ block: 'start' }); // room for the results above the keyboard
  };
  $('search').onkeydown = ({ key }) => {
    if (key === 'Escape') $('hits').hidden = true;
    if (key === 'Enter' && found) seeHits();
  };
  function seeHits() {
    $('hits').hidden = true;
    $('search').blur();
    $('results').scrollIntoView({ block: 'start' });
  }
  document.addEventListener('pointerdown', event => { if (!event.target.closest('.search')) $('hits').hidden = true; });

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
  let tasted = false; // it was in "Ce am băut" when the window opened, so by now you know if you like it
  function openRecipe(n, random = false) {
    const drink = DRINKS.find(d => d.n === n);
    current = n;
    justLogged = 0;
    tasted = saved.log.some(entry => isSame(entry, drink));
    $('recipe-photo').innerHTML = picture(drink, `alt="${drink.name}"`);
    $('recipe-name').textContent = drink.name;
    $('recipe-meta').innerHTML = strengthMeter(drink.strength) + (drink.abv ? `<span>cam ${drink.abv}% alcool</span>` : '') +
      (isShot(drink) ? `<span>Shot${inCatalogue(drink) ? ', pagina 12 în catalog' : ''}</span>` : inCatalogue(drink) ? `<span>Nr. ${n} în catalog</span>` : '');
    $('recipe-list').innerHTML = drink.recipe.map(line => {
      const m = line.match(/^([\d–]+ ml|½|\d+ frunze|\d+ linguriț[eă]) (?:de )?(.+)$/);
      return m ? `<li><b>${m[1]}</b><span>${m[2]}${drink.name.startsWith(m[2]) ? '' : about(m[2])}</span></li>` : `<li class="plain">${line}</li>`;
    }).join('');
    $('recipe-how').textContent = drink.how;
    $('recipe').querySelectorAll('[data-like]').forEach(button => { button.dataset.like = n; });
    $('recipe').querySelectorAll('[data-nope]').forEach(button => { button.dataset.nope = n; });
    $('recipe-like').setAttribute('aria-label', `Preferată: ${drink.name}`);
    $('recipe-nope').setAttribute('aria-label', `Nu-mi place: ${drink.name}`);
    $('another').hidden = !random || surprises().length < 2;
    showSaved();
    if (!$('recipe').open) $('recipe').showModal();
    $($('another').hidden ? 'close' : 'another').focus();
    gifs.load();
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
    cheer(name, justLogged);
  };
  $('undo').onclick = () => {
    change(() => { saved.log = saved.log.filter(entry => entry.at !== justLogged); });
    $('drank').focus();
  };

  // a GIF or a picture for every drink you add, unless it was closed or undone by the time it loads (see gifs.js)
  function cheer(name, at) {
    gifs.show(`${name}, ${clock(at)}`, () => ($('recipe').open || $('log').open) && saved.log.some(entry => entry.at === at));
  }

  // ---------- the window with what you drank ----------

  let removed = []; // taken out with "−" while the window is open, so that "+" brings back the same ones
  const byTime = (a, b) => a.at - b.at;
  const isSameGlass = one => entry => entry.n === one.n && entry.name === one.name && evening(entry.at) === evening(one.at);

  // one row per drink and evening, with a counter
  function drawLog() {
    const rows = [];
    [...saved.log, ...removed].sort(byTime).forEach(entry => {
      const row = rows.find(others => isSameGlass(entry)(others[0]));
      row ? row.push(entry) : rows.push([entry]);
    });
    const kept = entries => entries.filter(entry => !removed.includes(entry));
    const draw = entries => {
      const [{ n, name, at }] = entries, drink = DRINKS.find(d => isSame({ n, name }, d)), left = kept(entries);
      const times = [...new Set((left.length ? left : entries).map(entry => clock(entry.at)))].join(', ');
      const verdict = drink ? `<span class="verdict"><button class="icon" data-like="${n}" aria-pressed="${isLiked(n)}" aria-label="Preferată: ${safe(name)}">${HEART}</button>` +
        `<button class="icon" data-nope="${n}" aria-pressed="${isDisliked(n)}" aria-label="Nu-mi place: ${safe(name)}">${THUMB}</button></span>` : '';
      const what = `<span class="photo">${drink ? picture(drink, 'alt="" loading="lazy" decoding="async"') : ''}</span><span><b>${safe(name)}</b><time>${times}</time></span>`;
      return `<li${left.length ? '' : ' class="gone"'}>${drink ? `<button class="name" data-drink="${n}">${what}</button>` : `<span class="name">${what}</span>`}` +
        `<span><span class="counter"><button data-less="${at}" aria-label="Scoate una: ${safe(name)}">−</button><b>${left.length}</b><button data-more="${at}" aria-label="Încă una: ${safe(name)}">+</button></span>${verdict}</span></li>`;
    };

    const evenings = [...new Set(rows.map(([entry]) => evening(entry.at)))].map(name => ({ name, rows: rows.filter(([entry]) => evening(entry.at) === name) }));
    const nights = evenings.filter(({ rows }) => kept(rows.flat()).length).length;
    $('log-total').textContent = saved.log.length ? drinksCount(saved.log.length) + (nights > 1 ? ` în ${plural(nights, 'seară', 'seri')}` : '') :
      'Încă nimic. Apasă „Am băut asta” la o băutură.';
    $('log-list').innerHTML = evenings.reverse().map(({ name, rows }) =>
      `<h3>${name}<span>${drinksCount(kept(rows.flat()).length)}</span></h3><ul>${rows.map(draw).join('')}</ul>`).join('');
    $('log-note').hidden = canSave;
  }

  // "−" takes out the last one, "+" brings it back or adds a new one. Returns the new one, if it is from tonight
  function countOne(at, more) {
    const same = isSameGlass([...saved.log, ...removed].find(entry => entry.at === at));
    let added;
    change(() => {
      const here = saved.log.filter(same).sort(byTime), last = here[here.length - 1], back = removed.filter(same).pop();
      if (!more) {
        if (last) removed.push(last);
        saved.log = saved.log.filter(entry => entry !== last);
      } else if (back) {
        saved.log.push(back);
        removed = removed.filter(entry => entry !== back);
      } else {
        const now = Date.now(), tonight = evening(now) === evening(last.at);
        saved.log.push({ ...last, at: tonight ? now : last.at + 1 }); // an earlier evening keeps its last time
        if (tonight) added = { ...last, at: now };
      }
    });
    return added;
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
    $('recipe-nope').setAttribute('aria-pressed', isDisliked(current));
    $('verdict').hidden = !tasted || isLiked(current) || isDisliked(current);
    // the ones that resemble it, once you liked it
    const next = isLiked(current) ? taste.similar(drink, DRINKS.filter(other => !isPlain(other) && !isLiked(other.n) && !other.has.some(key => picked.avoid.has(key))), 3) : [];
    $('similar').hidden = !next.length;
    if ($('similar').dataset.list !== String(next.map(other => other.n))) {
      $('similar').dataset.list = next.map(other => other.n);
      $('similar').innerHTML = `<h3>Încearcă și</h3><div>${next.map(other => `<button data-drink="${other.n}"><span class="photo">${picture(other, 'alt="" decoding="async"')}</span>${other.name}</button>`).join('')}</div>`;
    }
    $('drank').textContent = noted ? `Notat la ${clock(justLogged)}` : before ? 'Am mai băut una' : 'Am băut asta';
    $('drank').classList.toggle('main', noted);
    $('undo').hidden = !noted;
  }
  addEventListener('storage', event => { // from another tab
    if (event.storageArea !== localStorage || (event.key && event.key !== STORAGE_KEY)) return;
    load();
    picked.avoid = new Set(saved.avoid);
    showSaved();
    if (!$('recipe').open && !$('log').open) update();
  });

  // ---------- taps ----------

  document.addEventListener('click', event => {
    const el = event.target.closest('[data-drink],[data-like],[data-nope],[data-less],[data-more],[data-mine],[data-vivid],[data-color],[data-type],[data-served],[data-strength],[data-taste],[data-ingredient],[data-remove],#clear,#all-hits');
    if (!el) return;
    const data = el.dataset;
    if (el.id === 'all-hits') { seeHits(); return; }
    if (data.drink) { $('hits').hidden = true; openRecipe(+data.drink); return; }
    if (data.like || data.nope) {
      const n = +(data.like || data.nope), kind = data.like ? 'like' : 'nope', inLog = !!el.closest('#log');
      judge(n, data.like ? 'liked' : 'disliked');
      stale = true;
      if (inLog) $('log-list').querySelector(`[data-${kind}="${n}"]`)?.focus();
      else if (el.closest('#recipe')) {
        if (!$('verdict').contains(document.activeElement) && document.activeElement === document.body) $(`recipe-${kind}`).focus();
        if (isLiked(n)) $('similar').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else if (picked.mine.size && isLiked(n)) update(); // one you take out stays in sight until the next filter
      else if (isLiked(n)) offerTips();
      return;
    }
    if (data.less || data.more) {
      const [kind, at] = data.less ? ['less', data.less] : ['more', data.more];
      const added = countOne(+at, kind === 'more');
      $('log-list').querySelector(`[data-${kind}="${at}"]`)?.focus();
      if (added) cheer(added.name, added.at);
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
      // minus on the left, plus on the right, and the name in the middle is neutral
      const key = data.ingredient, set = event.target.closest('[data-avoid]') ? picked.avoid : event.target.closest('[data-want]') ? picked.want : null;
      const had = set?.has(key);
      picked.want.delete(key);
      picked.avoid.delete(key);
      if (set && !had) set.add(key);
    } else if (data.remove) {
      const [kind, value] = data.remove.split(':');
      if (kind === 'all') clearAll();
      else if (kind === 'query') { $('search').value = ''; search(''); }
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
  if (canSave) picked.avoid = new Set(saved.avoid);
  showSaved();
  update();

  // the games link to a recipe with the number of the drink, like index.html#32
  const linked = DRINKS.find(drink => drink.n === +location.hash.slice(1));
  if (linked) {
    history.replaceState(null, '', location.pathname + location.search); // so that a refresh doesn't open it again
    openRecipe(linked.n);
  }
})();
