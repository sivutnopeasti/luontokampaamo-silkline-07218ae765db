/* ============================================================
   LUONTOKAMPAAMO SILKLINE – main.js
   ============================================================ */

'use strict';

/* ------------------------------------------------------------
   1. NAVIGAATIO – scroll-tunnistus & header-tila
   ------------------------------------------------------------ */
const siteHeader = document.getElementById('site-header');

function onScroll() {
  if (window.scrollY > 40) {
    siteHeader.classList.add('scrolled');
  } else {
    siteHeader.classList.remove('scrolled');
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ------------------------------------------------------------
   2. HAMBURGER – avaa/sulje mobiilivalikko
   ------------------------------------------------------------ */
const hamburger   = document.getElementById('hamburger');
const mobileMenu  = document.getElementById('mobile-menu');
const mobileLinks = document.querySelectorAll('.mobile-link');

function openMenu() {
  hamburger.classList.add('open');
  mobileMenu.classList.add('open');
  hamburger.setAttribute('aria-expanded', 'true');
  mobileMenu.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeMenu() {
  hamburger.classList.remove('open');
  mobileMenu.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
  mobileMenu.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

hamburger.addEventListener('click', () => {
  const isOpen = hamburger.classList.contains('open');
  isOpen ? closeMenu() : openMenu();
});

mobileLinks.forEach(link => {
  link.addEventListener('click', closeMenu);
});

// Sulje ESC-näppäimellä
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && hamburger.classList.contains('open')) {
    closeMenu();
    hamburger.focus();
  }
});

/* ------------------------------------------------------------
   3. NAV-INDICATOR – liukuva alleviivauspalkki
      (hover_linkit: CSS-muuttujat --left ja --width)
   ------------------------------------------------------------ */
const navIndicator = document.getElementById('nav-indicator');
const navLinks     = document.querySelectorAll('.nav-link');
const navContainer = document.querySelector('.nav-container');

function moveIndicatorTo(el) {
  if (!el || !navIndicator) return;
  const containerRect = navContainer.getBoundingClientRect();
  const linkRect      = el.getBoundingClientRect();
  const left  = linkRect.left - containerRect.left;
  const width = linkRect.width;
  siteHeader.style.setProperty('--indicator-left',  left  + 'px');
  siteHeader.style.setProperty('--indicator-width', width + 'px');
}

function clearIndicator() {
  const active = document.querySelector('.nav-link.active');
  if (active) {
    moveIndicatorTo(active);
  } else {
    siteHeader.style.setProperty('--indicator-width', '0px');
  }
}

navLinks.forEach(link => {
  link.addEventListener('mouseenter', () => moveIndicatorTo(link));
  link.addEventListener('focus',      () => moveIndicatorTo(link));
});

navContainer.addEventListener('mouseleave', clearIndicator);

// Merkitse aktiivinen linkki scrollin mukaan
const sections = document.querySelectorAll('section[id]');

const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === '#' + id) {
          link.classList.add('active');
          moveIndicatorTo(link);
        } else {
          link.classList.remove('active');
        }
      });
    }
  });
}, {
  rootMargin: '-40% 0px -55% 0px',
  threshold: 0
});

sections.forEach(sec => sectionObserver.observe(sec));

/* ------------------------------------------------------------
   4. SCROLL REVEAL – scale 0.85→1, opacity 0→1
      IntersectionObserver, stagger 0.12 s
   ------------------------------------------------------------ */
const revealEls = document.querySelectorAll('.scroll-reveal');

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  rootMargin: '0px 0px -60px 0px',
  threshold: 0.08
});

// Laskuri ryhmittäin: nollaa stagger per parent-container
(function setupStagger() {
  const parents = new Map();

  revealEls.forEach(el => {
    const parent = el.parentElement;
    if (!parents.has(parent)) parents.set(parent, 0);
    const idx = parents.get(parent);
    el.style.transitionDelay = (idx * 0.12) + 's';
    parents.set(parent, idx + 1);
    revealObserver.observe(el);
  });
})();

/* ------------------------------------------------------------
   5. STAT-PALKIT – täyttyvät kun näkyvät (luvut_stats)
      width 0→100%, transition 1.2s ease-out
   ------------------------------------------------------------ */
const statBars    = document.querySelectorAll('.stat-bar');
const statNumbers = document.querySelectorAll('.stat-number');

function animateNumber(el, target, suffix) {
  const duration = 1400;
  const start    = performance.now();
  const from     = 0;

  function tick(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // ease-out cubic
    const eased    = 1 - Math.pow(1 - progress, 3);
    const current  = from + (target - from) * eased;

    if (Number.isInteger(target)) {
      el.textContent = Math.round(current) + (suffix || '');
    } else {
      el.textContent = current.toFixed(1) + (suffix || '');
    }

    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

const statsObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;

    // Palkit
    statBars.forEach(bar => {
      const targetWidth = bar.getAttribute('data-width') || '0';
      bar.style.width = targetWidth + '%';
    });

    // Numerot
    statNumbers.forEach(el => {
      const targetAttr = el.getAttribute('data-target');
      const suffix     = el.getAttribute('data-suffix') || '';

      if (targetAttr !== null) {
        const target = parseFloat(targetAttr);
        animateNumber(el, target, suffix);
      }
      // Jos data-target ei ole asetettu (esim. 4.5★), jätetään staattinen teksti
    });

    statsObserver.disconnect();
  });
}, { threshold: 0.3 });

