(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  /* ========================================================================
     1. Sticky Header Elevation & Mobile Drawer
     ======================================================================== */
  const header = document.querySelector('.site-header');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function syncHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  }
  syncHeaderState();
  window.addEventListener('scroll', syncHeaderState, { passive: true });

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Menyuni yopish' : 'Menyuni ochish');
    mobileDrawer.hidden = !open;
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* ========================================================================
     2. Active Navigation Highlight on Scroll
     ======================================================================== */
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = '#' + entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-32% 0px -56% 0px', threshold: 0 }
    );
    observedSections.forEach((sec) => navObserver.observe(sec));
  }

  /* ========================================================================
     3. Testimonials Rendering, Category Filters & Expand Toggle
     ======================================================================== */
  const testimonials = Array.isArray(window.KK_TESTIMONIALS) ? window.KK_TESTIMONIALS : [];
  const grid = document.getElementById('testimonialsGrid');
  const filterButtons = Array.from(document.querySelectorAll('.filter-pill'));
  const moreWrap = document.getElementById('testimonialsMoreWrap');
  const toggleBtn = document.getElementById('toggleAllTestimonials');

  let activeFilter = 'all';
  let showAll = false;
  const INITIAL_VISIBLE = 6;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTestimonials() {
    if (!grid) return;
    const filtered =
      activeFilter === 'all'
        ? testimonials
        : testimonials.filter((item) => item.category === activeFilter);

    const visibleItems =
      activeFilter === 'all' && !showAll ? filtered.slice(0, INITIAL_VISIBLE) : filtered;

    grid.innerHTML = visibleItems
      .map(
        (item, index) => `
        <article class="testimonial-card kk-card" style="animation-delay: ${Math.min(index, 8) * 35}ms">
          <div class="t-top">
            <span class="t-quote-mark" aria-hidden="true">“</span>
            <span class="t-tag">${escapeHtml(item.tag)}</span>
          </div>
          <p class="t-text">${escapeHtml(item.quote)}</p>
          <footer class="t-footer">
            <span class="t-avatar" style="background:${escapeHtml(item.avatarBg)}" aria-hidden="true">
              ${escapeHtml(item.initials)}
            </span>
            <div class="t-meta">
              <p class="t-author">${escapeHtml(item.author)}</p>
              <p class="t-detail">${escapeHtml(item.detail)}</p>
            </div>
          </footer>
        </article>`
      )
      .join('');

    if (moreWrap && toggleBtn) {
      if (activeFilter !== 'all' || filtered.length <= INITIAL_VISIBLE) {
        moreWrap.hidden = true;
      } else {
        moreWrap.hidden = false;
        const labelSpan = toggleBtn.querySelector('span');
        if (labelSpan) {
          labelSpan.textContent = showAll
            ? 'Qisqaroq ko‘rsatish'
            : `Barcha ${filtered.length} ta fikrni ko‘rish`;
        }
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      filterButtons.forEach((b) => {
        const isCurrent = b === btn;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-selected', String(isCurrent));
      });
      renderTestimonials();
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showAll = !showAll;
      renderTestimonials();
      if (!showAll) {
        document.getElementById('fikrlar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  renderTestimonials();

  /* ========================================================================
     4. Interactive FAQ Accordion
     ======================================================================== */
  const faqTriggers = Array.from(document.querySelectorAll('.faq-trigger'));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      // Close other items for a calm, uncluttered layout
      faqTriggers.forEach((other) => {
        if (other !== trigger) {
          other.setAttribute('aria-expanded', 'false');
          const otherContent = other.nextElementSibling;
          if (otherContent) otherContent.hidden = true;
        }
      });
      trigger.setAttribute('aria-expanded', String(!expanded));
      const content = trigger.nextElementSibling;
      if (content) content.hidden = expanded;
    });
  });

  /* ========================================================================
     5. Photo Lightbox (Gallery + Hero Collage) with Keyboard & Swipe
     ======================================================================== */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const lightboxClose = document.getElementById('lightboxClose');

  // Build deduplicated ordered list of gallery photos
  const galleryTriggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
  const uniquePhotos = [];
  const seenSrc = new Set();

  galleryTriggers.forEach((el) => {
    const src = el.dataset.lightboxSrc;
    if (!src || seenSrc.has(src)) return;
    seenSrc.add(src);
    const imgEl = el.querySelector('img');
    uniquePhotos.push({
      src,
      alt: imgEl ? imgEl.alt : '',
      caption: el.dataset.lightboxCaption || ''
    });
  });

  let currentPhotoIdx = 0;
  let lastFocusedTrigger = null;

  function showPhoto(index) {
    if (!uniquePhotos.length || !lightboxImg || !lightboxCaption) return;
    currentPhotoIdx = (index + uniquePhotos.length) % uniquePhotos.length;
    const item = uniquePhotos[currentPhotoIdx];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCaption.textContent = item.caption;
  }

  function openLightbox(src, triggerEl) {
    if (!lightbox) return;
    const idx = uniquePhotos.findIndex((p) => p.src === src);
    lastFocusedTrigger = triggerEl || null;
    showPhoto(idx >= 0 ? idx : 0);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedTrigger) {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  galleryTriggers.forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.lightboxSrc, el);
    });
  });

  document.querySelectorAll('[data-lightbox-close]').forEach((el) => {
    el.addEventListener('click', closeLightbox);
  });

  lightboxPrev?.addEventListener('click', () => showPhoto(currentPhotoIdx - 1));
  lightboxNext?.addEventListener('click', () => showPhoto(currentPhotoIdx + 1));

  document.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showPhoto(currentPhotoIdx - 1);
    if (e.key === 'ArrowRight') showPhoto(currentPhotoIdx + 1);
  });

  // Touch swipe inside lightbox
  let touchStartX = 0;
  lightbox?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  lightbox?.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        showPhoto(dx > 0 ? currentPhotoIdx - 1 : currentPhotoIdx + 1);
      }
    },
    { passive: true }
  );

  /* ========================================================================
     6. Floating Mobile Join Bar (hides whenever an in-page CTA is visible)
     ======================================================================== */
  const floatingCta = document.getElementById('floatingCta');
  const floatingLink = floatingCta?.querySelector('a');
  const heroCta = document.getElementById('heroCta');
  const closingCta = document.getElementById('closingCta');

  if ('IntersectionObserver' in window && floatingCta && heroCta && closingCta) {
    const visibleCtas = new Set();
    const ctaObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleCtas.add(entry.target);
          else visibleCtas.delete(entry.target);
        });
        const shouldHide = visibleCtas.size > 0;
        floatingCta.dataset.hidden = String(shouldHide);
        floatingCta.setAttribute('aria-hidden', String(shouldHide));
        if (floatingLink) {
          floatingLink.tabIndex = shouldHide ? -1 : 0;
        }
      },
      { threshold: 0.15 }
    );
    ctaObserver.observe(heroCta);
    ctaObserver.observe(closingCta);
  }

  /* ========================================================================
     7. Smooth Scroll Reveal Observer
     ======================================================================== */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && revealEls.length) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
