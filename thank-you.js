const butterflyContainer = document.getElementById("butterfly-container");

const butterflySets = [
  {
    open: "images/butterflies/ruby-open.png",
    mid: "images/butterflies/ruby-mid.png",
    closed: "images/butterflies/ruby-closed.png",
  },
  {
    open: "images/butterflies/dusty-open.png",
    mid: "images/butterflies/dusty-mid.png",
    closed: "images/butterflies/dusty-closed.png",
  },
  {
    open: "images/butterflies/pink-open.png",
    mid: "images/butterflies/pink-mid.png",
    closed: "images/butterflies/pink-closed.png",
  },
];

const butterflyCount = 12;
const butterflies = [];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function createButterfly() {
  const element = document.createElement("div");
  element.className = "butterfly";

  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;

  element.appendChild(image);
  butterflyContainer.appendChild(element);

  const set = randomItem(butterflySets);
  const direction = Math.random() > 0.2 ? 1 : -1;

  const butterfly = {
    element,
    image,
    set,

    x:
      direction === 1
        ? randomBetween(-200, window.innerWidth)
        : randomBetween(0, window.innerWidth + 200),

    baseY: randomBetween(30, window.innerHeight - 100),

    direction,
    speed: randomBetween(0.18, 0.45),
    scale: randomBetween(0.65, 1.25),

    waveHeight: randomBetween(10, 28),
    waveSpeed: randomBetween(0.0012, 0.0023),
    phase: randomBetween(0, Math.PI * 2),

    driftHeight: randomBetween(6, 16),
    driftSpeed: randomBetween(0.0005, 0.001),

    rotation: randomBetween(-8, 8),

    frameIndex: 0,
    frameSequence: ["open", "mid", "closed", "mid", "open"],
    lastFrameTime: 0,
    flapSpeed: randomBetween(130, 165),

    isGliding: false,
    glideTimer: randomBetween(700, 1800),
    lastModeChange: performance.now(),

    behind: Math.random() > 0.55,
  };

  element.classList.add(butterfly.behind ? "behind" : "front");
  image.src = butterfly.set.open;

  butterflies.push(butterfly);
}

function resetButterfly(butterfly) {
  butterfly.direction = Math.random() > 0.2 ? 1 : -1;

  butterfly.x =
    butterfly.direction === 1
      ? randomBetween(-220, -80)
      : randomBetween(window.innerWidth + 80, window.innerWidth + 220);

  butterfly.baseY = randomBetween(30, window.innerHeight - 100);
  butterfly.speed = randomBetween(0.35, 0.85);
  butterfly.scale = randomBetween(0.65, 1.25);
  butterfly.waveHeight = randomBetween(10, 28);
  butterfly.waveSpeed = randomBetween(0.0012, 0.0023);
  butterfly.phase = randomBetween(0, Math.PI * 2);
  butterfly.driftHeight = randomBetween(6, 16);
  butterfly.driftSpeed = randomBetween(0.0005, 0.001);
  butterfly.rotation = randomBetween(-8, 8);

  butterfly.set = randomItem(butterflySets);
  butterfly.frameIndex = 0;
  butterfly.image.src = butterfly.set.open;

  butterfly.behind = Math.random() > 0.55;
  butterfly.element.classList.toggle("behind", butterfly.behind);
  butterfly.element.classList.toggle("front", !butterfly.behind);

  butterfly.isGliding = Math.random() > 0.45;
  butterfly.glideTimer = randomBetween(700, 1800);
  butterfly.lastModeChange = performance.now();
}

function updateWingFrame(butterfly, time) {
  if (time - butterfly.lastFrameTime < butterfly.flapSpeed) {
    return;
  }

  butterfly.frameIndex =
    (butterfly.frameIndex + 1) % butterfly.frameSequence.length;

  const frameName = butterfly.frameSequence[butterfly.frameIndex];
  butterfly.image.src = butterfly.set[frameName];
  butterfly.lastFrameTime = time;
}

function updateFlightMode(butterfly, time) {
  butterfly.isGliding = false;
}

function animateButterflies(time) {
  butterflies.forEach((butterfly) => {
    updateFlightMode(butterfly, time);
    updateWingFrame(butterfly, time);

    butterfly.x += butterfly.speed * butterfly.direction;

    const mainCurve =
      Math.sin(time * butterfly.waveSpeed + butterfly.phase) *
      butterfly.waveHeight;

    const softDrift =
      Math.cos(time * butterfly.driftSpeed + butterfly.phase) *
      butterfly.driftHeight;

    const currentY = butterfly.baseY + mainCurve + softDrift;

    const bank =
      Math.cos(time * butterfly.waveSpeed + butterfly.phase) * 10;

    const facing = butterfly.direction === 1 ? 1 : -1;

    butterfly.element.style.transform = `
      translate3d(${butterfly.x}px, ${currentY}px, 0)
      rotate(${butterfly.rotation + bank}deg)
      scaleX(${facing})
      scale(${butterfly.scale})
    `;

    if (
      butterfly.direction === 1 &&
      butterfly.x > window.innerWidth + 220
    ) {
      resetButterfly(butterfly);
    }

    if (
      butterfly.direction === -1 &&
      butterfly.x < -220
    ) {
      resetButterfly(butterfly);
    }
  });

  requestAnimationFrame(animateButterflies);
}

if (butterflyContainer) {
  for (let i = 0; i < butterflyCount; i += 1) {
    createButterfly();
  }

  requestAnimationFrame(animateButterflies);
}

window.addEventListener("resize", () => {
  butterflies.forEach((butterfly) => {
    if (butterfly.baseY > window.innerHeight - 80) {
      butterfly.baseY = randomBetween(30, window.innerHeight - 100);
    }
  });
});