const canvas = document.querySelector("#fireworks");
const context = canvas.getContext("2d");
const progressBar = document.querySelector(".scroll-progress span");
const celebrateButton = document.querySelector("#celebrate-button");
const celebrateStatus = document.querySelector("#celebrate-status");
const soundToggle = document.querySelector("#sound-toggle");
const openLetterButton = document.querySelector("#open-letter");
const letterDialog = document.querySelector("#letter-dialog");
const letterPaper = document.querySelector(".letter-paper");
let previousFocus;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const relationshipStart = new Date(2023, 5, 6, 0, 0, 0);
const clockElements = {
  years: document.querySelector("#years"),
  days: document.querySelector("#days"),
  hours: document.querySelector("#hours"),
  minutes: document.querySelector("#minutes"),
  seconds: document.querySelector("#seconds")
};

let width = 0;
let height = 0;
let pixelRatio = 1;
let scrollPosition = 0;
let lastScrollSection = -1;
let fireworksEnabled = true;
let particles = [];
let rockets = [];
let audioContext;
let fireworksTimer;

const palette = ["#ff4fa3", "#ffd166", "#62f7ff", "#735cff", "#ffffff", "#ff7a59"];

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function launchFirework(x = Math.random() * width, y = height * (0.18 + Math.random() * 0.42), force = 1) {
  if (reduceMotion.matches || !fireworksEnabled) return;

  const rocket = {
    x,
    y: height + 20,
    targetY: y,
    speed: 7 + Math.random() * 3,
    color: palette[Math.floor(Math.random() * palette.length)],
    trail: []
  };
  rockets.push(rocket);
  void force;
}

function startAutomaticFireworks() {
  clearInterval(fireworksTimer);
  if (!fireworksEnabled || reduceMotion.matches) return;

  const launch = () => {
    if (!fireworksEnabled || document.hidden) return;
    launchFirework(
      width * (0.12 + Math.random() * 0.76),
      height * (0.16 + Math.random() * 0.42)
    );
  };

  launch();
  fireworksTimer = setInterval(launch, 2200);
}

function burst(x, y, color, count = 72) {
  const radius = Math.random() * Math.PI * 2;

  for (let index = 0; index < count; index += 1) {
    const angle = radius + (Math.PI * 2 * index) / count;
    const speed = 1.5 + Math.random() * 5.5;
    const depth = 0.5 + Math.random() * 1.8;
    particles.push({
      x,
      y,
      z: depth,
      vx: Math.cos(angle) * speed * depth,
      vy: Math.sin(angle) * speed * depth,
      life: 1,
      decay: 0.008 + Math.random() * 0.012,
      color,
      size: 1 + Math.random() * 2.2
    });
  }
}

function playPop() {
  if (!fireworksEnabled || reduceMotion.matches) return;

  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(90 + Math.random() * 70, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(32, audioContext.currentTime + 0.16);
    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.16);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.17);
  } catch {
    // Audio is optional; visuals continue if a browser blocks it.
  }
}

function animate() {
  context.clearRect(0, 0, width, height);

  rockets = rockets.filter((rocket) => {
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 12) rocket.trail.shift();
    rocket.y -= rocket.speed;

    context.beginPath();
    rocket.trail.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.strokeStyle = rocket.color;
    context.globalAlpha = 0.55;
    context.lineWidth = 2;
    context.stroke();
    context.globalAlpha = 1;

    if (rocket.y <= rocket.targetY) {
      burst(rocket.x, rocket.y, rocket.color, 90);
      playPop();
      return false;
    }
    return true;
  });

  particles = particles.filter((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.035 * particle.z;
    particle.vx *= 0.992;
    particle.life -= particle.decay;

    const perspective = 420 / (420 + particle.z * 80);
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size * perspective, 0, Math.PI * 2);
    context.fillStyle = particle.color;
    context.globalAlpha = Math.max(0, particle.life);
    context.fill();
    context.globalAlpha = 1;

    return particle.life > 0;
  });

  requestAnimationFrame(animate);
}

