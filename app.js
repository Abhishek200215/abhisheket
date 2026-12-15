'use strict';

const menu = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(min-width: 761px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

const filterBar = document.querySelector('.filters');
if (filterBar) {
  const cards = Array.from(document.querySelectorAll('.project-card'));
  filterBar.addEventListener('click', event => {
    const selected = event.target.closest('[data-filter]');
    if (!selected) return;
    for (const button of filterBar.querySelectorAll('button')) {
      const active = button === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    for (const card of cards) {
      card.hidden = selected.dataset.filter !== 'All' && card.dataset.category !== selected.dataset.filter;
    }
    const count = cards.filter(card => !card.hidden).length;
    document.querySelector('.filter-status').textContent = count + (count === 1 ? ' project shown.' : ' projects shown.');
  });
}

const studio = document.getElementById('tour');
if (studio) {
  const floors = Array.from(studio.querySelectorAll('.exhibit'));
  const picker = document.getElementById('floor-select');
  const previous = studio.querySelector('.control-prev');
  const next = studio.querySelector('.control-next');
  const entry = document.querySelector('.tour-entry');
  let floor = 0;
  function selectFloor(index) {
    floor = Math.max(0, Math.min(index, floors.length - 1));
    floors.forEach((exhibit, i) => { exhibit.hidden = i !== floor; });
    picker.value = String(floor);
    previous.disabled = floor === 0;
    next.disabled = floor === floors.length - 1;
    document.getElementById('floor-status').textContent = 'Showing ' + picker.selectedOptions[0].textContent;
  }
  previous.addEventListener('click', () => selectFloor(floor - 1));
  next.addEventListener('click', () => selectFloor(floor + 1));
  picker.addEventListener('change', () => selectFloor(Number(picker.value)));
  entry.addEventListener('click', () => {
    selectFloor(floor);
    studio.showModal();
    document.body.classList.add('locked');
    studio.querySelector('.close-tour').focus();
  });
  studio.querySelector('.close-tour').addEventListener('click', () => studio.close());
  studio.addEventListener('click', event => {
    if (event.target !== studio) return;
    const box = studio.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) studio.close();
  });
  studio.addEventListener('close', () => {
    document.body.classList.remove('locked');
    entry.focus({preventScroll:true});
  });
  studio.addEventListener('keydown', event => {
    if (event.target === picker) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      selectFloor(floor + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
}

const copyButton = document.querySelector('.copy-email');
if (copyButton) {
  copyButton.addEventListener('click', async () => {
    const email = copyButton.dataset.email;
    const status = document.querySelector('.copy-status');
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = 'Email address copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('.contact-mail'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Email selected. Use your device’s Copy command.';
    }
  });
}

// Switch between two matching views of the hill, including the project pages.
const sky = document.querySelector('.sky-switch');
function useSky(isNight) {
  document.documentElement.dataset.sky = isNight ? 'night' : 'day';
  sky.title = isNight ? 'Switch to day' : 'Switch to night';
  sky.setAttribute('aria-label',sky.title);
  document.querySelector('meta[name="theme-color"]').content = isNight ? '#0a1631' : '#a9ddff';
}
useSky(document.documentElement.dataset.sky === 'night');
sky.addEventListener('click', () => {
  useSky(document.documentElement.dataset.sky !== 'night');
  try { localStorage.setItem('abhishek-sky', document.documentElement.dataset.sky); } catch {}
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) setMenu(false);
});
const particles = document.querySelector('.motes');
if (particles && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (let i = 0; i < 32; i++) {
    const light = document.createElement('i');
    const vars = {x:(42 + Math.random()*57)+'%', y:(24 + Math.random()*75)+'%', d:(1 + Math.random()*2.6)+'px', delay:-Math.random()*13+'s', dur:(5+Math.random()*10)+'s'};
    for (const [key,value] of Object.entries(vars)) light.style.setProperty('--'+key,value);
    particles.append(light);
  }
}

// User-initiated ambient score. Notes have a soft attack and a long release.
const sound = document.querySelector('.ambience');
if (sound) {
  let ctx, volume, timer, beat = 0;
  const AmbientAudio = window.AudioContext || window.webkitAudioContext;
  const chords = [[146.83,220,277.18,329.63],[110,164.81,246.94,277.18],
    [123.47,185,220,293.66],[98,146.83,220,246.94]];
  function note(hz,time,duration,gain) {
    const voice = ctx.createOscillator(), envelope = ctx.createGain();
    voice.frequency.value = hz;
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(gain,time+duration*.21);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration);
    voice.connect(envelope).connect(volume);
    voice.start(time);
    voice.stop(time+duration+.05);
  }
  function playChord() {
    const time = ctx.currentTime;
    const chord = chords[beat%chords.length];
    chord.forEach((hz,i)=>note(hz,time+i*.12,8-i*.3,.052-i*.006));
    note(chord[2+beat%2]*2,time+1.1,4.6,.019);
    if (beat%2) note(chord[1]*2,time+2.8,3.8,.014);
    beat++;
  }
  function quiet() {
    clearInterval(timer);
    volume.gain.setTargetAtTime(0,ctx.currentTime,.085);
    sound.setAttribute('aria-pressed','false');
    sound.querySelector('.sound-label').textContent = 'Sound off';
    sound.title = 'Play ambient music';
    sound.setAttribute('aria-label',sound.title);
  }
  if (!AmbientAudio) sound.hidden = true;
  sound.addEventListener('click', async () => {
    if (sound.getAttribute('aria-pressed') === 'true') return quiet();
    if (!ctx) {
      ctx = new AmbientAudio();
      volume = ctx.createGain();
      volume.gain.value = 0;
      volume.connect(ctx.destination);
    }
    await ctx.resume();
    if (sound.getAttribute('aria-pressed') === 'true') return;
    volume.gain.setTargetAtTime(.73,ctx.currentTime,.13);
    playChord();
    timer = setInterval(playChord,4750);
    sound.setAttribute('aria-pressed','true');
    sound.querySelector('.sound-label').textContent = 'Sound on';
    sound.title = 'Mute ambient music';
    sound.setAttribute('aria-label',sound.title);
  });
  window.addEventListener('pagehide', () => { if (ctx) quiet(); });
}

const example = document.querySelector('.qa-demo');
if (example) {
  const rows = [...example.querySelectorAll('.finding')];
  const count = example.querySelector('.qa-count');
  function update() {
    const left = rows.filter(row => !row.classList.contains('is-fixed')).length;
    count.textContent = left ? left + (left === 1 ? ' issue left' : ' issues left') : 'All 3 sample issues fixed';
  }
  function setFix(row, fixed) {
    const button = row.querySelector('button');
    const source = row.querySelector('code');
    source.textContent = fixed ? source.dataset.fixed : source.dataset.original;
    row.classList.toggle('is-fixed',fixed);
    button.textContent = fixed ? 'Undo fix' : 'Apply fix';
    button.setAttribute('aria-pressed',String(fixed));
    button.setAttribute('aria-label',button.textContent + ' for ' + row.querySelector('.line-number').textContent.toLowerCase());
  }
  rows.forEach(row => {
    const source = row.querySelector('code');
    source.dataset.original = source.textContent;
    setFix(row,false);
    row.querySelector('button').addEventListener('click',()=>{
      setFix(row,!row.classList.contains('is-fixed'));
      update();
    });
  });
  example.querySelector('.reset-demo').addEventListener('click',()=>{
    rows.forEach(row=>setFix(row,false));
    update();
  });
}
