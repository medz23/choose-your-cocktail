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
      campari: 'Campari', aprezzo: 'Aprezzo', limoncello: 'Limoncello', jager: 'Jägermeister', rakomelo: 'Rakomelo', florentino: 'Florentino',
      sheridans: 'Sheridan’s', vin: 'Vin roșu',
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
  const ABOUT = { rakomelo: 'rachiu cu miere', linie: 'aquavit cu chimen' };
  const about = name => Object.keys(ABOUT).filter(key => LABEL[key] === name).map(key => `<small>${ABOUT[key]}</small>`).join('');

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

  // ---------- drinks without a photo (the glasses are drawn in glass.js) ----------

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
      `<div class="ingredient" data-ingredient="${key}"><button data-avoid aria-label="Nu vreau: ${label}">−</button><b>${label}${about(label)}</b><button data-want aria-label="Vreau: ${label}">+</button></div>`).join('')}</div>`).join('');

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C5.2 15.8 2.6 12.3 2.6 8.7 2.6 5.9 4.7 3.8 7.4 3.8c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.8 2.1 4.8 4.9 0 3.6-2.6 7.1-9.4 11.9z"/></svg>';
  document.querySelector('[data-mine="liked"]').insertAdjacentHTML('afterbegin', HEART);
  $('recipe-like').innerHTML = HEART;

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

    const nothing = picked.mine.size && !saved.liked.length ? 'Nu ai încă preferate.' : 'Nimic cu filtrele astea.';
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
      return m ? `<li><b>${m[1]}</b><span>${m[2]}${drink.name.startsWith(m[2]) ? '' : about(m[2])}</span></li>` : `<li class="plain">${line}</li>`;
    }).join('');
    $('recipe-how').textContent = drink.how;
    $('recipe-like').dataset.like = n;
    $('recipe-like').setAttribute('aria-label', `Preferată: ${drink.name}`);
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
      const what = `<span class="photo">${drink ? picture(drink, 'alt="" loading="lazy" decoding="async"') : ''}</span><span><b>${safe(name)}</b><time>${times}</time></span>`;
      return `<li${left.length ? '' : ' class="gone"'}>${drink ? `<button class="name" data-drink="${n}">${what}</button>` : `<span class="name">${what}</span>`}` +
        `<span class="counter"><button data-less="${at}" aria-label="Scoate una: ${safe(name)}">−</button><b>${left.length}</b><button data-more="${at}" aria-label="Încă una: ${safe(name)}">+</button></span></li>`;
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
    $('drank').textContent = noted ? `Notat la ${clock(justLogged)}` : before ? 'Am mai băut una' : 'Am băut asta';
    $('drank').classList.toggle('main', noted);
    $('undo').hidden = !noted;
  }
  addEventListener('storage', event => { if (event.storageArea === localStorage) { load(); showSaved(); } });

  // ---------- taps ----------

  document.addEventListener('click', event => {
    const el = event.target.closest('[data-drink],[data-like],[data-less],[data-more],[data-mine],[data-vivid],[data-color],[data-type],[data-served],[data-strength],[data-taste],[data-ingredient],[data-remove],#clear');
    if (!el) return;
    const data = el.dataset;
    if (data.drink) { openRecipe(+data.drink); return; }
    if (data.like) {
      const n = +data.like;
      change(() => { saved.liked = isLiked(n) ? saved.liked.filter(other => other !== n) : [...saved.liked, n]; });
      if (picked.mine.size && isLiked(n)) update(); // one you take out stays in sight until the next filter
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
