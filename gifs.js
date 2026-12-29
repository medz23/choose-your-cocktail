// A random GIF or picture from gif/, over the page. Used by the menu (app.js) and by the games (games.js).
// The list of files is in data.js
const gifs = (() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const isNewYear = () => new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', day: 'numeric', month: 'numeric' }).formatToParts(Date.now())
    .filter(part => part.type !== 'literal').every(part => +part.value === 1);
  let ready, queue = [], timer;

  // loaded ahead, so it shows at once. All of them come up before one repeats
  function load() {
    if (ready) return;
    if (!queue.length) queue = GIFS.map(file => ({ file, turn: Math.random() })).sort((a, b) => a.turn - b.turn).map(x => x.file);
    if (!queue.length) return;
    const img = ready = new Image();
    img.alt = '';
    img.onerror = () => { if (ready === img) ready = null; if (queue.length) load(); }; // a wrong name in the list
    img.src = 'gif/' + encodeURIComponent(queue.pop());
  }

  // isWanted: is it still the moment for it, once it has loaded?
  function show(text, isWanted, seconds = 6) {
    load();
    const img = ready;
    ready = null;
    const open = () => {
      if (!isWanted()) return;
      img.style.setProperty('--ratio', img.naturalWidth / img.naturalHeight);
      $('cheers-gif').replaceChildren(img);
      $('cheers-word').textContent = isNewYear() ? 'La mulți ani!' : 'Noroc!';
      $('cheers-drink').textContent = text;
      if (!$('cheers').open) $('cheers').showModal();
      clearTimeout(timer);
      timer = setTimeout(() => $('cheers').close(), seconds * 1000);
    };
    if (img?.naturalWidth) open(); else if (img) img.onload = open;
  }
  $('cheers').onclick = () => $('cheers').close();

  return { load, show };
})();
