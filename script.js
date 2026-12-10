// Native links remain available when JavaScript is unavailable.
(() => {
  // Account for the actual navigation height, including text zoom and wrapping.
  const header = document.querySelector('.portfolio-home .site-header');
  const sizeHero = () => {
    if (!header || document.querySelector('#menuToggle')?.getAttribute('aria-expanded') === 'true') return;
    header.closest('.portfolio-home').style.setProperty('--site-header-height', `${header.getBoundingClientRect().height}px`);
  };
  if (header) {
    sizeHero();
    if ('ResizeObserver' in window) new ResizeObserver(sizeHero).observe(header);
    else window.addEventListener('resize', sizeHero, { passive: true });

    let scrollFrame = null;
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
      scrollFrame = null;
    };
    updateHeader();
    window.addEventListener('scroll', () => {
      if (scrollFrame === null) scrollFrame = requestAnimationFrame(updateHeader);
    }, { passive: true });
  }
  const menuToggle = document.querySelector('#menuToggle');
  const navLinks = document.querySelector('#navLinks');
  if (menuToggle && navLinks) {
    const mobile = window.matchMedia('(max-width: 1100px)');
    function setOpen(open, returnFocus = false) {
      navLinks.classList.toggle('active', open);
      header?.classList.toggle('menu-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      if (returnFocus) menuToggle.focus();
    }
    menuToggle.hidden = false;
    navLinks.classList.add('menu-ready');
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      setOpen(open);
      if (open && mobile.matches) navLinks.querySelector('a').focus();
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setOpen(false);
        // Move focus to the destination before the mobile links become hidden.
        const target = document.querySelector(link.hash);
        if (target) {
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      });
    });
    document.addEventListener('click', (event) => {
      if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });
    document.addEventListener('focusin', (event) => {
      if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) setOpen(false);
    });
    const resetMenu = () => setOpen(false);
    if (mobile.addEventListener) mobile.addEventListener('change', resetMenu);
    else if (mobile.addListener) mobile.addListener(resetMenu);
  }

  // Menu enhancement changes the mobile header height. Settle the hero before
  // measuring reveal positions, rather than waiting for ResizeObserver's frame.
  sizeHero();

  // Original main-branch reveal: 28px, opacity 0 → 1, 0.8s ease.
  // Observe stationary sections; only their contents receive the vertical slide.
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section:not(.editorial-hero)')];
  const savedTransitions = new Map();
  let revealObserver;
  let aboutRevealObserver;
  let resetObserver;
  let generation = 0;

  function restoreReveals() {
    generation += 1;
    revealObserver?.disconnect();
    aboutRevealObserver?.disconnect();
    resetObserver?.disconnect();
    sections.forEach((section) => {
      section.classList.remove('scroll-reveal-ready', 'scroll-reveal-reset');
    });
    savedTransitions.forEach((value, element) => {
      if (value) element.style.setProperty('transition', value);
      else element.style.removeProperty('transition');
    });
    savedTransitions.clear();
  }

  function addRevealTransition(element, property) {
    if (!savedTransitions.has(element)) {
      savedTransitions.set(element, element.style.getPropertyValue('transition'));
    }
    // Append just the reveal property, retaining the existing hover transitions.
    element.style.transition = `${getComputedStyle(element).transition}, ${property} 0.8s ease`;
  }

  function configureReveals() {
    restoreReveals();
    if (motion.matches || !('IntersectionObserver' in window)) return;
    const currentGeneration = generation;
    try {
      const entryInset = Math.min(96, Math.max(64, Math.round(window.innerHeight * 0.1)));
      const about = sections.find((section) => section.id === 'about');
      const aboutStyle = about ? getComputedStyle(about) : null;
      const aboutTopInset = entryInset + (parseFloat(aboutStyle?.paddingBottom) || 0);
      const aboutBottomInset = entryInset + (parseFloat(aboutStyle?.paddingTop) || 0);
      const revealEntries = (entries) => {
        if (currentGeneration !== generation) return;
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) target.classList.remove('scroll-reveal-reset');
        });
      };
      revealObserver = new IntersectionObserver(revealEntries, {
        root: document, threshold: 0, rootMargin: `-${entryInset}px 0px -${entryInset}px 0px`
      });

      // Reset only once the entire stable section has passed a 96px exit buffer.
      // Reversing sooner leaves the current transition alone, avoiding edge jitter.
      resetObserver = new IntersectionObserver((entries) => {
        if (currentGeneration !== generation) return;
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) {
            const bounds = target.getBoundingClientRect();
            const outsideBuffer = bounds.top >= window.innerHeight + 96 || bounds.bottom <= -96;
            const focusedControl = target !== document.activeElement && target.contains(document.activeElement);
            if (outsideBuffer && !focusedControl) target.classList.add('scroll-reveal-reset');
          }
        });
      }, { root: document, threshold: 0, rootMargin: '96px 0px 96px 0px' });

      // About has generous editorial padding. Observe its stationary section,
      // but wait until the text—not just that empty padding—enters the screen.
      aboutRevealObserver = new IntersectionObserver(revealEntries, {
        root: document, threshold: 0, rootMargin: `-${aboutTopInset}px 0px -${aboutBottomInset}px 0px`
      });

      // Set up both observers before opting into hidden states. If setup fails,
      // the catch below restores every element to its visible CSS defaults.
      sections.forEach((section) => {
        (section.id === 'about' ? aboutRevealObserver : revealObserver).observe(section);
        resetObserver.observe(section);
        addRevealTransition(section, 'opacity');
        [...section.children].forEach((child) => {
          if (!child.classList.contains('hero-geometry')) addRevealTransition(child, 'translate');
        });
      });
      sections.forEach((section) => {
        const bounds = section.getBoundingClientRect();
        section.classList.add('scroll-reveal-ready');
        // Never make already-visible content disappear during initialization,
        // anchor loads, or a runtime motion-preference change.
        const entryEdge = window.innerHeight - (section.id === 'about' ? aboutBottomInset : entryInset);
        if ((bounds.top >= entryEdge || bounds.bottom <= 0) &&
            !section.contains(document.activeElement)) {
          section.classList.add('scroll-reveal-reset');
        }
      });
    } catch (_) {
      restoreReveals();
    }
  }

  document.addEventListener('focusin', (event) => {
    const section = event.target.closest?.('.scroll-reveal-ready');
    section?.classList.remove('scroll-reveal-reset');
  });
  if (motion.addEventListener) motion.addEventListener('change', configureReveals);
  else if (motion.addListener) motion.addListener(configureReveals);
  configureReveals();

  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
})();


// ==========================================
// Contact Form — Custom Thank You Redirect
// ==========================================

(() => {
  const form = document.querySelector(
    'form[action="https://formspree.io/f/mbdnplgo"]'
  );

  if (!form) return;

  let submitting = false;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (submitting) return;

    submitting = true;

    const button = form.querySelector('[type="submit"]');

    if (button) button.disabled = true;

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: {
          Accept: "application/json"
        }
      });

      if (response.ok) {
        window.location.href = "thank-you.html";
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (error) {
      alert("Unable to send your message. Please try again.");
    } finally {
      submitting = false;

      if (button) button.disabled = false;
    }
  });
})();