const statsSection = document.querySelector('.stats-section');
if (statsSection) statsObserver.observe(statsSection);

/* ------------------------------------------------------------
   6. YHTEYDENOTTOLOMAKE – validointi & lähetys
      (lomake: focus → vihreä reuna, virhe → punainen)
   ------------------------------------------------------------ */
const form       = document.getElementById('yhteys-form');
const formStatus = document.getElementById('form-status');
const submitBtn  = document.getElementById('submit-btn');

function showStatus(type, message) {
  formStatus.textContent  = message;
  formStatus.className    = 'form-status ' + type;
}

function clearStatus() {
  formStatus.textContent = '';
  formStatus.className   = 'form-status';
}

function setLoading(loading) {
  const btnText   = submitBtn.querySelector('.btn-text');
  const btnLoader = submitBtn.querySelector('.btn-loader');
  submitBtn.disabled    = loading;
  btnText.style.display  = loading ? 'none' : '';
  btnLoader.style.display = loading ? 'flex' : 'none';
}

function validateField(field) {
  const val = field.value.trim();

  if (field.required && val === '') {
    field.classList.add('error');
    return false;
  }

  if (field.type === 'email' && val !== '') {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(val)) {
      field.classList.add('error');
      return false;
    }
  }

  if (field.type === 'tel' && field.required) {
    const telRe = /^[\d\s\+\-\(\)]{6,15}$/;
    if (!telRe.test(val)) {
      field.classList.add('error');
      return false;
    }
  }

  field.classList.remove('error');
  return true;
}

// Reaaliaikainen validointi blur-tapahtumassa
if (form) {
  const inputs = form.querySelectorAll('input, textarea, select');

  inputs.forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      if (input.classList.contains('error')) validateField(input);
    });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearStatus();

    // Validoi kaikki kentät
    let valid = true;
    inputs.forEach(input => {
      if (!validateField(input)) valid = false;
    });

    if (!valid) {
      showStatus('error', 'Tarkista pakolliset kentät (Nimi ja Puhelin).');
      const firstError = form.querySelector('.error');
      if (firstError) firstError.focus();
      return;
    }

    setLoading(true);

    try {
      const data     = new FormData(form);
      const response = await fetch(form.action, {
        method:  'POST',
        body:    data,
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        showStatus('success', 'Viestisi on lähetetty! Otamme yhteyttä pian.');
        form.reset();
        inputs.forEach(i => i.classList.remove('error'));
      } else {
        const json = await response.json().catch(() => ({}));
        if (json.errors) {
          showStatus('error', json.errors.map(err => err.message).join(', '));
        } else {
          showStatus('error', 'Lähetys epäonnistui. Soita suoraan: 040 0450902.');
        }
      }
    } catch {
      showStatus('error', 'Verkkovirhe. Tarkista yhteys tai soita: 040 0450902.');
    } finally {
      setLoading(false);
    }
  });
}

/* ------------------------------------------------------------
   7. SUJUVA ANKKURINAVIGOINTI – offset nav-korkeus
   ------------------------------------------------------------ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const href = anchor.getAttribute('href');
    if (href === '#') return;

    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();

    const navHeight = siteHeader.offsetHeight;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 8;

    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ------------------------------------------------------------
   8. HERO-TEKSTI – animaatio on CSS:ssä,
      varmistetaan että animaatio käynnistyy myös
      cached-sivulla (bfcache paluu)
   ------------------------------------------------------------ */
window.addEventListener('pageshow', e => {
  if (e.persisted) {
    const heroTitle = document.querySelector('.hero-title');
    const heroEls   = document.querySelectorAll(
      '.hero-eyebrow, .hero-sub, .hero-actions, .hero-meta'
    );

    if (heroTitle) {
      heroTitle.style.animation = 'none';
      void heroTitle.offsetHeight;
      heroTitle.style.animation = '';
    }

    heroEls.forEach(el => {
      el.style.animation = 'none';
      void el.offsetHeight;
      el.style.animation = '';
    });
  }
});

/* ------------------------------------------------------------
   9. KUMPPANILOGOT – varmista hover toimii touch-laitteilla
   ------------------------------------------------------------ */
document.querySelectorAll('.partner-logo').forEach(logo => {
  logo.addEventListener('touchstart', () => {
    logo.classList.add('touched');
    setTimeout(() => logo.classList.remove('touched'), 600);
  }, { passive: true });
});

/* ------------------------------------------------------------
   10. PREFERS-REDUCED-MOTION – poista animaatiot
   ------------------------------------------------------------ */
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function applyReducedMotion(reduced) {
  if (reduced) {
    // Näytä kaikki scroll-reveal elementit välittömästi
    revealEls.forEach(el => {
      el.style.transition = 'none';
      el.style.transitionDelay = '0s';
      el.classList.add('visible');
    });

    // Pysäytä stat-palkkien animaatio
    statBars.forEach(bar => {
      bar.style.transition = 'none';
    });
  }
}

applyReducedMotion(prefersReduced.matches);
prefersReduced.addEventListener('change', e => applyReducedMotion(e.matches));

/* ------------------------------------------------------------
   11. RESIZE – päivitä nav-indicator sijainti
   ------------------------------------------------------------ */
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const active = document.querySelector('.nav-link.active');
    if (active) moveIndicatorTo(active);
  }, 150);
}, { passive: true });