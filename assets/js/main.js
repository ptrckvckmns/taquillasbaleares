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
      if (status.scrollIntoView) {
        status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };

    // Tijdstempel: contact.php gebruikt dit om te snelle inzendingen te weren.
    var ts = document.getElementById('form-ts');
    if (ts) { ts.value = Math.floor(Date.now() / 1000); }

    // Teruggekeerd van een inzending zonder JavaScript?
    if (/[?&]enviado=1/.test(window.location.search)) {
      showStatus('Gracias. Su mensaje se ha enviado correctamente.', true);
    } else if (/[?&]error=1/.test(window.location.search)) {
      showStatus(
        'No se ha podido enviar el mensaje. Inténtelo de nuevo o escríbanos '
        + 'directamente a stefan@taquillasbaleares.es.',
        false
      );
    }

    // Noodoplossing als er geen server-side script draait (bijv. pure statische host):
    // dan valt het formulier terug op de mailclient van de bezoeker.
    var mailtoFallback = function (name, email, phone, subject, message) {
      var body = [
        'Nombre: ' + name,
        'Email: ' + email,
        phone ? 'Teléfono: ' + phone : '',
        'Asunto: ' + subject,
        '',
        message
      ].filter(Boolean).join('\n');

      window.location.href = 'mailto:stefan@taquillasbaleares.es'
        + '?subject=' + encodeURIComponent('[Web] ' + subject)
        + '&body=' + encodeURIComponent(body);

      showStatus(
        'Gracias ' + name + '. Su cliente de correo se ha abierto con su mensaje; '
        + 'si no ocurre nada, escríbanos directamente a stefan@taquillasbaleares.es.',
        true
      );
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

      var button = form.querySelector('button[type="submit"]');
      if (button) { button.disabled = true; }

      var restoreButton = function () {
        if (button) { button.disabled = false; }
      };

      // Geen fetch (heel oude browser)? Laat het formulier gewoon normaal versturen.
      if (typeof window.fetch !== 'function') {
        form.method = 'post';
        form.action = 'contact.php';
        form.submit();
        return;
      }

      fetch(form.getAttribute('action') || 'contact.php', {
        method: 'POST',
        body: new FormData(form),
        headers: { 'X-Requested-With': 'fetch', 'Accept': 'application/json' },
        credentials: 'same-origin'
      })
        .then(function (res) {
          return res.text().then(function (text) {
            var parsed = null;
            try { parsed = JSON.parse(text); } catch (err) { parsed = null; }
            return { ok: res.ok, status: res.status, json: parsed };
          });
        })
        .then(function (r) {
          restoreButton();

          // contact.php antwoordde netjes met JSON
          if (r.json && typeof r.json.message === 'string') {
            showStatus(r.json.message, r.json.ok === true);
            if (r.json.ok === true) { form.reset(); }
            return;
          }

          // Geen PHP-resultaat (404 / 405 / HTML): mailto-noodoplossing
          if (r.status === 404 || r.status === 405 || r.status === 501) {
            mailtoFallback(name, email, phone, subject, message);
            form.reset();
            return;
          }

          showStatus(
            'No se ha podido enviar el mensaje. Inténtelo de nuevo o escríbanos '
            + 'directamente a stefan@taquillasbaleares.es.',
            false
          );
        })
        .catch(function () {
          restoreButton();
          showStatus(
            'No se ha podido enviar el mensaje. Compruebe su conexión o escríbanos '
            + 'directamente a stefan@taquillasbaleares.es.',
            false
          );
        });
    });
  }

  /* ---------- Current year in footer ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
