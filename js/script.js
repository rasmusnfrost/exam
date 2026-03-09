/**
 * LUMINA AUDIO 1.0 — script.js
 *
 * Modules (all run after DOMContentLoaded):
 *   1.  initParticles   — Particles.js background canvas
 *   2.  initHeroGSAP    — GSAP entrance animations for the hero
 *   3.  initScrollGSAP  — ScrollTrigger-powered reveal animations
 *   4.  initNavScroll   — Glassmorphism header on scroll + active link tracking
 *   5.  initMobileNav   — Hamburger menu open / close
 *   6.  initCounters    — Animated number counters in the About section
 *   7.  initForm        — Waitlist form validation and submission feedback
 *   8.  initFooterYear  — Auto-fill current year in the footer
 */

document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     2. GSAP NAVBAR ENTRANCE ANIMATION
     The <header> starts at opacity: 0 (set in CSS) so GSAP
     owns the reveal and can sequence it before the hero content.

     Timeline breakdown:
       ① Header fades in + slides down 10 px   (0.5 s)
       ② Logo fades in + slides from left      (0.45 s, overlap)
       ③ Nav links stagger in from above        (0.08 s each, overlap)

     Total perceived duration: ~0.8 s — fast enough to feel
     instant on reload, slow enough to feel intentional.
  ============================================================ */
  function initNavGSAP() {
    if (typeof gsap === 'undefined') {
      // Graceful fallback: make the header visible immediately
      const header = document.getElementById('header');
      if (header) header.style.opacity = 1;
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl
      // ① Fade the entire header in from slightly above
      .to('#header', {
        opacity: 1,
        y: 0,
        duration: 0.5,
        clearProps: 'transform' // don't leave an inline transform that fights position:fixed
      })
      // ② Logo word-mark slides in from the left
      .from('.logo', {
        opacity: 0,
        x: -18,
        duration: 0.45,
      }, '-=0.25')
      // ③ Each nav link cascades down from 10 px above
      .from('.nav-link', {
        opacity: 0,
        y: -10,
        duration: 0.4,
        stagger: 0.07,
      }, '-=0.3');
  }

  /* ============================================================
     3. GSAP HERO ENTRANCE ANIMATIONS
     Elements start hidden in CSS (opacity:0, transform applied).
     GSAP's timeline sequences them so they feel choreographed.
  ============================================================ */
  function initHeroGSAP() {
    if (typeof gsap === 'undefined') {
      document.querySelectorAll('.hero__eyebrow, .hero__heading, .hero__subheading, .hero__streaming')
        .forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Only the streaming row remains visible — fade it up from below
    tl.to('.hero__streaming', { opacity: 1, y: 0, duration: 0.85, delay: 0.5 });
  }


  /* ============================================================
     4. NAVBAR — SCROLL BEHAVIOUR + ACTIVE LINK TRACKING
     - Glassmorphism on scroll past 40px
     - Smart hide: header slides away on scroll-down, snaps back
       on any upward scroll (GSAP-powered for butter-smooth motion)
     - Scroll progress bar: CSS var --scroll-progress drives a
       scaleX on the header::after pseudo-element
     - IntersectionObserver marks the current section's nav link
  ============================================================ */
  function initNavScroll() {
    const header   = document.getElementById('header');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('main section[id]');

    let ticking = false;

    const update = () => {
      const scrollY = window.scrollY;

      // Glassmorphism
      header.classList.toggle('scrolled', scrollY > 40);

      // Scroll progress bar (CSS ::after scaleX)
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      header.style.setProperty('--scroll-progress', docH > 0 ? (scrollY / docH).toFixed(3) : '0');

      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update(); // sync on load

    // Active section tracking
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          link.removeAttribute('aria-current');
        });
        const activeLink = document.querySelector(`.nav-link[href="#${id}"]`);
        if (activeLink) activeLink.setAttribute('aria-current', 'page');
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });

    sections.forEach(section => observer.observe(section));
  }

  /* ============================================================
     5. MOBILE NAV — HAMBURGER TOGGLE
     Toggles .is-open on the menu and updates aria-expanded
     on the button. Closes the menu when a link is tapped
     or when the user clicks outside the nav.
  ============================================================ */
  function initMobileNav() {
    const toggle  = document.getElementById('navToggle');
    const menu    = document.getElementById('navMenu');
    const navLinks = menu.querySelectorAll('.nav-link');

    const openMenu  = () => { menu.classList.add('is-open');    toggle.setAttribute('aria-expanded', 'true');  };
    const closeMenu = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
    const isOpen    = () => menu.classList.contains('is-open');

    toggle.addEventListener('click', () => isOpen() ? closeMenu() : openMenu());

    // Close when a link is tapped
    navLinks.forEach(link => link.addEventListener('click', closeMenu));

    // Close on outside click
    document.addEventListener('click', e => {
      if (isOpen() && !e.target.closest('.navbar')) closeMenu();
    });

    // Close on Escape key
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen()) { closeMenu(); toggle.focus(); }
    });
  }

  /* ============================================================
     7. NEWSLETTER FORM — email sign-up
  ============================================================ */
  function initForm() {
    const form       = document.getElementById('newsletterForm');
    if (!form) return;

    const emailInput = document.getElementById('newsletterEmail');
    const errorEl    = document.getElementById('newsletterError');
    const successEl  = document.getElementById('newsletterSuccess');
    const submitBtn  = form.querySelector('[type="submit"]');

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    emailInput.addEventListener('input', () => {
      errorEl.textContent = '';
      emailInput.removeAttribute('aria-invalid');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = emailInput.value.trim();

      if (!email || !EMAIL_RE.test(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        emailInput.setAttribute('aria-invalid', 'true');
        emailInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Subscribing…';

      setTimeout(() => {
        form.querySelector('.newsletter__field').style.display = 'none';
        successEl.hidden = false;
      }, 900);
    });
  }

  /* ============================================================
     8. FOOTER YEAR
  ============================================================ */
  function initFooterYear() {
    const yearEl = document.getElementById('currentYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }


  /* ============================================================
     10. BUTTON RIPPLE — material-style click feedback
     On every click a <span class="btn__ripple"> is injected at
     the exact cursor position, expands from scale(0) → scale(4)
     via CSS keyframe, then removes itself from the DOM.
     Works on all .btn elements including the contact form submit.
  ============================================================ */
  function initRippleButtons() {
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('click', function (e) {
        // Remove any previous ripple that hasn't finished yet
        const existing = btn.querySelector('.btn__ripple');
        if (existing) existing.remove();

        const circle   = document.createElement('span');
        const diameter = Math.max(btn.clientWidth, btn.clientHeight);
        const radius   = diameter / 2;
        const rect     = btn.getBoundingClientRect();

        circle.classList.add('btn__ripple');
        circle.style.width  = circle.style.height = `${diameter}px`;
        circle.style.left   = `${e.clientX - rect.left  - radius}px`;
        circle.style.top    = `${e.clientY - rect.top   - radius}px`;

        btn.appendChild(circle);

        // Remove after animation completes (matches CSS 0.65s duration)
        setTimeout(() => circle.remove(), 700);
      });
    });
  }

  /* ============================================================
     11. PRELOADER — fade out once all resources are ready
     The .preloader element starts visible (full-screen dark overlay).
     Adding .is-loaded triggers a CSS opacity transition to 0.
     After the transition ends the element is removed from the DOM
     so it no longer affects accessibility or layout.
  ============================================================ */
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;

    const dismiss = () => {
      // Small pause so the fill bar animation completes visually
      setTimeout(() => {
        preloader.classList.add('is-loaded');
        preloader.addEventListener('transitionend', () => {
          preloader.remove();
        }, { once: true });
      }, 250);
    };

    // Use window.load so images / fonts are done; fall back if already loaded
    if (document.readyState === 'complete') {
      dismiss();
    } else {
      window.addEventListener('load', dismiss, { once: true });
    }
  }


  /* ============================================================
     10a. AMBIENT CURSOR ORB
     A soft coloured light that smoothly follows the cursor
     across the entire background, giving depth to the flat-dark
     surface. Uses lerp to lag behind the cursor — feels like
     a real light source, not a hardwired mouse offset.
  ============================================================ */
  function initAmbientLight() {
    if (window.matchMedia('(pointer: coarse)').matches) return; // skip on touch devices

    const orb = document.createElement('div');
    orb.className = 'ambient-orb';
    document.body.prepend(orb);

    let tx = 50, ty = 40; // target %
    let cx = 50, cy = 40; // current %

    document.addEventListener('mousemove', e => {
      tx = (e.clientX / window.innerWidth)  * 100;
      ty = (e.clientY / window.innerHeight) * 100;
    }, { passive: true });

    (function tick() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      // Rose near cursor, opposing slate-teal corner — mirrors the photo palette
      orb.style.background =
        `radial-gradient(ellipse 700px 550px at ${cx}% ${cy}%, rgba(176,96,112,0.08) 0%, transparent 72%),` +
        `radial-gradient(ellipse 500px 400px at ${100-cx}% ${100-cy}%, rgba(77,126,144,0.06) 0%, transparent 65%)`;
      requestAnimationFrame(tick);
    }());
  }

  /* ============================================================
     11. BACK-TO-TOP BUTTON
     Appears after the user scrolls more than 400px.
     JS toggles .is-visible (CSS handles opacity + translate).
     The HTML hidden attribute is removed on first show so the
     button is reachable by keyboard / assistive tech.
  ============================================================ */
  function initBackToTop() {
    const btn = document.getElementById('backToTop');
    if (!btn) return;

    const onScroll = () => {
      const show = window.scrollY > 400;

      if (show && btn.hidden) {
        btn.hidden = false;          // add to DOM/a11y tree
        // Allow one frame for hidden removal before starting transition
        requestAnimationFrame(() => btn.classList.add('is-visible'));
      } else if (!show) {
        btn.classList.remove('is-visible');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // check on page load (e.g. browser keeps scroll position)

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ============================================================
     13. 3D TILT — merch items & hero strip photos only
     Artist cards use the spotlight effect instead (see below).
  ============================================================ */
  function initTiltCards() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (typeof gsap === 'undefined') return;

    const cards = document.querySelectorAll('.hero__strip-img');

    cards.forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect    = card.getBoundingClientRect();
        const centerX = rect.left + rect.width  / 2;
        const centerY = rect.top  + rect.height / 2;
        const pctX    = (e.clientX - centerX) / (rect.width  / 2);
        const pctY    = (e.clientY - centerY) / (rect.height / 2);

        gsap.to(card, {
          rotateY:           pctX * 8,
          rotateX:          -pctY * 8,
          transformPerspective: 900,
          duration: 0.25,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      });

      card.addEventListener('mouseleave', () => {
        gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          duration: 0.5,
          ease: 'elastic.out(1, 0.6)',
          overwrite: 'auto'
        });
      });
    });
  }

  /* ============================================================
     13b. CURSOR SPOTLIGHT — artist cards
     A soft radial glow tracks the mouse within each card.
     CSS custom properties --spotlight-x/y drive the gradient.
  ============================================================ */
  function initCardSpotlight() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.artist-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width  * 100).toFixed(1);
        const y = ((e.clientY - rect.top)  / rect.height * 100).toFixed(1);
        card.style.setProperty('--spotlight-x', x + '%');
        card.style.setProperty('--spotlight-y', y + '%');
      });

      card.addEventListener('mouseleave', () => {
        card.style.removeProperty('--spotlight-x');
        card.style.removeProperty('--spotlight-y');
      });
    });
  }


  /* ============================================================
     EMAIL POPUP MODAL
     Shown 5 s after page load on the first visit of the session.
     sessionStorage key "lumina_modal_dismissed" prevents repeat
     shows within the same browser tab session.
     Close triggers: backdrop · × button · Escape · "No thanks"
  ============================================================ */
  function initEmailModal() {
    const modal     = document.getElementById('emailModal');
    const backdrop  = document.getElementById('emailModalBackdrop');
    const closeBtn  = document.getElementById('emailModalClose');
    const skipBtn   = document.getElementById('emailModalSkip');
    const form      = document.getElementById('emailModalForm');
    const input     = document.getElementById('emailModalInput');
    const errorEl   = document.getElementById('emailModalError');
    const successEl = document.getElementById('emailModalSuccess');
    if (!modal) return;

    const STORAGE_KEY = 'luthors_modal_dismissed';
    const EMAIL_RE    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Animate out then hide
    const closeModal = () => {
      modal.classList.add('is-closing');
      setTimeout(() => {
        modal.hidden = true;
        modal.classList.remove('is-closing');
      }, 220);
      sessionStorage.setItem(STORAGE_KEY, '1');
    };

    // Show modal
    const openModal = () => {
      modal.hidden = false;
      // Move focus into the card for accessibility
      setTimeout(() => input.focus(), 50);
    };

    // Auto-show after 5 s (skip if already dismissed this session)
    if (!sessionStorage.getItem(STORAGE_KEY)) {
      setTimeout(openModal, 5000);
    }

    // Close triggers
    closeBtn.addEventListener('click', closeModal);
    skipBtn.addEventListener('click',  closeModal);
    backdrop.addEventListener('click', closeModal);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    // Clear error on input
    input.addEventListener('input', () => {
      errorEl.textContent = '';
      input.removeAttribute('aria-invalid');
    });

    // Form submit
    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = input.value.trim();

      if (!email || !EMAIL_RE.test(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      const submitBtn = form.querySelector('[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Subscribing…';

      setTimeout(() => {
        form.hidden = true;
        successEl.hidden = false;
        sessionStorage.setItem(STORAGE_KEY, '1');
        // Auto-close after showing success
        setTimeout(closeModal, 2800);
      }, 900);
    });
  }

  /* ============================================================
     BOOT — call each module
  ============================================================ */
  initPreloader();
  initAmbientLight();
  initEmailModal();
  initNavGSAP();
  initHeroGSAP();
  initTiltCards();
  initCardSpotlight();
  initRippleButtons();
  initNavScroll();
  initMobileNav();
  initForm();
  initBackToTop();
  initFooterYear();
});
