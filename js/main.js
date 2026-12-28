/* ==========================================================================
   DataWise MW Main Interactive Script
   Vanilla JS: sticky header + reading progress bar, scroll-spy TOC,
               mobile drawer, global search modal, FAQ accordion,
               mailto subscribe/contact forms, dynamic Popular Posts list.
   ========================================================================== */

(function () {
  'use strict';

  const EMAIL = 'datawisemw@gmail.com';

  function showToast(msg) {
    let el = document.getElementById('dw-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'dw-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 3800);
  }

  window.dwToast = showToast;

  // 1. Sticky sub-header shadow + live reading progress bar
  function initStickyAndProgress() {
    const subHeader = document.querySelector('.header-sub');
    const progressBar = document.querySelector('.reading-progress');
    if (!subHeader) return;

    function update() {
      const scrollY = window.scrollY || window.pageYOffset;
      subHeader.classList.toggle('is-stuck', scrollY > 72);

      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
        progressBar.style.width = pct.toFixed(1) + '%';
      }
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  // 2. Mobile drawer navigation
  function initMobileMenu() {
    const openBtn = document.querySelector('[data-mobile-open]');
    const drawer = document.getElementById('mobile-drawer');
    const closeBtns = document.querySelectorAll('[data-mobile-close]');
    if (!openBtn || !drawer) return;

    function close() {
      drawer.classList.remove('open');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    openBtn.addEventListener('click', () => {
      drawer.classList.add('open');
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    });

    closeBtns.forEach(btn => btn.addEventListener('click', close));
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) close();
    });
  }

  // 3. Scroll-spy Table of Contents
  function initScrollSpy() {
    const tocLinks = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (!tocLinks.length) return;

    const sections = tocLinks
      .map(link => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);

    if (!sections.length) return;

    function setActive(id) {
      tocLinks.forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === '#' + id);
      });
    }

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) {
        setActive(visible[0].target.id);
      }
    }, {
      rootMargin: '-96px 0px -65% 0px',
      threshold: 0
    });

    sections.forEach(sec => observer.observe(sec));
    setActive(sections[0].id);
  }
  window.dwInitScrollSpy = initScrollSpy;

  // 4. FAQ Accordion
  function initAccordions() {
    document.querySelectorAll('.faq-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const panel = item.querySelector('.faq-panel');
        const isOpen = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        panel.style.maxHeight = isOpen ? panel.scrollHeight + 'px' : '0px';
      });
    });
  }

  // 5. Subscribe / Quick Email forms -> mailto:datawisemw@gmail.com
  function initMailtoForms() {
    document.querySelectorAll('[data-mailto-subscribe]').forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        const visitorEmail = input ? input.value.trim() : '';
        if (!visitorEmail || !visitorEmail.includes('@')) {
          showToast('Please enter a valid email address.');
          if (input) input.focus();
          return;
        }
        const subject = encodeURIComponent('DataWise MW — Subscribe / Data Inquiry');
        const body = encodeURIComponent(
          `Hello DataWise MW,\n\nPlease add me to updates or reach out regarding data engineering & analytics.\n\nMy email: ${visitorEmail}\nSource page: ${document.title}\n\nThank you.`
        );
        showToast('Opening your email app to send to datawisemw@gmail.com...');
        window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
        form.reset();
      });
    });

    // Full Contact Form on contact.html
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (contactForm.querySelector('#c-name').value || '').trim();
        const email = (contactForm.querySelector('#c-email').value || '').trim();
        const org = (contactForm.querySelector('#c-org').value || '').trim();
        const service = (contactForm.querySelector('#c-service').value || '').trim();
        const message = (contactForm.querySelector('#c-message').value || '').trim();

        if (!name || !email || !message) {
          showToast('Please fill in your name, email, and project details.');
          return;
        }

        const subject = encodeURIComponent(`DataWise MW Inquiry: ${service || 'General'} — ${name}`);
        const body = encodeURIComponent(
          `Name: ${name}\nEmail: ${email}\nOrganization: ${org || 'N/A'}\nService area: ${service || 'N/A'}\n\nMessage:\n${message}`
        );
        showToast('Opening your email app with your prefilled message...');
        window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
      });
    }
  }

  // 6. Global Search Overlay
  function initSearchModal() {
    const triggers = document.querySelectorAll('[data-search-open]');
    const modal = document.getElementById('search-modal');
    if (!modal || !triggers.length) return;

    const input = modal.querySelector('#global-search-input');
    const results = modal.querySelector('#global-search-results');
    const closeBtn = modal.querySelector('[data-search-close]');

    function renderResults(q) {
      const term = (q || '').trim().toLowerCase();
      const posts = window.DWStore ? window.DWStore.getAllPosts() : [];
      const staticPages = [
        { title: 'Home — From Raw Records to Clear Answers', category: 'PAGE', href: 'index.html', excerpt: 'Overview of DataWise MW services, data quality standards, tools, and FAQ.' },
        { title: 'Services & Tools', category: 'PAGE', href: 'services.html', excerpt: 'Data cleaning, validation, integration, migration, record matching, analysis, dashboards, AI-assisted work, and training.' },
        { title: 'Insights — Writings & Videos', category: 'CONTENT', href: 'articles.html', excerpt: 'Read articles, guides, and walkthrough videos published by DataWise MW.' },
        { title: 'Contact DataWise MW', category: 'PAGE', href: 'contact.html', excerpt: 'Email datawisemw@gmail.com or connect on Instagram and Facebook.' }
      ];

      const items = [
        ...posts.map(p => ({
          title: p.title,
          category: (p.type === 'video' ? 'VIDEO · ' : 'ARTICLE · ') + (p.category || ''),
          href: `post.html?id=${encodeURIComponent(p.id)}`,
          excerpt: p.excerpt || ''
        })),
        ...staticPages
      ];

      const matched = term
        ? items.filter(it => (it.title + ' ' + it.category + ' ' + it.excerpt).toLowerCase().includes(term))
        : items.slice(0, 6);

      if (!matched.length) {
        results.innerHTML = `<p style="padding:1rem;color:var(--text-muted);font-size:0.9rem;">No matches found for "${window.DWStore.escapeHtml(term)}".</p>`;
        return;
      }

      results.innerHTML = matched.map(it => `
        <a class="search-result-item" href="${it.href}">
          <div class="search-result-meta">${window.DWStore.escapeHtml(it.category)}</div>
          <div style="font-weight:600;font-family:var(--font-sans);">${window.DWStore.escapeHtml(it.title)}</div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">${window.DWStore.escapeHtml(it.excerpt)}</div>
        </a>
      `).join('');
    }

    function open() {
      modal.classList.add('open');
      renderResults('');
      setTimeout(() => input && input.focus(), 60);
    }

    function close() {
      modal.classList.remove('open');
    }

    triggers.forEach(t => t.addEventListener('click', open));
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) close();
    });
    if (input) {
      input.addEventListener('input', () => renderResults(input.value));
    }
  }

  // 7. Populate dynamic "Featured Writings & Videos" right rail widget
  function populatePopularPosts() {
    const containers = document.querySelectorAll('[data-popular-posts]');
    if (!containers.length || !window.DWStore) return;
    const posts = window.DWStore.getAllPosts().slice(0, 4);
    const html = posts.map(p => `
      <a class="popular-item" href="post.html?id=${encodeURIComponent(p.id)}">
        <span class="popular-kicker">${window.DWStore.escapeHtml(p.kicker || p.category || p.type)}</span>
        <span class="popular-title">${window.DWStore.escapeHtml(p.title)}</span>
      </a>
    `).join('');
    containers.forEach(c => { c.innerHTML = html; });
  }

  // 8. Dropdown keyboard/click toggle
  function initDropdowns() {
    document.querySelectorAll('.nav-item-wrap > button.nav-link').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const wrap = btn.closest('.nav-item-wrap');
        const wasOpen = wrap.classList.contains('open');
        document.querySelectorAll('.nav-item-wrap.open').forEach(w => w.classList.remove('open'));
        if (!wasOpen) wrap.classList.add('open');
      });
    });
    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-item-wrap.open').forEach(w => w.classList.remove('open'));
    });
  }

  // 9. Update dynamic year
  function setYear() {
    document.querySelectorAll('[data-year]').forEach(el => {
      el.textContent = new Date().getFullYear();
    });
  }

  // 10. Floating WhatsApp button on public pages
  function initWhatsAppButton() {
    if (window.location.pathname.toLowerCase().endsWith('studio.html')) return;
    if (document.querySelector('.whatsapp-float')) return;
    const msg = encodeURIComponent('Hello DataWise MW, I would like to inquire about your data engineering and analytics services.');
    const a = document.createElement('a');
    a.className = 'whatsapp-float';
    a.href = `https://wa.me/265892094391?text=${msg}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Chat with DataWise MW on WhatsApp (0892094391)');
    a.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.2c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z"/>
      </svg>
      <span>WhatsApp</span>
    `;
    document.body.appendChild(a);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (window.DWStore) {
      await window.DWStore.loadRemoteFeedIfPresent();
    }
    initStickyAndProgress();
    initMobileMenu();
    initScrollSpy();
    initAccordions();
    initMailtoForms();
    initSearchModal();
    initDropdowns();
    populatePopularPosts();
    setYear();
    initWhatsAppButton();
  });
})();