function updateScrollEffects() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  progressBar.style.transform = `scaleX(${progress})`;
  scrollPosition = window.scrollY;

  const sectionIndex = Math.floor(window.scrollY / window.innerHeight);
  if (sectionIndex !== lastScrollSection && sectionIndex > 0) {
    lastScrollSection = sectionIndex;
    if (fireworksEnabled) {
      launchFirework(width * (0.2 + Math.random() * 0.6), height * (0.25 + Math.random() * 0.35));
      setTimeout(() => launchFirework(width * (0.25 + Math.random() * 0.5), height * (0.2 + Math.random() * 0.38)), 280);
    }
  }

  document.querySelectorAll(".hero-content, .memory-card, .wish-copy").forEach((element) => {
    const rect = element.getBoundingClientRect();
    const centerOffset = rect.top + rect.height / 2 - height / 2;
    const tilt = Math.max(-10, Math.min(10, centerOffset / 80));
    element.style.setProperty("--scroll-tilt", `${tilt}deg`);
  });

  document.querySelectorAll(".memory-ribbon").forEach((element) => {
    element.style.setProperty("--ribbon-offset", `${progress * -220}px`);
  });

  document.querySelectorAll(".photo-stack .photo").forEach((photo, index) => {
    const offset = (scrollPosition - window.innerHeight) * (0.018 + index * 0.004);
    photo.style.setProperty("--photo-offset", `${Math.max(-24, Math.min(24, offset))}px`);
  });
}

function updateLoveClock() {
  const now = new Date();
  let elapsed = now.getTime() - relationshipStart.getTime();
  if (elapsed < 0) elapsed = 0;

  let years = now.getFullYear() - relationshipStart.getFullYear();
  const anniversary = new Date(
    relationshipStart.getFullYear() + years,
    relationshipStart.getMonth(),
    relationshipStart.getDate()
  );
  if (now < anniversary) years -= 1;

  const elapsedAfterYears = now.getTime() - new Date(
    relationshipStart.getFullYear() + years,
    relationshipStart.getMonth(),
    relationshipStart.getDate()
  ).getTime();
  const days = Math.floor(elapsedAfterYears / 86400000);
  const hours = Math.floor((elapsedAfterYears % 86400000) / 3600000);
  const minutes = Math.floor((elapsedAfterYears % 3600000) / 60000);
  const seconds = Math.floor((elapsedAfterYears % 60000) / 1000);

  clockElements.years.textContent = String(years);
  clockElements.days.textContent = String(days);
  clockElements.hours.textContent = String(hours).padStart(2, "0");
  clockElements.minutes.textContent = String(minutes).padStart(2, "0");
  clockElements.seconds.textContent = String(seconds).padStart(2, "0");
}

celebrateButton.addEventListener("click", () => {
  celebrateStatus.textContent = "For you, my love.";
  if (reduceMotion.matches) {
    celebrateStatus.textContent = "The sky is celebrating you.";
    return;
  }

  for (let index = 0; index < 7; index += 1) {
    setTimeout(() => launchFirework(
      width * (0.12 + Math.random() * 0.76),
      height * (0.16 + Math.random() * 0.45)
    ), index * 180);
  }
});

soundToggle.addEventListener("click", () => {
  fireworksEnabled = !fireworksEnabled;
  soundToggle.textContent = fireworksEnabled ? "Fireworks: on" : "Fireworks: off";
  soundToggle.setAttribute("aria-pressed", String(!fireworksEnabled));
  startAutomaticFireworks();
});

function openLetter() {
  previousFocus = document.activeElement;
  letterDialog.hidden = false;
  document.body.style.overflow = "hidden";
  letterDialog.classList.remove("is-open");
  void letterDialog.offsetWidth;
  requestAnimationFrame(() => {
    letterDialog.classList.add("is-open");
  });
  if (fireworksEnabled) {
    for (let index = 0; index < 5; index += 1) {
      setTimeout(() => launchFirework(
        width * (0.12 + Math.random() * 0.76),
        height * (0.18 + Math.random() * 0.38)
      ), index * 220);
    }
  }
  letterPaper.focus();
  letterPaper.querySelector(".letter-close").focus();
}

function closeLetter() {
  letterDialog.classList.remove("is-open");
  letterDialog.hidden = true;
  document.body.style.overflow = "";
  previousFocus?.focus();
}

openLetterButton.addEventListener("click", openLetter);
letterDialog.querySelectorAll("[data-close-letter]").forEach((element) => {
  element.addEventListener("click", closeLetter);
});

document.addEventListener("keydown", (event) => {
  if (letterDialog.hidden) return;

  if (event.key === "Escape") {
    closeLetter();
  }

  if (event.key === "Tab") {
    const focusable = letterDialog.querySelectorAll("button");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInterval(fireworksTimer);
  } else {
    startAutomaticFireworks();
  }
});

window.addEventListener("resize", resizeCanvas);
window.addEventListener("scroll", updateScrollEffects, { passive: true });
window.addEventListener("pointermove", (event) => {
  if (fireworksEnabled && event.buttons === 0 && Math.random() > 0.985) {
    launchFirework(event.clientX, Math.max(80, event.clientY - 80));
  }
});
resizeCanvas();
updateScrollEffects();
animate();
updateLoveClock();
setInterval(updateLoveClock, 1000);
startAutomaticFireworks();
