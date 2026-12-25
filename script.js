// ---------- Placeholder box for any photo that's missing ----------
document.querySelectorAll('.photo img').forEach((img) => {
  const markMissing = () => img.closest('.photo').classList.add('missing');
  if (img.complete && img.naturalWidth === 0) markMissing();
  img.addEventListener('error', markMissing);
  img.addEventListener('load', () => img.closest('.photo').classList.remove('missing'));
});

const rand = (min, max) => Math.random() * (max - min) + min;

// ---------- Twinkling stars on the dark panels ----------
document.querySelectorAll('.stars').forEach((sky) => {
  const count = Math.round((sky.offsetWidth * sky.offsetHeight) / 9000) || 120;
  for (let n = 0; n < count; n++) {
    const s = document.createElement('i');
    s.style.left = rand(0, 100) + '%';
    s.style.top = rand(0, 100) + '%';
    s.style.setProperty('--s', rand(1, 2.6).toFixed(1) + 'px');
    s.style.setProperty('--d', rand(2.5, 6).toFixed(1) + 's');
    s.style.setProperty('--delay', rand(-6, 0).toFixed(1) + 's');
    sky.appendChild(s);
  }
});

// ---------- Floating specks of light on the opening panel ----------
const motes = document.querySelector('.motes');
if (motes) {
  for (let n = 0; n < 28; n++) {
    const m = document.createElement('span');
    m.style.left = rand(0, 100) + '%';
    m.style.setProperty('--s', rand(4, 12).toFixed(0) + 'px');
    m.style.setProperty('--d', rand(14, 28).toFixed(0) + 's');
    m.style.setProperty('--delay', rand(-28, 0).toFixed(0) + 's');
    m.style.setProperty('--x', rand(-80, 80).toFixed(0) + 'px');
    motes.appendChild(m);
  }
}

// ---------- Scroll engine: pop-out effects, side dots, gentle snapping ----------
const slides = [...document.querySelectorAll('.slide')];
const dotsNav = document.querySelector('.dots');
const topNav = document.querySelector('.nav');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const stacked = window.matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');

// Gallery photos pop out in order
document.querySelectorAll('.tile').forEach((t, i) => t.style.setProperty('--k', i));

// Where each panel naturally starts on the page (sticky panels don't move the layout)
let tops = [];
const measure = () => {
  const vh = window.innerHeight;
  let y = 0;
  slides.forEach((s, i) => {
    tops[i] = y;
    y += s.offsetHeight;
    // A panel taller than the screen sticks only once its bottom is reached
    s.style.top = stacked.matches ? Math.min(0, vh - s.offsetHeight) + 'px' : '';
  });
};

const dots = slides.map((slide, i) => {
  const a = document.createElement('a');
  a.href = '#' + slide.id;
  a.setAttribute('aria-label', slide.dataset.label);
  a.innerHTML = `<span>${slide.dataset.label}</span>`;
  dotsNav.appendChild(a);
  return a;
});

let activeIndex = -1;
const setActive = (i) => {
  if (i === activeIndex) return;
  activeIndex = i;
  dots.forEach((d, j) => d.classList.toggle('active', j === i));
  const dark = slides[i].classList.contains('dark');
  dotsNav.classList.toggle('on-dark', dark);
  topNav.classList.toggle('on-dark', dark);
  topNav.classList.toggle('solid', !dark && i > 0);
};

const update = () => {
  const vh = window.innerHeight;
  const y = window.scrollY;
  const enters = slides.map((s, i) => (i === 0 ? 1 : clamp01((y - (tops[i] - vh)) / vh)));
  let active = 0;
  slides.forEach((s, i) => {
    const enter = enters[i];
    const exit = i < slides.length - 1 ? enters[i + 1] : 0;
    s.style.setProperty('--enter', enter.toFixed(4));
    s.style.setProperty('--exit', exit.toFixed(4));
    if (enter > 0.3) s.classList.add('in-view');
    if (enter >= 0.5) active = i;
  });
  setActive(active);
};

let ticking = false;
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }
  scheduleSnap();
}, { passive: true });

window.addEventListener('resize', () => { measure(); update(); });
window.addEventListener('load', () => { measure(); update(); });

// Gently settle onto the nearest panel when scrolling stops between two
let snapTimer;
function scheduleSnap() {
  clearTimeout(snapTimer);
  if (!stacked.matches) return;
  snapTimer = setTimeout(() => {
    const vh = window.innerHeight;
    const y = window.scrollY;
    let best = null;
    tops.forEach((t, i) => {
      // for tall panels, its bottom edge is also a resting point
      const points = [t, t + slides[i].offsetHeight - vh];
      points.forEach((p) => {
        if (best === null || Math.abs(p - y) < Math.abs(best - y)) best = p;
      });
    });
    if (best !== null && Math.abs(best - y) > 2 && Math.abs(best - y) < vh * 0.4) {
      window.scrollTo({ top: best, behavior: 'smooth' });
    }
  }, 220);
}

// Menu links, dots and the scroll cue go to each panel's real starting point
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const i = slides.findIndex((s) => '#' + s.id === link.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault();
    window.scrollTo({ top: tops[i], behavior: 'smooth' });
  });
});

measure();
update();

// ---------- Lightbox with previous / next ----------
const lightbox = document.getElementById('lightbox');
const lbImg = lightbox.querySelector('img');
const lbCaption = lightbox.querySelector('.lightbox-caption');
const tiles = [...document.querySelectorAll('.tile')];
let current = 0;

const show = (i) => {
  const available = tiles.filter((t) => !t.classList.contains('missing'));
  if (!available.length) return;
  current = (i + available.length) % available.length;
  const tile = available[current];
  const img = tile.querySelector('img');
  lbImg.src = img.src;
  lbImg.alt = img.alt;
  lbCaption.textContent = tile.querySelector('figcaption')?.textContent || '';
};

tiles.forEach((tile) => {
  tile.addEventListener('click', () => {
    if (tile.classList.contains('missing')) return;
    const available = tiles.filter((t) => !t.classList.contains('missing'));
    show(available.indexOf(tile));
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});

const closeLightbox = () => {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
};

lightbox.querySelector('.prev').addEventListener('click', (e) => { e.stopPropagation(); show(current - 1); });
lightbox.querySelector('.next').addEventListener('click', (e) => { e.stopPropagation(); show(current + 1); });
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.classList.contains('lightbox-close')) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});
