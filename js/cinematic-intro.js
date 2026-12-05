/**
 * KRUSHNA BAGUL — CINEMATIC INTRO CONTROLLER
 * 
 * Choreography:
 * 1. WHITE SPOT: A brilliant, glowing white spot appears and pulses at the screen center.
 * 2. PHOTO FORMATION: Glowing white particles burst from the white spot and form Krushna's photo,
 *    while Krushna's photo itself emerges in the background with a cinematic aura.
 * 3. KRUSHNA NAME FROM SAME PARTICLES: The photo dissolves and THOSE EXACT SAME particles
 *    stream dynamically into the letters "KRUSHNA" right in the center.
 * 4. MOVE LEFT: The formed name "KRUSHNA" glides smoothly and scales down to the left hero anchor.
 * 5. MOUNTAIN BACKGROUND DISPLAYED: The full mountain background image fades in and applies
 *    everywhere across the entire website.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // DOM Elements
  const introStage = document.getElementById('cinematic-intro-stage');
  const whiteSpot = document.getElementById('intro-white-spot');
  const photoCard = document.getElementById('intro-photo-card');
  const bgMountainImg = document.getElementById('bg-mountain-img');
  const bgVignette = document.getElementById('bg-mountain-vignette');
  const navHeader = document.querySelector('.nav-header');
  const heroContent = document.querySelector('.hero-content');
  const nameAnchor = document.querySelector('.hero-name-anchor');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Viewport & DPR
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let startTime = null;
  let animFrameId = null;
  let isSettled = false;

  // Mouse Parallax for settled state
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

  // Easing Functions
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // ----------------------------------------------------
  // UNIFIED PARTICLES ENGINE
  // Single particle pool that morphs from:
  // White Spot -> Krushna's Photo -> "KRUSHNA" Name -> Left Anchor
  // ----------------------------------------------------
  const rawPhotoDots = window.KRUSHNA_PHOTO_DOTS || [];
  let unifiedParticles = [];
  let textPointsData = null;

  let finalScale = 0.38;
  let finalCenterX = 0;
  let finalCenterY = 0;

  function getCenterFontSize() {
    if (width < 500) return 60;
    if (width < 768) return 86;
    if (width < 1200) return 125;
    return 150;
  }

  // Sample Target Points for "KRUSHNA" Typography
  function sampleTextCoordinates(fontSize, text) {
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');

    const fontSpec = `900 ${fontSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
    offCtx.font = fontSpec;
    const metrics = offCtx.measureText(text);
    const textWidth = Math.ceil(metrics.width);
    const textHeight = Math.ceil(fontSize * 1.25);

    off.width = textWidth + 80;
    off.height = textHeight + 80;

    offCtx.font = fontSpec;
    offCtx.fillStyle = '#ffffff';
    offCtx.textBaseline = 'middle';
    offCtx.textAlign = 'center';
    offCtx.fillText(text, off.width / 2, off.height / 2);

    const imgData = offCtx.getImageData(0, 0, off.width, off.height);
    const pixels = imgData.data;
    const points = [];

    const step = width < 768 ? 4 : 5;

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const index = (y * off.width + x) * 4;
        if (pixels[index + 3] > 140) {
          points.push({
            relX: x - off.width / 2,
            relY: y - off.height / 2
          });
        }
      }
    }

    return { points, textWidth, textHeight };
  }

  // Compute Left Anchor Position in the Hero Content
  function computeHeaderAnchor() {
    finalScale = width < 768 ? 0.32 : 0.38;
    const halfWidth = (textPointsData ? textPointsData.textWidth * finalScale : 180) / 2;

    if (nameAnchor) {
      const rect = nameAnchor.getBoundingClientRect();
      finalCenterX = rect.left + halfWidth;
      finalCenterY = rect.top + rect.height / 2;
    } else if (heroContent) {
      const contentRect = heroContent.getBoundingClientRect();
      finalCenterX = contentRect.left + halfWidth;
      finalCenterY = contentRect.top + 45;
    } else {
      const targetLeft = Math.max(30, width * 0.075);
      finalCenterX = targetLeft + halfWidth;
      finalCenterY = width < 768 ? 160 : 190;
    }
  }

  // Initialize the UNIFIED particle collection
  function initUnifiedParticles() {
    const centerFontSize = getCenterFontSize();
    textPointsData = sampleTextCoordinates(centerFontSize, 'KRUSHNA');
    computeHeaderAnchor();

    const centerX = width / 2;
    const centerY = height / 2;

    const count = rawPhotoDots.length > 0 ? rawPhotoDots.length : 2400;
    const textPoints = textPointsData.points;
    const textCount = textPoints.length;

    unifiedParticles = [];

    for (let i = 0; i < count; i++) {
      const photoPt = rawPhotoDots[i] || {
        rx: Math.random() * 0.6 + 0.2,
        ry: Math.random() * 0.8 + 0.1,
        b: Math.random() * 0.5 + 0.4,
        s: 1.5
      };

      // Match to text typography points with subtle jitter for high density
      const textPt = textPoints[i % textCount];
      const jitterX = (Math.random() - 0.5) * 1.8;
      const jitterY = (Math.random() - 0.5) * 1.8;

      // Burst velocity from the central white spot
      const burstAngle = Math.random() * Math.PI * 2;
      const burstDistance = Math.random() * Math.min(width, height) * 0.42 + 25;
      const burstX = centerX + Math.cos(burstAngle) * burstDistance;
      const burstY = centerY + Math.sin(burstAngle) * burstDistance;

      // Swirl control point when morphing from photo to text
      const swirlSpread = (Math.random() - 0.5) * Math.min(width, height) * 0.4;
      const swirlOffset = (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 80 + 40);

      unifiedParticles.push({
        // 1. White spot origin
        originX: centerX + (Math.random() - 0.5) * 16,
        originY: centerY + (Math.random() - 0.5) * 16,

        // 2. Burst coordinate
        burstX: burstX,
        burstY: burstY,

        // Current render coordinates
        x: centerX,
        y: centerY,

        // 3. Photo target normalized values
        photoRelX: photoPt.rx,
        photoRelY: photoPt.ry,
        photoBrightness: photoPt.b || 0.5,
        photoSize: (photoPt.s || 1.4) * (width < 768 ? 1.0 : 1.35),

        // 4. "KRUSHNA" text target values
        textRelX: textPt.relX + jitterX,
        textRelY: textPt.relY + jitterY,
        textSize: Math.random() * 1.4 + 1.25,

        // Transition paths
        swirlSpread: swirlSpread,
        swirlOffset: swirlOffset,

        // General visual attributes
        alpha: 0,
        baseAlpha: Math.min(1.0, (photoPt.b || 0.6) * 1.2),
        delay: Math.random() * 0.35,
        seed: Math.random() * 1000
      });
    }
  }

  function setupCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    ctx.scale(dpr, dpr);

    initUnifiedParticles();
  }

  // ----------------------------------------------------
  // SETTLE LANDING PAGE (Final Stage)
  // ----------------------------------------------------
  function settleLandingPage() {
    if (isSettled) return;
    isSettled = true;

    document.body.classList.remove('intro-active');

    if (introStage) {
      introStage.style.opacity = '0';
      introStage.style.pointerEvents = 'none';
      setTimeout(() => {
        if (introStage) introStage.style.display = 'none';
      }, 700);
    }

    // Reveal existing mountain background image across entire website
    if (bgMountainImg) {
      bgMountainImg.classList.add('visible');
      bgMountainImg.style.opacity = '0.88';
    }
    if (bgVignette) {
      bgVignette.classList.add('visible');
      bgVignette.style.opacity = '1';
    }

    // Reveal navigation header & hero editorial content
    if (navHeader) navHeader.classList.add('visible');
    if (heroContent) heroContent.classList.add('revealed');

    // Lock particle name at final left anchor
    computeHeaderAnchor();
    unifiedParticles.forEach(p => {
      p.x = finalCenterX + p.textRelX * finalScale;
      p.y = finalCenterY + p.textRelY * finalScale;
      p.size = p.textSize * finalScale;
      p.alpha = Math.max(0.65, p.baseAlpha);
    });
  }

  // Fast skip on click or key
  window.addEventListener('click', () => {
    if (!isSettled) settleLandingPage();
  }, { once: true });
  window.addEventListener('keydown', () => {
    if (!isSettled) settleLandingPage();
  }, { once: true });

  // Mouse Parallax for subtle 3D depth in settled state
  window.addEventListener('mousemove', (e) => {
    mouse.targetX = (e.clientX / width - 0.5) * 2;
    mouse.targetY = (e.clientY / height - 0.5) * 2;
  });

  // ----------------------------------------------------
  // MAIN ANIMATION LOOP
  // ----------------------------------------------------
  function tick(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;

    ctx.clearRect(0, 0, width, height);

    // ====================================================
    // STAGE 5 (SETTLED): Continuous Ambient Shimmer at Left Anchor
    // ====================================================
    if (isSettled) {
      computeHeaderAnchor();

      // Smooth mouse lerp
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // Subtle parallax on the mountain background
      if (bgMountainImg) {
        bgMountainImg.style.transform = `scale(1.03) translate(${mouse.x * 10}px, ${mouse.y * 6}px)`;
      }

      for (let i = 0; i < unifiedParticles.length; i++) {
        const p = unifiedParticles[i];
        p.x = finalCenterX + p.textRelX * finalScale;
        p.y = finalCenterY + p.textRelY * finalScale;
        p.size = p.textSize * finalScale;

        // Delicate organic star shimmer
        const shimmer = Math.sin(timestamp * 0.0028 + p.seed) * 0.2;
        const a = Math.max(0.45, Math.min(1.0, 0.8 + shimmer));

        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animFrameId = requestAnimationFrame(tick);
      return;
    }

    // Photo Box Dimensions & Centering
    const photoW = Math.min(width * 0.85, 540);
    const photoH = photoW * (790 / 1024);
    const photoLeft = (width - photoW) / 2;
    const photoTop = (height - photoH) / 2;

    const centerX = width / 2;
    const centerY = height / 2;

    // ====================================================
    // STAGE 0: WHITE SPOT APPEARS & PULSES (0.0s - 1.0s)
    // ====================================================
    if (elapsed < 1000) {
      const p = elapsed / 1000;
      const ease = easeOutCubic(p);

      if (whiteSpot) {
        whiteSpot.classList.add('visible');
        whiteSpot.classList.add('pulse');
        whiteSpot.style.opacity = Math.min(1.0, ease * 1.5).toFixed(2);
        whiteSpot.style.transform = `translate(-50%, -50%) scale(${0.4 + ease * 0.6})`;
      }

      // Micro-particles swirling tightly around the emerging white spot
      const spotParticleCount = Math.floor(unifiedParticles.length * 0.4);
      for (let i = 0; i < spotParticleCount; i++) {
        const pt = unifiedParticles[i];
        const angle = timestamp * 0.003 + pt.seed;
        const orbitR = (pt.seed % 45 + 10) * ease;
        const px = centerX + Math.cos(angle) * orbitR;
        const py = centerY + Math.sin(angle) * orbitR;
        const a = ease * 0.8;

        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, pt.photoSize * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ====================================================
    // STAGE 1: PHOTO FORMS FROM WHITE SPOT & PARTICLES (1.0s - 3.8s)
    // ====================================================
    else if (elapsed < 3800) {
      const p = (elapsed - 1000) / 2800;
      const ease = easeOutCubic(p);

      // White spot smoothly recedes as particles form photo
      if (whiteSpot) {
        whiteSpot.style.opacity = Math.max(0.2, 1.0 - p * 0.7).toFixed(2);
      }

      // Krushna's photo in background fades in clearly with particles
      if (photoCard) {
        photoCard.classList.add('visible');
        photoCard.style.opacity = Math.min(1.0, ease * 1.3).toFixed(2);
      }

      // Particles stream from central white spot outwards to form the photo
      for (let i = 0; i < unifiedParticles.length; i++) {
        const pt = unifiedParticles[i];
        const particleP = Math.max(0, Math.min(1.0, (ease - pt.delay) / (1.0 - pt.delay)));

        if (particleP > 0) {
          const ep = easeOutCubic(particleP);
          const targetX = photoLeft + pt.photoRelX * photoW;
          const targetY = photoTop + pt.photoRelY * photoH;

          // Bezier path from white spot origin through burst vector into photo coordinate
          const inv = 1 - ep;
          pt.x = inv * inv * pt.originX + 2 * inv * ep * pt.burstX + ep * ep * targetX;
          pt.y = inv * inv * pt.originY + 2 * inv * ep * pt.burstY + ep * ep * targetY;

          pt.alpha = ep * pt.baseAlpha;
          const sz = pt.photoSize * (0.6 + ep * 0.4);

          ctx.fillStyle = `rgba(255, 255, 255, ${pt.alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // ====================================================
    // STAGE 2: CRISP APPRECIATION PAUSE (3.8s - 5.0s)
    // ====================================================
    else if (elapsed < 5000) {
      // Photo and particles held in full clarity with subtle breathing
      if (photoCard) {
        photoCard.style.opacity = '1';
      }
      if (whiteSpot) {
        whiteSpot.style.opacity = '0.15';
      }

      for (let i = 0; i < unifiedParticles.length; i++) {
        const pt = unifiedParticles[i];
        const px = photoLeft + pt.photoRelX * photoW;
        const py = photoTop + pt.photoRelY * photoH;
        pt.x = px;
        pt.y = py;

        const twinkle = Math.sin(timestamp * 0.0035 + pt.seed) * 0.15;
        const a = Math.max(0.4, Math.min(1.0, pt.baseAlpha + twinkle));

        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, pt.photoSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ====================================================
    // STAGE 3: 'KRUSHNA' NAME FORMS FROM SAME PARTICLES (5.0s - 7.5s)
    // ====================================================
    else if (elapsed < 7500) {
      const p = (elapsed - 5000) / 2500;
      const ease = easeInOutCubic(p);

      // Dissolve photo background image as particles fly
      if (photoCard) {
        photoCard.classList.add('dissolving');
        photoCard.style.opacity = Math.max(0, 1.0 - p * 2.2).toFixed(2);
      }
      if (whiteSpot) {
        whiteSpot.style.opacity = '0';
      }

      // THE EXACT SAME PARTICLES fly from photo coordinates to "KRUSHNA" coordinates
      for (let i = 0; i < unifiedParticles.length; i++) {
        const pt = unifiedParticles[i];
        const particleP = Math.max(0, Math.min(1.0, (p - pt.delay * 0.7) / (1.0 - pt.delay * 0.7)));
        const ep = easeInOutCubic(particleP);

        const photoX = photoLeft + pt.photoRelX * photoW;
        const photoY = photoTop + pt.photoRelY * photoH;

        const textCenterX = centerX + pt.textRelX;
        const textCenterY = centerY + pt.textRelY;

        // Dynamic curved trajectory for dramatic cosmic flow
        const midX = (photoX + textCenterX) / 2 + pt.swirlSpread;
        const midY = (photoY + textCenterY) / 2 + pt.swirlOffset;

        const inv = 1 - ep;
        pt.x = inv * inv * photoX + 2 * inv * ep * midX + ep * ep * textCenterX;
        pt.y = inv * inv * photoY + 2 * inv * ep * midY + ep * ep * textCenterY;

        // Interpolate size & glow
        const currentSize = lerp(pt.photoSize, pt.textSize, ep);
        const currentAlpha = lerp(pt.baseAlpha, 0.95, ep);

        ctx.fillStyle = `rgba(255, 255, 255, ${currentAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, currentSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ====================================================
    // STAGE 4: FORMED NAME MOVES LEFT & MOUNTAIN BACKGROUND APPEARS (7.5s - 9.8s)
    // ====================================================
    else if (elapsed < 9800) {
      const p = (elapsed - 7500) / 2300;
      const ease = easeInOutCubic(p);

      // Fade out intro stage
      if (introStage) {
        introStage.style.opacity = Math.max(0, 1.0 - p * 1.5).toFixed(2);
      }

      // MOUNTAIN BACKGROUND IMAGE FADES IN AND APPLIES EVERYWHERE
      if (bgMountainImg) {
        bgMountainImg.classList.add('visible');
        bgMountainImg.style.opacity = (ease * 0.88).toFixed(3);
      }
      if (bgVignette) {
        bgVignette.classList.add('visible');
        bgVignette.style.opacity = ease.toFixed(3);
      }

      // Reveal navigation header & hero editorial content
      if (navHeader) {
        navHeader.classList.add('visible');
        navHeader.style.opacity = Math.min(1.0, ease * 1.5).toFixed(2);
      }
      if (heroContent) {
        heroContent.classList.add('revealed');
        heroContent.style.opacity = Math.min(1.0, ease * 1.5).toFixed(2);
      }

      // "KRUSHNA" particles smoothly glide and scale down to the left hero anchor
      computeHeaderAnchor();
      const currentScale = lerp(1.0, finalScale, ease);
      const currentCenterX = lerp(centerX, finalCenterX, ease);
      const currentCenterY = lerp(centerY, finalCenterY, ease);

      for (let i = 0; i < unifiedParticles.length; i++) {
        const pt = unifiedParticles[i];
        pt.x = currentCenterX + pt.textRelX * currentScale;
        pt.y = currentCenterY + pt.textRelY * currentScale;
        pt.size = pt.textSize * currentScale;

        const shimmer = Math.sin(timestamp * 0.0028 + pt.seed) * 0.15;
        const a = Math.max(0.5, Math.min(1.0, 0.85 + shimmer));

        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ====================================================
    // STAGE 5: SETTLE INTO COMPLETE LANDING PAGE (9.8s+)
    // ====================================================
    else {
      settleLandingPage();
    }

    animFrameId = requestAnimationFrame(tick);
  }

  // Handle Resize
  window.addEventListener('resize', () => {
    setupCanvas();
  }, { passive: true });

  // Boot sequence
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupCanvas();
      if (prefersReducedMotion) {
        settleLandingPage();
      } else {
        animFrameId = requestAnimationFrame(tick);
      }
    });
  } else {
    setupCanvas();
    if (prefersReducedMotion) {
      settleLandingPage();
    } else {
      animFrameId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('beforeunload', () => {
    if (animFrameId) cancelAnimationFrame(animFrameId);
  });

})();
