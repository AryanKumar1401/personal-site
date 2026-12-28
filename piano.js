// The piano in the intro and on the 404 page: press a key, or drag across them.
(() => {
  const piano = document.getElementById('piano');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!piano || !Audio) return;

  const keys = [...piano.querySelectorAll('.white')];
  const semitones = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23]; // white keys from middle C
  let ctx, last = -1;

  function play(i) {
    ctx = ctx || new Audio();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const pitch = 261.63 * 2 ** (semitones[i] / 12);
    for (const [multiple, volume] of [[1, 0.16], [2, 0.05], [3, 0.02]]) {
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.frequency.value = pitch * multiple;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1 / multiple);
      tone.connect(gain).connect(ctx.destination);
      tone.start(now);
      tone.stop(now + 1.2);
    }
    keys[i].classList.add('on');
    setTimeout(() => keys[i].classList.remove('on'), 300);
  }

  function keyAt(event) {
    const box = piano.getBoundingClientRect();
    const i = Math.floor((event.clientX - box.left) / box.width * keys.length);
    return Math.max(0, Math.min(keys.length - 1, i));
  }

  piano.addEventListener('pointerdown', (e) => { last = keyAt(e); if (e.pointerType === 'mouse') play(last); });
  piano.addEventListener('pointermove', (e) => {
    if (!e.buttons) return;
    const i = keyAt(e);
    if (i !== last) play(last = i);
  });
  // Phones only allow sound once a tap ends; a click with no pointer is the keyboard.
  piano.addEventListener('click', (e) => {
    if (e.detail === 0) [0, 2, 4, 7].filter((i) => i < keys.length).forEach((i, n) => setTimeout(play, n * 140, i));
    else if (e.pointerType !== 'mouse') play(keyAt(e));
  });
})();
