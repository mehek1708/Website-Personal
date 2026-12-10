/* One first-load hero timeline; scroll reveals elsewhere live in script.js. */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !Element.prototype.animate || (location.hash && location.hash !== '#top')) return;

  const animations = [];
  const effects = new Map();
  let ended = false;
  let hero;
  let watchdog;
  const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
  function finish() {
    if (ended) return;
    ended = true;
    clearTimeout(watchdog);
    root.classList.remove('hero-intro-pending');
    animations.forEach((animation) => animation.cancel());
    document.removeEventListener('scroll', onScroll);
    document.removeEventListener('focusin', onFocus);
    document.removeEventListener('visibilitychange', onVisibility);
  }
  function onScroll() {
    if (hero && hero.getBoundingClientRect().bottom <= 0) finish();
  }
  function onFocus(event) {
    // A keyboard-focused action must be visible immediately, without interrupting
    // the rest of the composition or preventing activation.
    const effect = effects.get(event.target.closest?.('.hero-button, .hero-footnote'));
    if (effect) effect.finish();
  }
  function onVisibility() { if (document.hidden) finish(); }
  function effect(element, frames, delay, duration, curve = easing) {
    const animation = element.animate(frames, { delay, duration, easing: curve, fill: 'both' });
    animation.pause();
    animations.push(animation);
    effects.set(element, animation);
    return animation;
  }

  // Failure before DOMContentLoaded cannot leave a hidden hero indefinitely.
  watchdog = setTimeout(finish, 4500);
  root.classList.add('hero-intro-pending');
  const onMotionChange = () => { if (reduced.matches) finish(); };
  if (reduced.addEventListener) reduced.addEventListener('change', onMotionChange);
  else if (reduced.addListener) reduced.addListener(onMotionChange);
  window.addEventListener('pageshow', (event) => { if (event.persisted) finish(); });

  async function initialize() {
    if (ended) return;
    try {
      hero = document.querySelector('.editorial-hero');
      const greeting = hero.querySelector('.hero-greeting-visual');
      const cursor = hero.querySelector('.hero-typing-cursor');
      const portrait = hero.querySelector('.editorial-portrait img');
      if (document.hidden || hero.getBoundingClientRect().bottom <= 0) return finish();

      // Reserve the complete greeting's width. The emoji + skin tone is one token,
      // so neither layout nor a partially typed surrogate can flash on screen.
      const graphemes = ['H', 'e', 'l', 'l', 'o', ',', ' ', '👋🏻', ' ', 'I', "'", 'm'];
      const tokens = graphemes.map((text) => {
        const token = document.createElement('span');
        token.textContent = text;
        return token;
      });
      greeting.replaceChildren(...tokens);
      let at = 80;
      const times = tokens.map((_, index) => {
        const time = at;
        if (index < tokens.length - 1) at += 70 + Math.random() * 40;
        if (index === 5) at += 180;
        return time;
      });
      const greetingEnd = times.at(-1) + 60;
      const nameStart = greetingEnd - 300;
      tokens.forEach((token, index) => effect(token, [{ opacity: 0 }, { opacity: 1 }], times[index], 60, 'ease-out'));
      const rise = [{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }];
      effect(hero.querySelector('.hero-name-first'), rise, nameStart, 1500);
      effect(hero.querySelector('.hero-name-last'), rise, nameStart + 150, 1500);
      effect(portrait, [{ opacity: 0, translate: '48px 0' }, { opacity: 1, translate: '0 0' }], nameStart + 300, 1750);
      effect(hero.querySelector('.hero-tagline'), [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], nameStart + 550, 1100);
      hero.querySelectorAll('.editorial-hero-actions > *').forEach((button, index) => {
        effect(button, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], nameStart + 740 + index * 120, 1000);
      });
      effect(hero.querySelector('.hero-footnote'), [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], nameStart + 950, 1050);

      // Briefly allow fonts and the image to decode before sharing one start time.
      // The portrait still has another ~1.2s before its own gradual entrance.
      const assets = [document.fonts?.ready];
      if (portrait.decode) assets.push(portrait.decode());
      await Promise.race([
        Promise.allSettled(assets),
        new Promise((resolve) => setTimeout(resolve, 180)),
      ]);
      if (ended) return;
      const greetingBounds = greeting.getBoundingClientRect();
      const caretFrames = [{ translate: '0 0', offset: 0, easing: 'steps(1, end)' }];
      tokens.forEach((token, index) => {
        const end = token.getBoundingClientRect().right - greetingBounds.left;
        caretFrames.push({ translate: `${end}px 0`, offset: times[index] / (greetingEnd + 650), easing: 'steps(1, end)' });
      });
      caretFrames.push({ ...caretFrames.at(-1), offset: 1 });
      effect(cursor, caretFrames, 0, greetingEnd + 650, 'linear');
      effect(cursor, [
        { opacity: 0, offset: 0 }, { opacity: 0.45, offset: 0.15 },
        { opacity: 0.22, offset: 0.35 }, { opacity: 0.5, offset: 0.55 },
        { opacity: 0, offset: 1 },
      ], 0, greetingEnd + 650, 'ease-in-out');
      // Wait for every paused effect's ready task before starting the group.
      // This prevents the browser from assigning a later start to a newly
      // created cursor effect while older effects are already ready.
      await Promise.all(animations.map((animation) => animation.ready));
      if (ended) return;
      requestAnimationFrame(() => {
        if (ended) return;
        try {
          const start = document.timeline.currentTime;
          animations.forEach((animation) => {
            animation.play();
            animation.startTime = start;
          });
          root.classList.remove('hero-intro-pending');
          document.addEventListener('scroll', onScroll, { passive: true });
          document.addEventListener('focusin', onFocus);
          document.addEventListener('visibilitychange', onVisibility);
          Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
        } catch (_) { finish(); }
      });
    } catch (_) { finish(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
