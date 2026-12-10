
const butterflyContainer = document.getElementById("butterfly-container");

const assetPath = "images/butterflies/new-butterflies/";

const butterflySets = ["beige", "brown", "rose"].map(color => ({
  open: `${assetPath}${color}_open.png`,
  mid: `${assetPath}${color}_angled.png`,
  closed: `${assetPath}${color}_side.png`
}));

const butterflies = [];
const butterflyCount = window.innerWidth < 600 ? 7 : 12;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const frameSequence = ["open", "mid", "closed", "mid"];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function resetButterfly(b, initial = false) {
  b.direction = Math.random() > 0.35 ? 1 : -1;

  b.x = initial
    ? randomBetween(-100, window.innerWidth)
    : b.direction === 1
      ? -180
      : window.innerWidth + 180;

  b.baseY = randomBetween(15, Math.max(20, window.innerHeight - 110));
  b.speed = randomBetween(24, 55);
  b.scale = randomBetween(0.65, 1.15);

  b.waveHeight = randomBetween(15, 40);
  b.waveSpeed = randomBetween(0.8, 1.6);
  b.phase = randomBetween(0, Math.PI * 2);

  b.rotation = randomBetween(-12, 12);
  b.set = randomItem(butterflySets);

  b.frameIndex = 0;
  b.flapSpeed = randomBetween(100, 150);
  b.lastFrameTime = performance.now();

  b.isGliding = false;
  b.nextModeChange = performance.now() + randomBetween(900, 2400);

  b.behind = Math.random() > 0.5;

  b.element.classList.toggle("behind", b.behind);
  b.element.classList.toggle("front", !b.behind);

  b.image.src = b.set.open;
}

function createButterfly() {
  const element = document.createElement("div");
  element.className = "butterfly";
  element.setAttribute("aria-hidden", "true");

  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;

  element.appendChild(image);
  butterflyContainer.appendChild(element);

  const butterfly = { element, image };

  resetButterfly(butterfly, true);
  butterflies.push(butterfly);
}

function updateFlightMode(b, time) {
  if (time < b.nextModeChange) return;

  b.isGliding = !b.isGliding;

  b.nextModeChange = time + (
    b.isGliding
      ? randomBetween(600, 1600)
      : randomBetween(1200, 3000)
  );

  if (b.isGliding) {
    b.image.src = b.set.open;
  } else {
    b.frameIndex = 0;
    b.lastFrameTime = time;
  }
}

function updateWingFrame(b, time) {
  if (b.isGliding) return;

  if (time - b.lastFrameTime >= b.flapSpeed) {
    b.frameIndex = (b.frameIndex + 1) % frameSequence.length;
    b.image.src = b.set[frameSequence[b.frameIndex]];
    b.lastFrameTime = time;
  }
}

let lastTime = null;

function animateButterflies(time) {
  const delta = lastTime === null
    ? 0
    : Math.min((time - lastTime) / 1000, 0.05);

  lastTime = time;

  butterflies.forEach(b => {
    updateFlightMode(b, time);
    updateWingFrame(b, time);

    const speed = b.isGliding ? b.speed * 0.8 : b.speed;

    b.x += speed * delta * b.direction;

    const t = time / 1000;

    const wave =
      Math.sin(t * b.waveSpeed + b.phase) * b.waveHeight;

    const drift =
      Math.cos(t * 0.45 + b.phase) * 12;

    const y = b.baseY + wave + drift;

    const bank =
      Math.cos(t * b.waveSpeed + b.phase) * 8;

    b.element.style.transform = `
      translate3d(${b.x}px, ${y}px, 0)
      rotate(${b.rotation + bank}deg)
      scaleX(${b.direction})
      scale(${b.scale})
    `;

    if (
      (b.direction === 1 && b.x > window.innerWidth + 180) ||
      (b.direction === -1 && b.x < -180)
    ) {
      resetButterfly(b);
    }
  });

  if (!reducedMotion.matches) {
    requestAnimationFrame(animateButterflies);
  }
}

async function initializeButterflies() {
  if (!butterflyContainer || reducedMotion.matches) return;

  // Preload every wing position to prevent flickering.
  const paths = butterflySets.flatMap(set => Object.values(set));

  try {
    await Promise.all(paths.map(src => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = () => reject(new Error(`Missing image: ${src}`));
      img.src = src;
    })));
  } catch (error) {
    console.error(error);
    return;
  }

  if (reducedMotion.matches) return;

  for (let i = 0; i < butterflyCount; i++) {
    createButterfly();
  }

  requestAnimationFrame(animateButterflies);
}

initializeButterflies();

window.addEventListener("resize", () => {
  butterflies.forEach(b => {
    b.baseY = Math.min(
      b.baseY,
      Math.max(15, window.innerHeight - 110)
    );
  });
});
