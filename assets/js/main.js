/* =========================================================
   Taquillas Baleares — site behaviour
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Close the menu after tapping a link
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });

    // Reset state when going back to desktop width
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Back to top ---------- */
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    var onScroll = function () {
      toTop.classList.toggle('show', window.scrollY > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealables = document.querySelectorAll('.reveal');
  if (revealables.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

      revealables.forEach(function (el) { io.observe(el); });
    } else {
      revealables.forEach(function (el) { el.classList.add('in'); });
    }
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');

    var showStatus = function (msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.style.background = ok ? '#eaf7f0' : '#fdecec';
      status.style.color = ok ? '#14663f' : '#8a2020';
      status.style.borderColor = ok ? '#bfe6d1' : '#f0c4c4';
      status.classList.add('show');
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Basic native validation
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var data = new FormData(form);
      var name = (data.get('name') || '').toString().trim();
      var email = (data.get('email') || '').toString().trim();
      var phone = (data.get('phone') || '').toString().trim();
      var subject = (data.get('subject') || 'Información general').toString();
      var message = (data.get('message') || '').toString().trim();

      var body = [
        'Nombre: ' + name,
        'Email: ' + email,
        phone ? 'Teléfono: ' + phone : '',
        'Asunto: ' + subject,
        '',
        message
      ].filter(Boolean).join('\n');

      var mailto = 'mailto:stefan@taquillasbaleares.es'
        + '?subject=' + encodeURIComponent('[Web] ' + subject)
        + '&body=' + encodeURIComponent(body);

      // This is a static site: hand the message to the visitor's mail client.
      window.location.href = mailto;

      showStatus(
        'Gracias ' + name + '. Su cliente de correo se ha abierto con su mensaje; '
        + 'si no ocurre nada, escríbanos directamente a stefan@taquillasbaleares.es.',
        true
      );
      form.reset();
    });
  }

  /* ---------- Current year in footer ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
