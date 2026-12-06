/**
 * KRUSHNA BAGUL — MAIN INTERACTION CONTROLLER
 * Navigation, Smooth Scrolling, Section Reveal, Mobile Menu
 */

(function () {
  'use strict';

  // DOM Elements
  const navHeader = document.querySelector('.nav-header');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const navIndicator = document.querySelector('.nav-active-indicator');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const navBackdrop = document.getElementById('nav-backdrop');
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const lightSections = ['about', 'skills', 'projects', 'experience', 'achievements', 'contact']
    .map(id => document.getElementById(id))
    .filter(Boolean);
  const rootEl = document.documentElement;
  const heroSection = document.getElementById('hero');
  const heroScrollCue = document.getElementById('hero-scroll-cue');
  const aboutEl = document.getElementById('about');
  const aboutStage = document.querySelector('.about-portrait-stage');
  const geoOffset = document.querySelector('.portrait-geo-offset');
  const geoDots = document.querySelector('.portrait-geo-dots');
  const floatChip = document.querySelector('.about-float-chip');
  const journeyTimeline = document.getElementById('journey-timeline');
  const timelineRailFill = document.getElementById('timeline-rail-fill');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = motionQuery.matches;
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) clearParallax();
    });
  }

  function clearParallax() {
    rootEl.style.setProperty('--hero-fade', '0');
    rootEl.style.setProperty('--about-fade', '1');
    if (heroSection) heroSection.classList.remove('is-past');
    [geoOffset, geoDots, floatChip].forEach(el => {
      if (el) el.style.setProperty('--px-y', '0px');
    });
  }

  // Sliding Desktop Active Nav Indicator
  function updateNavIndicator(activeLink) {
    if (!navIndicator || !navMenu) return;
    if (!activeLink || window.innerWidth <= 768) {
      navIndicator.style.opacity = '0';
      return;
    }
    const left = activeLink.offsetLeft;
    const width = activeLink.offsetWidth;
    navIndicator.style.opacity = '1';
    navIndicator.style.transform = `translate3d(${left}px, 0, 0) scaleX(${width})`;
  }

  // Mobile Menu Drawer Helpers
  function setMobileMenuOpen(isOpen, restoreFocus) {
    if (!navMenu || !mobileToggle) return;
    navMenu.classList.toggle('open', isOpen);
    mobileToggle.classList.toggle('is-open', isOpen);
    mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (navBackdrop) navBackdrop.classList.toggle('open', isOpen);
    document.body.classList.toggle('nav-open', isOpen);
    if (!isOpen && restoreFocus) {
      mobileToggle.focus();
    }
  }

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      const nextState = !navMenu.classList.contains('open');
      setMobileMenuOpen(nextState, false);
    });

    if (navBackdrop) {
      navBackdrop.addEventListener('click', () => setMobileMenuOpen(false, false));
    }

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (navMenu.classList.contains('open')) {
          setMobileMenuOpen(false, false);
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('open')) {
        setMobileMenuOpen(false, true);
      }
    });
  }

  // Unified rAF Scroll Pipeline (Sticky Nav, Active Link, Indicator, Timeline, Subtle Parallax)
  let scrollRafPending = false;
  let lastActiveId = '';

  function updateOnScroll() {
    scrollRafPending = false;
    const scrollY = window.scrollY;
    const vh = window.innerHeight || 800;

    // 1. Sticky navbar state + hero scroll cue
    if (navHeader) {
      navHeader.classList.toggle('scrolled', scrollY > 40);
    }
    if (heroScrollCue) {
      heroScrollCue.classList.toggle('is-hidden', scrollY > 90);
    }

    // 2. Active section tracking (getBoundingClientRect handles sticky #hero safely)
    let currentSection = 'hero';
    const refViewportY = Math.max(120, vh * 0.36);
    const atPageBottom = scrollY + vh >= document.documentElement.scrollHeight - 24;

    if (atPageBottom && sections.length > 0) {
      currentSection = sections[sections.length - 1].id;
    } else {
      for (let i = sections.length - 1; i >= 1; i--) {
        const sec = sections[i];
        if (sec.getBoundingClientRect().top <= refViewportY) {
          currentSection = sec.id;
          break;
        }
      }
    }

    let activeLinkEl = null;
    navLinks.forEach(link => {
      const isMatch = link.getAttribute('href') === `#${currentSection}`;
      link.classList.toggle('active', isMatch);
      if (isMatch) activeLinkEl = link;
    });

    if (currentSection !== lastActiveId) {
      lastActiveId = currentSection;
    }
    updateNavIndicator(activeLinkEl);

    // 3. Light theme adaptation when navbar sits over editorial sections (or bright About fade)
    const lightRects = lightSections.map(el => el.getBoundingClientRect());
    if (navHeader) {
      const overLight = lightRects.some((r, idx) => {
        const threshold = idx === 0 ? 110 : 72;
        return r.top <= threshold && r.bottom >= 72;
      });
      navHeader.classList.toggle('on-light', overLight);
    }

    // 4. Journey timeline fill scaleY
    let railProgress = null;
    if (journeyTimeline && timelineRailFill) {
      const rect = journeyTimeline.getBoundingClientRect();
      const triggerY = vh * 0.68;
      railProgress = Math.max(0, Math.min(1, (triggerY - rect.top) / Math.max(1, rect.height)));
    }

    // 5. Smoothstep scroll crossfade (Hero slowly becomes faint -> About displays from dim to bright)
    let heroFade = 0;
    let aboutFade = 1;
    let aboutTop = 0;
    let aboutProgress = null;
    if (!prefersReducedMotion) {
      const rawHero = Math.max(0, Math.min(1, scrollY / Math.max(1, vh * 0.72)));
      heroFade = rawHero * rawHero * (3 - 2 * rawHero);
      if (aboutEl) {
        aboutTop = aboutEl.getBoundingClientRect().top;
        const rawAbout = Math.max(0, Math.min(1, (vh * 0.96 - aboutTop) / Math.max(1, vh * 0.74)));
        aboutFade = rawAbout * rawAbout * (3 - 2 * rawAbout);
      }
      if (aboutStage) {
        const stageRect = aboutStage.getBoundingClientRect();
        if (stageRect.bottom > 0 && stageRect.top < vh) {
          const centerOffset = (stageRect.top + stageRect.height * 0.5 - vh * 0.5) / vh;
          aboutProgress = Math.max(-1, Math.min(1, centerOffset));
        }
      }
    }

    // Write styles in batch after all reads
    rootEl.style.setProperty('--hero-fade', heroFade.toFixed(3));
    rootEl.style.setProperty('--about-fade', aboutFade.toFixed(3));
    if (heroSection) {
      heroSection.classList.toggle('is-past', !prefersReducedMotion && aboutFade >= 0.995 && aboutTop <= 10);
    }
    if (railProgress !== null && timelineRailFill) {
      timelineRailFill.style.transform = `scaleY(${railProgress.toFixed(3)})`;
    }
    if (aboutProgress !== null) {
      if (geoOffset) geoOffset.style.setProperty('--px-y', `${(aboutProgress * 16).toFixed(1)}px`);
      if (geoDots) geoDots.style.setProperty('--px-y', `${(aboutProgress * -12).toFixed(1)}px`);
      if (floatChip) floatChip.style.setProperty('--px-y', `${(aboutProgress * -18).toFixed(1)}px`);
    }
  }

  function requestScrollUpdate() {
    if (!scrollRafPending) {
      scrollRafPending = true;
      requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && navMenu && navMenu.classList.contains('open')) {
      setMobileMenuOpen(false, false);
    }
    requestScrollUpdate();
  }, { passive: true });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestScrollUpdate());
  }
  updateOnScroll();

  // Smooth Scroll Anchor Handling with Sticky Header Offset
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        if (navMenu && navMenu.classList.contains('open')) {
          setMobileMenuOpen(false, false);
        }
        const navOffset = targetId === '#hero'
          ? 0
          : (navHeader ? Math.round(navHeader.getBoundingClientRect().height) : 72);
        const top = targetId === '#hero'
          ? 0
          : Math.max(0, targetElement.getBoundingClientRect().top + window.scrollY - navOffset);
        window.scrollTo({
          top,
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      }
    });
  });

  // Shared Single-Play IntersectionObserver Helper
  function observeOnce(elements, className, options) {
    const list = Array.from(elements || []);
    if (list.length === 0) return;
    if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
      list.forEach(el => el.classList.add(className));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add(className);
          observer.unobserve(entry.target);
        }
      });
    }, options);
    list.forEach(el => observer.observe(el));
  }

  // Editorial Section Headers, Seam Accents, About, Skills, Projects, Journey, Achievements, Footer
  observeOnce(
    document.querySelectorAll('.skills-editorial-header, .projects-editorial-header, .journey-editorial-header, .achievements-editorial-header'),
    'in-view',
    { threshold: 0.16, rootMargin: '0px 0px -36px 0px' }
  );
  observeOnce(
    document.querySelectorAll('#skills, #projects, #experience, #achievements, #contact'),
    'section-seam-active',
    { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
  );
  observeOnce(document.querySelectorAll('#about'), 'about-in-view', { threshold: 0.16, rootMargin: '0px 0px -40px 0px' });
  observeOnce(document.querySelectorAll('.skills-group'), 'in-view', { threshold: 0.14, rootMargin: '0px 0px -30px 0px' });
  observeOnce(document.querySelectorAll('.editorial-project-card'), 'in-view', { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
  observeOnce(document.querySelectorAll('.timeline-entry'), 'in-view', { threshold: 0.16, rootMargin: '0px 0px -40px 0px' });
  observeOnce(document.querySelectorAll('.achievement-card'), 'in-view', { threshold: 0.14, rootMargin: '0px 0px -30px 0px' });
  observeOnce(document.querySelectorAll('.footer.footer-charcoal'), 'footer-in-view', { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });

  const certTriggers = Array.from(document.querySelectorAll('.cert-preview-trigger'));
  const certLightbox = document.getElementById('cert-lightbox');
  const certStage = document.getElementById('cert-lightbox-stage');
  const certVisual = document.getElementById('cert-modal-visual');
  const certOrg = document.getElementById('cert-modal-org');
  const certYear = document.getElementById('cert-modal-year');
  const certTitle = document.getElementById('cert-modal-title');
  const certDesc = document.getElementById('cert-modal-desc');
  const certPrev = document.getElementById('cert-prev-btn');
  const certNext = document.getElementById('cert-next-btn');
  const certClose = document.getElementById('cert-close-btn');
  const certBackdrop = document.getElementById('cert-lightbox-backdrop');

  if (certLightbox && certTriggers.length > 0) {
    let activeCertIdx = 0;
    let lastFocused = null;

    function populateCertModal(idx) {
      activeCertIdx = (idx + certTriggers.length) % certTriggers.length;
      const trigger = certTriggers[activeCertIdx];
      if (certOrg) certOrg.textContent = trigger.dataset.achOrg || '';
      if (certYear) certYear.textContent = trigger.dataset.achYear || '';
      if (certTitle) certTitle.textContent = trigger.dataset.achTitle || '';
      if (certDesc) certDesc.textContent = trigger.dataset.achDesc || '';

      if (certVisual) {
        const imgEl = trigger.querySelector('img');
        certVisual.innerHTML = '';
        if (imgEl && imgEl.getAttribute('src')) {
          const clone = document.createElement('img');
          clone.src = imgEl.src;
          clone.alt = imgEl.alt || (trigger.dataset.achTitle || 'Certificate preview');
          certVisual.appendChild(clone);
        } else {
          const pill = document.createElement('span');
          pill.className = 'cert-placeholder-pill';
          pill.textContent = 'CERTIFICATE / EVENT IMAGE PLACEHOLDER';
          const note = document.createElement('span');
          note.className = 'cert-placeholder-hint';
          note.textContent = 'Provide your actual certificate or event image to display it here in full resolution.';
          certVisual.appendChild(pill);
          certVisual.appendChild(note);
        }
      }
    }

    function switchCert(idx) {
      if (!certStage) {
        populateCertModal(idx);
        return;
      }
      certStage.classList.add('is-switching');
      setTimeout(() => {
        populateCertModal(idx);
        certStage.classList.remove('is-switching');
      }, 180);
    }

    function openCertModal(idx, opener) {
      lastFocused = opener || document.activeElement;
      populateCertModal(idx);
      certLightbox.classList.add('open');
      certLightbox.setAttribute('aria-hidden', 'false');
      if (certClose) certClose.focus();
    }

    function closeCertModal() {
      certLightbox.classList.remove('open');
      certLightbox.setAttribute('aria-hidden', 'true');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    certTriggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => openCertModal(idx, btn));
    });
    if (certPrev) certPrev.addEventListener('click', () => switchCert(activeCertIdx - 1));
    if (certNext) certNext.addEventListener('click', () => switchCert(activeCertIdx + 1));
    if (certClose) certClose.addEventListener('click', closeCertModal);
    if (certBackdrop) certBackdrop.addEventListener('click', closeCertModal);

    window.addEventListener('keydown', (e) => {
      if (!certLightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeCertModal();
      if (e.key === 'ArrowLeft') switchCert(activeCertIdx - 1);
      if (e.key === 'ArrowRight') switchCert(activeCertIdx + 1);
    });
  }

  // ============================================================
  // CONTACT: SCROLL REVEAL, VALIDATION & HONEST SUBMISSION
  // ============================================================
  observeOnce(document.querySelectorAll('#contact'), 'in-view', {
    threshold: 0.14,
    rootMargin: '0px 0px -30px 0px'
  });

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const subjectInput = document.getElementById('contact-subject');
    const messageInput = document.getElementById('contact-message');
    const submitBtn = document.getElementById('contact-submit-btn');
    const statusEl = document.getElementById('contact-form-status');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setFieldError(input, errId, msg) {
      const errEl = document.getElementById(errId);
      if (input) {
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg) input.setAttribute('aria-describedby', errId);
        else input.removeAttribute('aria-describedby');
      }
      if (errEl) errEl.textContent = msg || '';
    }

    function clearStatus() {
      if (!statusEl) return;
      statusEl.className = 'form-status-banner';
      statusEl.textContent = '';
    }

    function showStatus(type, text, mailtoHref) {
      if (!statusEl) return;
      statusEl.className = `form-status-banner is-visible ${type}`;
      statusEl.textContent = '';
      const p = document.createElement('span');
      p.textContent = text;
      statusEl.appendChild(p);
      if (mailtoHref) {
        const br = document.createElement('br');
        const a = document.createElement('a');
        a.href = mailtoHref;
        a.className = 'form-mailto-fallback';
        a.textContent = 'Open pre-filled email to kgbagul246@gmail.com →';
        statusEl.appendChild(br);
        statusEl.appendChild(a);
      }
    }

    function validateForm() {
      let valid = true;
      const nameVal = (nameInput?.value || '').trim();
      const emailVal = (emailInput?.value || '').trim();
      const subjectVal = (subjectInput?.value || '').trim();
      const messageVal = (messageInput?.value || '').trim();

      if (!nameVal) {
        setFieldError(nameInput, 'error-name', 'Please enter your name.');
        valid = false;
      } else {
        setFieldError(nameInput, 'error-name', '');
      }

      if (!emailVal) {
        setFieldError(emailInput, 'error-email', 'Please enter your email address.');
        valid = false;
      } else if (!emailRegex.test(emailVal)) {
        setFieldError(emailInput, 'error-email', 'Please enter a valid email address.');
        valid = false;
      } else {
        setFieldError(emailInput, 'error-email', '');
      }

      if (!subjectVal) {
        setFieldError(subjectInput, 'error-subject', 'Please enter a subject.');
        valid = false;
      } else {
        setFieldError(subjectInput, 'error-subject', '');
      }

      if (!messageVal) {
        setFieldError(messageInput, 'error-message', 'Please enter a message.');
        valid = false;
      } else {
        setFieldError(messageInput, 'error-message', '');
      }

      return { valid, nameVal, emailVal, subjectVal, messageVal };
    }

    [nameInput, emailInput, subjectInput, messageInput].forEach(el => {
      if (el) {
        el.addEventListener('input', () => {
          clearStatus();
          if (el.getAttribute('aria-invalid') === 'true') validateForm();
        });
      }
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearStatus();
      const { valid, nameVal, emailVal, subjectVal, messageVal } = validateForm();
      if (!valid) {
        showStatus('is-error', 'Please fix the highlighted fields before sending.');
        return;
      }

      const endpoint = (contactForm.dataset.endpoint || '').trim();
      const submitLabel = submitBtn?.querySelector('.submit-label');
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Sending...';

      if (!endpoint) {
        setTimeout(() => {
          if (submitBtn) submitBtn.disabled = false;
          if (submitLabel) submitLabel.textContent = 'Send Message';
          const mailto = `mailto:kgbagul246@gmail.com?subject=${encodeURIComponent(subjectVal)}&body=${encodeURIComponent(`From: ${nameVal} (${emailVal})\n\n${messageVal}`)}`;
          showStatus(
            'is-info',
            'Direct form delivery is not connected to a backend email service yet, so your message was not sent from the browser.',
            mailto
          );
        }, 250);
        return;
      }

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ name: nameVal, email: emailVal, subject: subjectVal, message: messageVal })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        contactForm.reset();
        showStatus('is-success', 'Your message has been sent. Thank you for reaching out!');
      } catch (err) {
        const mailto = `mailto:kgbagul246@gmail.com?subject=${encodeURIComponent(subjectVal)}&body=${encodeURIComponent(`From: ${nameVal} (${emailVal})\n\n${messageVal}`)}`;
        showStatus('is-error', 'Could not send via the configured form service. Please use direct email instead.', mailto);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Send Message';
      }
    });
  }

  // ============================================================
  // FOOTER: DYNAMIC COPYRIGHT YEAR & BACK-TO-TOP SMOOTH SCROLL
  // ============================================================
  const footerYearEl = document.getElementById('footer-year');
  if (footerYearEl) {
    footerYearEl.textContent = String(new Date().getFullYear());
  }

  const backToTopBtn = document.getElementById('back-to-top-btn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

})();
