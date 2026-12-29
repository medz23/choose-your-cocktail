// The pictures of the drinks: a photo or a glass drawn as SVG, with the light from the left.
// Used by the menu (app.js) and by the games (games.js).
const { drawGlass, drawDrink, picture, LIQUIDS } = (() => {
  'use strict';

  // the colours, by the letters in data.js: liquid, shaded side, surface
  const LIQUIDS = {
    r: ['#e0263b', '#b0142b', '#f4596a'],
    z: ['#f58fb0', '#dc6a92', '#ffc0d2'],
    o: ['#ff8a1f', '#e36a0a', '#ffb055'],
    g: ['#f7d33c', '#dcb11f', '#fff3b8'],
    v: ['#4fb53a', '#35902a', '#8bdc70'],
    a: ['#1f9fe6', '#1179bd', '#74cdfa'],
    m: ['#8a4fd0', '#6b35ad', '#b98af0'],
    u: ['#e39a2b', '#bf7514', '#f7c56c'],
    i: ['#4a2013', '#2c110a', '#7d4028'],
    c: ['#ecd2ad', '#d2b08a', '#fff3df'],
    l: ['#d7ebe6', '#b3d3cc', '#f3fffb'],
  };
  // truer colours for some drinks, by glass and colour
  const GOLD = ['#f1cd6a', '#d9ab3e', '#fbe7ae'], WINE = ['#9b1830', '#6d0d1f', '#c4405a'], BERRY = ['#7d2a5c', '#581a3f', '#a9527f'];
  const TINTS = {
    'flute u': GOLD, 'coupe u': GOLD, 'cup r': WINE, 'wine r': WINE, 'tumbler r': WINE, 'highball m': BERRY, 'flute m': BERRY,
    'coupe i': ['#3a180d', '#220c06', '#c99a6b'],
  };
  // the glass for a drink that has none in data.js
  const USUAL = { champagne: 'flute', long: 'highball', short: 'tumbler', hot: 'cup', beer: 'beer', soft: 'highball' };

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
    const [bottom, middle, top] = [...drink.colors].map(key => LIQUIDS[key]);
    const garnish = drink.recipe.some(line => line.startsWith('frișcă')) ? 'whipped' : '';
    if (!middle) return drawGlass('shot', { liquid: bottom[0], shade: bottom[1], surface: bottom[2], garnish });
    if (!top) return drawGlass('shot', { surface: middle[2], layers: [middle[0], middle[0], bottom[0], bottom[0], bottom[0]], garnish });
    return drawGlass('shot', { surface: top[2], layers: [top[0], top[0], middle[0], middle[0], bottom[0], bottom[0], bottom[0]], garnish });
  }
  function drawDrink(drink) {
    if (drink.type === 'shot') return drawShot(drink);
    const [shape, garnish] = (drink.glass || USUAL[drink.type]).split(' ');
    const [bottom, top] = [...drink.colors].map(key => TINTS[`${shape} ${key}`] || LIQUIDS[key]);
    if (!top) return drawGlass(shape, { liquid: bottom[0], shade: bottom[1], surface: bottom[2], garnish });
    return drawGlass(shape, { surface: top[2], layers: [top[0], bottom[0], bottom[0]], garnish });
  }
  // shots are drawn, the others have a photo
  const picture = (drink, extra) => drink.type === 'shot' ? drawDrink(drink) :
    `<img src="img/${String(drink.n).padStart(2, '0')}.jpg" width="640" height="594" ${extra}>`;
  // a photo that is missing or doesn't load gives its place to the drawn glass
  addEventListener('error', ({ target }) => {
    const [, n] = target.src?.match(/\/img\/(\d+)\.jpg$/) || [], drink = n && DRINKS.find(drink => drink.n === +n);
    if (drink) target.outerHTML = drawDrink(drink);
  }, true);

  return { drawGlass, drawDrink, picture, LIQUIDS };
})();
