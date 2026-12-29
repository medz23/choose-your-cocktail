// Learns what this person likes from the hearts and from "Nu-mi place". Used by the menu (app.js) and by the games (games.js)
const taste = (() => {
  'use strict';

  // how much an ingredient says about a drink. The ones not in the list, so the alcohol, count 1
  const WEIGHT = {
    minerala: 0, citrice: 0.3, menta: 0.7, scortisoara: 0.4, lapte: 0.5, soc: 0.6, curacao: 0.5, limonada: 0.4, sprite: 0.4,
    portocale: 0.5, mere: 0.5, merisoare: 0.5, padure: 0.5, pepsi: 0.5, fanta: 0.5, tonic: 0.5, 'tonic-roz': 0.5,
  };
  // the strong ones that are sometimes only a few drops, by their name in the recipes
  const DROPS = { jager: 'Jägermeister', gin: 'gin', rakomelo: 'Rakomelo', florentino: 'Florentino', coniac: 'coniac', soplica: 'Soplica' };
  const LIMIT = 0.42; // from here up a drink is recommended, and from the same score below zero it goes to the end

  function weigh(drink, key) {
    const line = key in DROPS && drink.recipe.find(line => line.includes(DROPS[key]));
    return line && !(parseInt(line) > 12) ? 0.3 : WEIGHT[key] ?? 1;
  }
  // a drink as a list of [thing, how much it says]: ingredients, taste, strength, kind
  const things = drink => [
    ...drink.has.map(key => [key, weigh(drink, key)]),
    ...[...drink.taste].map(key => ['taste ' + key, 0.5]),
    ['strength ' + drink.strength, 0.3],
    ...(drink.type === 'beer' ? [['beer', 1]] : drink.type === 'shot' || drink.type === 'hot' ? [[drink.type, 0.4]] : []),
  ];
  // what is in almost every drink says less
  const common = {};
  DRINKS.forEach(drink => things(drink).forEach(([thing]) => { common[thing] = (common[thing] || 0) + 1 / DRINKS.length; }));
  const describe = drink => things(drink).map(([thing, weight]) => [thing, weight * (1 - common[thing])]);

  // how much two drinks have in common, from 0 to 1
  function alike(a, b) {
    const [first, second] = [a, b].map(drink => new Map(describe(drink)));
    let shared = 0, total = 0;
    new Set([...first.keys(), ...second.keys()]).forEach(thing => {
      const [x, y] = [first.get(thing) || 0, second.get(thing) || 0];
      shared += Math.min(x, y);
      total += Math.max(x, y);
    });
    return shared / total;
  }
  const closest = (drink, others) => Math.max(0, ...others.map(other => alike(drink, other)));

  // for every thing, between -1 and 1: how the drinks with it were. One opinion moves it by a third, more of them get it closer to the end
  let opinion = {}, liked = [], disliked = [];
  function learn(likes, dislikes) {
    [liked, disliked] = [likes, dislikes].map(numbers => DRINKS.filter(drink => numbers.includes(drink.n)));
    const sum = {}, count = {};
    [[liked, 1], [disliked, -1]].forEach(([drinks, sign]) => drinks.forEach(drink => things(drink).forEach(([thing]) => {
      sum[thing] = (sum[thing] || 0) + sign;
      count[thing] = (count[thing] || 0) + 1;
    })));
    opinion = Object.fromEntries(Object.keys(sum).map(thing => [thing, sum[thing] / (count[thing] + 2)]));
  }
  const score = drink => describe(drink).reduce((total, [thing, weight]) => total + weight * (opinion[thing] || 0), 0);

  // it has to resemble one of them as a whole too, not only by one ingredient that is everywhere
  const isLikely = drink => !disliked.includes(drink) && score(drink) >= LIMIT && closest(drink, liked) >= 0.3;
  const isUnlikely = drink => disliked.includes(drink) || (!liked.includes(drink) && score(drink) <= -LIMIT && closest(drink, disliked) >= 0.3);

  // the ones to try next, from the best, and up to two you liked that they resemble
  function recommend(drinks, how) {
    const tips = drinks.filter(drink => !liked.includes(drink) && isLikely(drink))
      .map(drink => ({ drink, fit: score(drink) * closest(drink, liked) })).sort((a, b) => b.fit - a.fit).slice(0, how).map(tip => tip.drink);
    const near = drink => tips.reduce((sum, tip) => sum + alike(drink, tip), 0);
    return { tips, because: tips.length ? [...liked].sort((a, b) => near(b) - near(a)).slice(0, 2) : [] };
  }
  // the ones that resemble a single drink the most
  const similar = (drink, drinks, how) => drinks.filter(other => other !== drink && !isUnlikely(other))
    .map(other => ({ other, near: alike(drink, other) })).sort((a, b) => b.near - a.near).slice(0, how).map(x => x.other);

  return { learn, score, isLikely, isUnlikely, recommend, similar, alike };
})();
