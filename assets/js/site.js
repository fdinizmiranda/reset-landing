/* Reset Leader · scripts do site */
(function () {
  'use strict';

  // ===== Configuração =====
  // URL do Google Apps Script (apps-script/Code.gs): grava os cadastros e envia os e-mails.
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw9uxeAln2hQFf2EBRijoWHso9VPcGjfJmjs5AdBV5aJJiFhPl30DdQriuNCiQnLxDdHA/exec';
  // ID do Google Analytics 4 (ex.: 'G-XXXXXXXXXX'). Vazio = sem cookies e sem banner.
  var GA_ID = '';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // ===== Analytics (só com consentimento) =====
  window.rlTrack = function (nome, params) {
    if (window.__gaLoaded && window.gtag) window.gtag('event', nome, params || {});
  };

  // ===== Navegação =====
  var nav = $('#navBar');
  var prog = $('#prog');
  var mcta = $('#mobileCtaBar');
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('scrolled', y > 40);
    if (mcta) mcta.classList.toggle('show', y > window.innerHeight * 0.75);
    if (prog) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var toggle = $('#mobileToggle');
  var links = $('#navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', links).forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  // Destaca o item do menu da seção visível
  var navAnchors = $$('#navLinks a[href^="#"]');
  if (navAnchors.length && 'IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navAnchors.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navAnchors.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) secObs.observe(s); });
  }

  // ===== Animações de entrada =====
  var animados = $$('.au, .as');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-view'); obs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    animados.forEach(function (el) { obs.observe(el); });
  } else {
    animados.forEach(function (el) { el.classList.add('in-view'); });
  }

  // ===== FAQ =====
  $$('.faq-question').forEach(function (btn) {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      var aberto = item.classList.contains('open');
      $$('.faq-item').forEach(function (i) { i.classList.remove('open'); var b = $('.faq-question', i); if (b) b.setAttribute('aria-expanded', 'false'); });
      if (!aberto) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  // ===== Modal do Capítulo 1 =====
  var overlay = $('#modalOverlay');
  var ultimoFoco = null;
  window.openModal = function () {
    if (!overlay) { location.href = '/#capitulo'; return; }
    ultimoFoco = document.activeElement;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var primeiro = $('input:not([type=hidden]):not([tabindex="-1"])', overlay);
    if (primeiro) setTimeout(function () { primeiro.focus(); }, 300);
    window.rlTrack('open_capitulo_modal');
  };
  window.closeModal = function () {
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (ultimoFoco) ultimoFoco.focus();
  };
  if (overlay) {
    $('#modalClose').addEventListener('click', window.closeModal);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) window.closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('open')) window.closeModal(); });
  }
  $$('[data-open-capitulo]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); window.openModal(); });
  });
  if (location.hash === '#capitulo' && overlay) setTimeout(window.openModal, 400);

  // ===== Formulários =====
  function mascaraWhats(input) {
    input.addEventListener('input', function () {
      var v = input.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 6) v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
      else if (v.length > 2) v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
      else if (v.length > 0) v = '(' + v;
      input.value = v;
    });
  }
  $$('input[type=tel]').forEach(mascaraWhats);

  var validadores = {
    nome: function (v) { return v.trim().split(/\s+/).filter(Boolean).length >= 2; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
    tel: function (v) { return v.replace(/\D/g, '').length >= 10; },
    obrigatorio: function (v) { return v.trim() !== ''; }
  };

  function erro(campo, on) {
    var g = campo.closest('.form-group');
    if (!g) return;
    g.classList.toggle('has-error', on);
    var e = $('.field-error', g);
    if (e) e.classList.toggle('show', on);
  }

  $$('form[data-origem]').forEach(function (form) {
    var btn = $('.form-submit', form);
    var btnHtml = btn ? btn.innerHTML : '';
    var alerta = $('.form-alert', form);
    var consent = $('input[name=consentimento]', form);

    $$('[data-valid]', form).forEach(function (c) {
      c.addEventListener('input', function () { erro(c, false); });
      c.addEventListener('change', function () { erro(c, false); });
    });
    if (consent) consent.addEventListener('change', function () { if (consent.checked) erro(consent, false); });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (alerta) alerta.classList.remove('show');
      var ok = true, primeiroErro = null;
      $$('[data-valid]', form).forEach(function (c) {
        var valido = validadores[c.getAttribute('data-valid')](c.value || '');
        erro(c, !valido);
        if (!valido) { ok = false; primeiroErro = primeiroErro || c; }
      });
      if (consent && !consent.checked) { erro(consent, true); ok = false; primeiroErro = primeiroErro || consent; }
      if (!ok) { if (primeiroErro) primeiroErro.focus(); return; }

      var dados = { origem: form.getAttribute('data-origem'), pagina: location.href };
      $$('input, select, textarea', form).forEach(function (c) {
        if (!c.name || c.type === 'checkbox') return;
        dados[c.name] = (c.value || '').trim();
      });
      if (consent) {
        dados.consentimento = 'Aceito';
        dados.consentimentoTexto = consent.closest('label').innerText.trim();
        dados.consentimentoData = new Date().toISOString();
      }

      btn.disabled = true;
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Enviando...';

      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      // text/plain evita a pré-verificação CORS, assim a resposta real pode ser lida.
      fetch(SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(dados),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json().catch(function () { return {}; });
      }).then(function (r) {
        if (r && r.ok === false) throw new Error(r.erro || 'falha');
        window.rlTrack('generate_lead', { origem: dados.origem });
        var destino = form.getAttribute('data-redirect');
        var sucesso = $(form.getAttribute('data-success') || '');
        if (sucesso) { form.classList.add('is-hidden'); sucesso.classList.add('show'); sucesso.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        if (destino) setTimeout(function () { location.href = destino; }, sucesso ? 1400 : 0);
      }).catch(function () {
        btn.disabled = false;
        btn.innerHTML = btnHtml;
        if (alerta) alerta.classList.add('show');
      });
    });
  });

  // ===== Cookies (LGPD): GA só carrega após aceite =====
  var banner = $('#cookieBanner');
  var KEY = 'rl_cookie_consent';
  function ler() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function salvar(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* sem armazenamento */ } }
  function loadGA() {
    if (!GA_ID || window.__gaLoaded) return;
    window.__gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }
  if (GA_ID && banner) {
    var st = ler();
    if (st === 'accepted') loadGA();
    else if (st !== 'rejected') banner.classList.add('show');
  }
  if (banner) {
    $('#cookieAccept').addEventListener('click', function () { salvar('accepted'); banner.classList.remove('show'); loadGA(); });
    $('#cookieReject').addEventListener('click', function () { salvar('rejected'); banner.classList.remove('show'); });
  }
  $$('[data-cookie-prefs]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); if (GA_ID && banner) banner.classList.add('show'); });
  });

  // Cliques relevantes
  $$('a[href*="amazon.com.br"]').forEach(function (a) { a.addEventListener('click', function () { window.rlTrack('click_amazon'); }); });
  $$('a[href*="wa.me"]').forEach(function (a) { a.addEventListener('click', function () { window.rlTrack('click_whatsapp'); }); });
  $$('a[href*="substack.com"]').forEach(function (a) { a.addEventListener('click', function () { window.rlTrack('click_substack'); }); });
})();
