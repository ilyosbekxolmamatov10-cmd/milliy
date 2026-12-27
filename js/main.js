/* MILLIY: sahifa harakatlari va forma */
(function () {
  'use strict';

  var C = window.MILLIY || {};
  var root = document.documentElement;
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (v, a, b) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var window4 = function (v, a, b, c, d) { return smooth(v, a, b) * (1 - smooth(v, c, d)); };
  var tikka = function () { var n = innerWidth / innerHeight; return n <= .8 || innerWidth <= 760 && n <= 1.5; };   // tik ekran (css/style.css, 11-qism bilan bir xil)
  var lenis = null, motion = root.classList.contains('motion') && !!window.gsap && !!window.ScrollTrigger && !!window.MilliyFilm;
  if (!motion) root.classList.remove('motion');

  /* ==================== Restoran ma’lumotlari ==================== */
  (function () {
    var tel = C.telefon, q;
    if (tel) {
      $$('[data-tel]').forEach(function (a) { a.href = 'tel:' + tel.replace(/[^\d+]/g, ''); });
      $$('[data-tel-text]').forEach(function (e) { e.textContent = tel; });
    } else {                               // raqam yozilmagan bo‘lsa, hech qayerda ko‘rinmaydi
      $$('[data-tel]').forEach(function (a) { var br = a.nextElementSibling; if (br && br.tagName === 'BR') br.remove(); a.remove(); });
    }
    if (C.manzil) {
      q = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(C.manzil);
      $$('[data-address]').forEach(function (e) { e.textContent = C.manzil; });
      $$('[data-map]').forEach(function (a) { a.href = q; });
    }
    if (C.ishVaqti) $$('[data-hours]').forEach(function (e) { e.textContent = C.ishVaqti; });
    $$('[data-soc]').forEach(function (a) {
      var u = (C.ijtimoiy || {})[a.dataset.soc];
      if (u) a.href = u; else a.remove();
    });
  })();

  /* ==================== Sarlavha: och va to‘q nusxa ==================== */
  var head = $('.head'), headDark = head.cloneNode(true), edges = [], HH = 0;
  headDark.dataset.tone = 'dark';
  headDark.setAttribute('aria-hidden', 'true');
  $$('a, button', headDark).forEach(function (e) { e.tabIndex = -1; });
  head.after(headDark);

  (function () {   // klaviatura bilan yurganda belgi ikkala nusxada ham ko‘rinadi
    var a = $$('a, button', head), b = $$('a, button', headDark);
    head.addEventListener('focusin', function (e) { var i = a.indexOf(e.target); if (i > -1 && e.target.matches(':focus-visible')) b[i].classList.add('is-focus'); });
    head.addEventListener('focusout', function (e) { var i = a.indexOf(e.target); if (i > -1) b[i].classList.remove('is-focus'); });
  })();

  var story = $('#story'), hero = $('.hero'), tale = $('.tale'), menu = $('.menu'), place = $('.place'), booking = $('.booking'), foot = $('.foot');
  var top = function (el) { return el.getBoundingClientRect().top + scrollY; };

  function measure() {
    HH = head.offsetHeight;
    edges = [[story, 'light', 'bosh-sahifa', 1], [tale, 'dark', 'biz-haqimizda', 1], [menu, 'light', 'menyu'], [place, 'light', 'restoran', 1], [booking, 'dark', 'aloqa'], [foot, 'light', 'aloqa']]
      .map(function (e) { return { y: top(e[0]), tone: e[1], id: e[2], soft: motion && !!e[3] }; });
  }

  var lastClip = '', lastNav = '';
  function drawHead(y) {
    var i = 0, cut = HH, nav = edges[0].id, atEnd = y + innerHeight >= root.scrollHeight - 4;
    while (i + 1 < edges.length && edges[i + 1].y <= y) i++;
    if (edges[i + 1] && edges[i + 1].tone !== edges[i].tone) cut = clamp(edges[i + 1].y - y, 0, HH);
    var tone = edges[i].tone, sig = tone + Math.round(cut * 2);
    if (sig !== lastClip) {
      lastClip = sig;
      var upper = 'inset(0 0 ' + (HH - cut).toFixed(1) + 'px 0)', lower = 'inset(' + cut.toFixed(1) + 'px 0 0 0)';
      head.style.clipPath = tone === 'light' ? upper : lower;
      headDark.style.clipPath = tone === 'light' ? lower : upper;
    }
    head.classList.toggle('is-scrolled', y > 24);
    /* Chegarada sarlavhaning yuqorisi bir bo'limda, pasti keyingisida: har biri o'z foniga ega */
    var next = cut < HH ? edges[i + 1] : edges[i], isL = tone === 'light';
    head.classList.toggle('is-soft', (isL ? edges[i] : next).soft);
    headDark.classList.toggle('is-soft', (isL ? next : edges[i]).soft);
    headDark.classList.add('is-scrolled');
    edges.forEach(function (e) { if (e.y <= y + innerHeight * .45) nav = e.id; });
    if (atEnd) nav = 'aloqa';
    if (nav !== lastNav) {
      lastNav = nav;
      $$('[data-nav]').forEach(function (a) { if (a.dataset.nav === nav) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
  }

  /* ==================== Sahifa ichida yurish ==================== */
  function goTo(target) {
    var y = Math.min(top(target), root.scrollHeight - innerHeight), far = Math.abs(y - scrollY);
    if (lenis) lenis.scrollTo(y, { duration: clamp(.9 + far / 5200, 1, 2.8), force: true, easing: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } });
    else scrollTo(0, y);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'), t;
    if (!a || e.metaKey || e.ctrlKey) return;
    t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    var dlg = a.closest('dialog');
    /* Lenis oynadan keyin darhol yoqiladi: kechikib keladigan «close» hodisasi surilishni bekor qilmasin */
    if (dlg) { dlg.close(); if (lenis) lenis.start(); }
    goTo(t);
    if (!t.hasAttribute('tabindex')) { t.tabIndex = -1; t.style.outline = 'none'; }
    t.focus({ preventScroll: true });
  });

  /* ==================== Oynalar ==================== */
  var drawer = $('.drawer'), book = $('.book');
  function openDialog(d) { d.showModal(); if (lenis) lenis.stop(); }
  [drawer, book].forEach(function (d) {
    d.addEventListener('close', function () { if (lenis) lenis.start(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });
  $$('.head__burger').forEach(function (b) { b.addEventListener('click', function () { openDialog(drawer); }); });

  function fillBook() {                    // to‘liq menyu birinchi ochilganda yig‘iladi, rasmlari oldindan yuklanmaydi
    if ($('.book__list li')) return;
    $$('.menu__row .dish').forEach(function (d) {
      var li = document.createElement('li'), im = $('img', d).cloneNode(), box = document.createElement('div');
      [['h3', 'h3'], ['.dish__about', 'p'], ['.dish__made', 'p'], ['.dish__price', 'p']].forEach(function (p) {
        var s = $(p[0], d), n = document.createElement(p[1]);
        n.textContent = s.textContent; if (s.className) n.className = s.className;
        box.appendChild(n);
      });
      li.appendChild(im); li.appendChild(box);
      $('.book__list').appendChild(li);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]'), all = b && b.classList.contains('btn');
    if (!b) return;
    fillBook();
    var items = $$('.book__list li'), i = +b.dataset.book;
    items.forEach(function (li, k) { li.classList.toggle('is-picked', !all && k === i); });
    openDialog(book);
    $('.book__in').scrollTop = 0;
    if (!all && i) items[i].scrollIntoView({ block: 'center' });
  });

  /* ==================== Forma ==================== */
  (function () {
    var form = $('.form'), done = $('.done'), F = form.elements, B = C.band || {};
    var OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
    var KUN = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
    var min = function (s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; };
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var iso = function (d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
    var add = function (sel, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
    var most = B.engKopMehmon || 12, n, m;

    for (n = 1; n <= most; n++) add(F.mehmonlar, n, n + ' kishi');
    add(F.mehmonlar, most + '+', most + ' kishidan ko‘p');
    for (m = min(B.dan || '09:00'); m <= min(B.gacha || '22:00'); m += B.oraliq || 30) add(F.vaqt, two(Math.floor(m / 60)) + ':' + two(m % 60), two(Math.floor(m / 60)) + ':' + two(m % 60));
    F.sana.min = iso(new Date());

    var digits = function (s) { var d = s.replace(/\D/g, ''); if (d.slice(0, 3) === '998') d = d.slice(3); return d.slice(0, 9); };
    var phone = function (d) { return '+998' + (d ? ' ' + d.slice(0, 2) : '') + (d.length > 2 ? ' ' + d.slice(2, 5) : '') + (d.length > 5 ? ' ' + d.slice(5, 7) : '') + (d.length > 7 ? ' ' + d.slice(7) : ''); };
    F.telefon.addEventListener('focus', function () { if (!this.value) this.value = '+998 '; });
    F.telefon.addEventListener('blur', function () { if (!digits(this.value)) this.value = ''; });
    F.telefon.addEventListener('input', function (e) {
      var back = e.inputType && e.inputType.indexOf('delete') === 0, end = this.selectionStart === this.value.length;
      if (back || !end) return;                       // o‘rtasidan tuzatayotganda kursor sakramasin
      this.value = phone(digits(this.value));
    });

    var CHECK = {
      ism: function (v) { return v.trim().length < 2 && 'Ismingizni yozing.'; },
      telefon: function (v) { return digits(v).length < 9 && 'Raqamni to‘liq yozing: +998 va yana 9 ta raqam.'; },
      mehmonlar: function (v) { return !v && 'Necha kishi kelishini tanlang.'; },
      sana: function (v) { return !v ? 'Sanani tanlang.' : v < iso(new Date()) && 'Bu sana o‘tib ketgan.'; },
      vaqt: function (v) {
        if (!v) return 'Vaqtni tanlang.';
        var now = new Date();
        return F.sana.value === iso(now) && min(v) <= now.getHours() * 60 + now.getMinutes() && 'Bu vaqt o‘tib ketgan, keyinroqni tanlang.';
      }
    };
    function check(el) {
      var msg = CHECK[el.name](el.value) || '', box = el.closest('.field');
      box.classList.toggle('is-bad', !!msg);
      box.classList.toggle('is-filled', !!el.value);
      $('.field__err', box).textContent = msg;
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      return !msg;
    }
    Object.keys(CHECK).forEach(function (k) {
      var el = F[k];
      el.addEventListener('change', function () {
        el.closest('.field').classList.toggle('is-filled', !!el.value);
        if (el.closest('.field').classList.contains('is-bad') || el.tagName === 'SELECT' || el.type === 'date') check(el);
        if (k === 'sana' && F.vaqt.value) check(F.vaqt);
      });
      el.addEventListener('input', function () { if (el.closest('.field').classList.contains('is-bad')) check(el); });
    });
    F.sana.addEventListener('click', function () { if (this.showPicker) try { this.showPicker(); } catch (e) { /* brauzer o‘zi ochadi */ } });

    function result(ok, d) {
      var t = new Date(d.sana + 'T00:00');
      var demo = !ok && !C.telefon;        // na server, na telefon: sahifa faqat namoyish uchun
      $('.done__title').textContent = ok ? 'Rahmat, ' + d.ism + '!' : demo ? 'Stol hali band qilinmadi' : d.ism + ', deyarli tayyor';
      $('.done__sum').textContent = (d.mehmonlar.indexOf('+') > 0 ? most + ' kishidan ko‘p' : d.mehmonlar + ' kishi') + ', ' + t.getDate() + '-' + OY[t.getMonth()] + ', ' + KUN[t.getDay()] + ', soat ' + d.vaqt + '.';
      $('.done__note').textContent = ok ? 'So‘rovingiz bizga yetib keldi. Tasdiqlash uchun ' + d.telefon + ' raqamiga qo‘ng‘iroq qilamiz.' : demo ? 'Onlayn band qilish hozircha ulanmagan. Ma’lumotlaringiz hech qayerga yuborilmadi.' : 'Stol band bo‘lishi uchun bizga qo‘ng‘iroq qilib, shu ma’lumotlarni ayting.';
      form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
      if (motion) { gsap.from(done, { y: 30, opacity: 0, duration: .8, ease: 'power3.out' }); ScrollTrigger.refresh(); }
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = Object.keys(CHECK).filter(function (k) { return !check(F[k]); });
      if (bad.length) { F[bad[0]].focus(); return; }
      var d = {}, btn = $('.form__send', form);
      Object.keys(CHECK).forEach(function (k) { d[k] = F[k].value.trim(); });
      if (!C.bandlovManzili) { result(false, d); return; }
      btn.disabled = true;
      fetch(C.bandlovManzili, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { result(r.ok, d); }, function () { result(false, d); })
        .then(function () { btn.disabled = false; });
    });
    $('[data-edit]').addEventListener('click', function () { done.hidden = true; form.hidden = false; F.ism.focus(); });
  })();

  /* ==================== 3D’ni yoqish va o‘chirish ====================
     3D hamma qurilmada yoqiq. Qurilmasida harakatni kamaytirgan mehmonga uni o‘chirish yo‘li ko‘rsatiladi */
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, off = /[?&]3d=0/.test(location.search);
  if (calm && motion || off) {
    var sw = document.createElement('a');
    sw.className = 'notice'; sw.href = motion ? '?3d=0' : '?3d=1';
    sw.innerHTML = motion ? 'Harakat bezovta qilsa, <b>animatsiyani o‘chiring</b>' : 'Animatsiya o‘chirilgan. <b>3D’ni yoqish</b>';
    document.body.insertBefore(sw, document.body.children[1]);
  }

  /* ==================== Harakatsiz rejim ==================== */
  measure();
  if (!motion) {
    var still = function () { drawHead(scrollY); };
    addEventListener('scroll', still, { passive: true });
    addEventListener('resize', function () { measure(); still(); });
    addEventListener('load', function () { measure(); still(); });
    still();
    return;
  }

  /* ==================== Silliq scroll ==================== */
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !calm) {
    lenis = new Lenis({ lerp: .115, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ==================== 3D film ==================== */
  var M = window.MilliyFilm, mob = tikka() && Math.min(innerWidth, innerHeight) <= 820;
  var net = navigator.connection || {}, light = mob || Math.min(innerWidth, innerHeight) <= 500 || net.saveData || /2g|3g/.test(net.effectiveType || '');
  var dir = light ? 'm' : 'd', step = light ? 2 : 1, pad = function (n) { return ('00' + n).slice(-3); };
  var TOTAL = 293, path = function (t) { return t <= 208 ? t : TOTAL - t; };
  var dirty = true, wake = function () { dirty = true; };

  var frames = new M.Frames({ count: 209, step: step, end: TOTAL, path: path, parallel: light ? 6 : 8, reach: light ? 8 : 12, url: function (i) { return 'assets/film/' + dir + '/' + pad(i) + '.webp'; }, onready: wake, onrough: function () { $$('.menu img, .place img').forEach(function (im) { im.fetchPriority = 'high'; im.loading = 'eager'; }); } });   // tez pastga tushgan mehmon bo‘sh menyu ko‘rmaydi
  var filmBox = $('.film'), canvas = $('.film__canvas'), film = null;

  /* Silliq kalit nuqtalar (monoton kubik): keskin tezlik o‘zgarishi yo‘q */
  function track(keys) {
    var n = keys.length, x = [], y = [], d = [], m = [], i;
    keys.forEach(function (k) { x.push(k[0]); y.push(k[1]); });
    for (i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return function (v) {
      if (v <= x[0]) return y[0];
      if (v >= x[n - 1]) return y[n - 1];
      for (i = 0; v > x[i + 1]; i++);
      var h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  /* Vaqt birligi: bitta ekran balandligi. 0 kirish, 1 krem bo‘lim yuqoriga yetgan payt */
  var T = track([[0, 0], [.05, 0], [.98, 84], [1.8, 91], [2.45, 97.5], [2.74, 107], [2.9, 118.6], [2.94, 124], [3.22, 131.5], [3.36, 139], [3.68, 149.5], [3.8, 156], [4.14, 163], [4.28, 176], [4.66, 208], [4.7, 209], [5.24, 293], [5.6, 293]]);
  var V = 1, W = 1, H = 1, K = {}, port = false;

  function layout() {
    port = tikka();
    V = hero.offsetHeight; W = filmBox.clientWidth; H = filmBox.clientHeight;
    var d = $('.hero__dish'), s0 = d.offsetWidth, x0 = d.offsetLeft + s0 / 2, y0 = d.offsetTop + s0 / 2, h = innerHeight;
    var s1, x1, y1, s2, y2, s3 = Math.max(W, H) * 1.05, s4, y4, see = function (f, s) { s = s || s3; return clamp(W / 2 + (.5 - f) * s, W - s / 2, s / 2); }, s5, y5;
    if (port) {
      s1 = Math.min(1.06 * W, .56 * h); x1 = .5 * W; y1 = .075 * h + s1 / 2;
      s2 = Math.min(1.05 * W, .6 * h); y2 = .115 * h + s2 / 2;
      s4 = Math.min(1.16 * W, .72 * h); y4 = .66 * h - .24 * s4;
    } else {
      s1 = Math.min(.67 * W, 1.08 * h); x1 = .305 * W; y1 = h - .36 * s1;
      s2 = Math.min(.9 * h, .8 * W); y2 = .565 * h;
      s4 = Math.min(1.02 * h, .74 * W); y4 = .665 * h - .24 * s4;
    }
    // Kamera har yaqin planda bosh qahramonga buriladi: go‘sht, sabzi, sarimsoq
    var fx = port ? [.72, .5, .2] : [.56, .5, .38];
    s5 = s3 * (port ? 1.02 : 1.15); y5 = Math.min((port ? .56 : .63) * H, s5 / 2);   // kadrning tepa cheti ko‘rinmasin
    K.s = track([[0, s0], [.08, s0], [1, s1], [1.78, s1 * 1.015], [2.16, s2], [2.5, s2 * 1.03], [2.78, s3], [3.62, s3 * 1.03], [3.88, s5], [4.14, s5 * 1.01], [4.32, s5 * .96], [4.7, s2], [5.24, s4], [5.6, s4 * 1.001]]);
    K.x = track([[0, x0], [.08, x0], [.9, x1], [1.78, x1 + .001], [2.16, .5 * W], [2.5, .5 * W + .001], [2.84, see(fx[0])], [3.2, see(fx[0]) + .001], [3.42, see(fx[1])], [3.62, see(fx[1]) + .001], [3.88, see(fx[2], s5)], [4.14, see(fx[2], s5) + .001], [4.66, .5 * W], [5.6, .5 * W + .001]]);
    K.y = track([[0, y0], [.08, y0], [1, y1], [1.78, y1 + .001], [2.16, y2], [2.5, y2 + .001], [2.78, .5 * H], [3.62, .5 * H + .001], [3.88, y5], [4.14, y5 + .001], [4.7, y2 + .002], [5.24, y4], [5.6, y4 + .001]]);
    K.r = track([[0, 0], [.08, 0], [.5, port ? -.05 : -.085], [1, 0], [2.78, .001], [3.5, .022], [4.26, .002], [5.6, 0]]);
    K.sh = track([[0, .95], [.1, .9], [.45, .16], [1, .3], [2.5, .34], [2.9, .3], [4.7, .34], [5.24, .5], [5.6, .5]]);
    film.size(W, H);
    lines(s2, .5 * W, y2);
    dirty = true;
  }

  /* ---- Masalliqlar nomi va ingichka chiziqlar ---- */
  var svg = $('.parts__lines'), labels = $$('.parts__list li'), NS = 'http://www.w3.org/2000/svg', marks = [];
  labels.forEach(function (li, i) {
    var g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'), t = document.createElementNS(NS, 'text');
    g.appendChild(p); g.appendChild(c); g.appendChild(t); svg.appendChild(g);
    marks.push({ li: li, p: p, c: c, t: t, x: +li.dataset.x, y: +li.dataset.y, side: li.dataset.side, i: i });
  });
  function lines(s, cx, cy) {
    marks.forEach(function (m) {
      var x = cx + (m.x - .5) * s, y = cy + (m.y - .5) * s, lx, ly = y, gap = 12, w = m.li.offsetWidth, h = m.li.offsetHeight;
      m.t.textContent = '';
      if (port) {
        m.p.setAttribute('d', ''); m.c.setAttribute('r', 11); m.t.textContent = m.i + 1; m.t.setAttribute('x', x); m.t.setAttribute('y', y + .5);
        m.li.style.transform = '';
      } else {
        m.c.setAttribute('r', 3.4);
        if (m.side === 'top') { ly = Math.max(y - .075 * s, HH + h * .9); m.p.setAttribute('d', 'M' + x + ' ' + y + 'V' + (ly + h * .35)); m.li.style.transform = 'translate(' + (x - w / 2) + 'px,' + (ly - h * .8) + 'px)'; }
        else {
          lx = m.side === 'left' ? Math.max(cx - .545 * s, w + 28) : Math.min(cx + .545 * s, W - w - 28);
          m.p.setAttribute('d', 'M' + x + ' ' + y + 'L' + lx + ' ' + ly);
          m.li.style.transform = 'translate(' + (m.side === 'left' ? lx - w - gap : lx + gap) + 'px,' + (ly - h / 2) + 'px)';
        }
        m.len = m.p.getTotalLength ? m.p.getTotalLength() : 300;
        m.p.style.strokeDasharray = m.len;
      }
      m.c.setAttribute('cx', x); m.c.setAttribute('cy', y);
    });
  }

  /* ---- Havodagi mayda donalar ---- */
  var BITS = [ // rasm, chapdan %, yuqoridan %, kenglik (vw), chuqurlik, burilish, xira
    ['rice1', 37.2, 33, 1.9, -.10, 20, 0], ['rice3', 50.4, 24, 1.8, -.16, 30, 0], ['rice2', 33.2, 51, 1.3, -.22, -8, 0], ['rice4', 76.6, 13, 1.8, -.12, 12, 0],
    ['rice5', 77.6, 26, 1.8, -.2, -30, 0], ['rice6', 81.2, 38, 1.5, -.3, 62, 0], ['rice3', 78.8, 47, 2, -.14, -34, 0], ['rice2', 30.4, 63, 1.2, -.35, 14, 0], ['rice1', 90.2, 19, 1.6, -.1, 40, 0],
    ['chickpea', 47, 29, 2.4, -.24, 0, 0], ['chickpea', 74.2, 29, 1.4, -.12, 40, 0], ['chickpea-pair', 85, 47, 2.6, -.3, 20, 0], ['basil', 37.6, 46, 3.3, -.34, 8, 0],
    ['basil', 43, 38, 3.8, -.5, 60, 4], ['pepper1', 57.4, 15, 1, -.18, 0, 0], ['pepper2', 83.4, 60, 1.2, -.42, 0, 0],
    ['parsley', 29, 90, 9, -.95, -30, 7], ['chickpea', 94, 72, 6, -.8, 10, 6], ['rice4', 2.4, 88, 5, -.7, -20, 5]
  ];
  var bitsBox = $('.bits'), bits = [];
  BITS.forEach(function (b, i) {
    if (mob && (i % 3 === 1 || i === 8)) return;
    var im = new Image(), k = mob ? 2.1 : 1, back = b[4] > -.17;
    im.fetchPriority = 'low'; im.src = 'assets/img/sp-' + b[0] + '.webp'; im.alt = '';
    im.className = 'bit ' + (back ? 'bit--back' : 'bit--front');
    im.style.cssText = 'left:' + (mob ? (b[1] - 27) * 1.35 : b[1]) + '%;top:' + (mob ? 46 + b[2] * .5 : b[2]) + '%;width:' + (b[3] * k) + 'vw;' + (b[6] ? 'filter:blur(' + b[6] + 'px);' : '') + 'animation-delay:' + (-i * 1.37) + 's;animation-duration:' + (7 + i % 5) + 's';
    bitsBox.appendChild(im);
    bits.push({ el: im, z: b[4], r: b[5], pop: 0 });
  });

  /* ---- Sichqoncha bilan chuqurlik ---- */
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', function (e) { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  var props = $$('.prop'), steam = $('.steam'), steams = $$('.steam video'), heritage = $('.heritage'), parts = $('.parts'), partsH = $('.parts h3');
  var words = $$('.words span'), beats = $$('.beats li'), finale = $('.finale'), finLine = $('.finale .line > span'), finRest = $$('.finale p, .finale .btn');
  /* Ba’zi telefonlarda (iPhone “kam quvvat” rejimi, trafikni tejash) video o‘zi boshlanmaydi. Unda o‘rniga o‘zi harakatlanadigan rasm turadi */
  function play(v, no) { var p = v.parentNode && v.play(); if (p) p.catch(function (e) { if (e.name !== 'AbortError') no(); }); }
  function swap(v, src) { if (!v.parentNode) return; var im = new Image(); im.alt = ''; im.className = v.className; im.src = src; v.parentNode.replaceChild(im, v); }
  steams[1].addEventListener('loadedmetadata', function () { steams[1].currentTime = 1.9; });
  steams[0].addEventListener('canplaythrough', function () { if (wasSteam) steamPlay(true); }, { once: true });
  function steamPlay(on) {                 // ikkinchi bug‘ birinchisi yuklangach, tayyor fayldan ochiladi
    steams.forEach(function (v, i) {
      if (!on) { v.pause(); return; }
      if (i && steams[0].readyState < 3) return;
      play(v, function () { steams.forEach(function (w) { swap(w, steams[0].getAttribute('data-src')); }); });
    });
  }
  var intro = { dish: 0, bits: 0, steam: 0 }, sPrev = -1, tPrev = -1, wasSteam = null;
  var put = function (el, o, tr) { if (el._o !== o) { el._o = o; el.style.opacity = o; } if (tr != null && el._t !== tr) { el._t = tr; el.style.transform = tr; } };
  var WORDS = [[2.72, 2.96, 3.16, 3.34], [3.26, 3.44, 3.62, 3.8], [3.72, 3.88, 4.12, 4.28]], BEATS = [[2.9, 3.0, 3.2, 3.29], [3.36, 3.45, 3.64, 3.73], [3.8, 3.89, 4.12, 4.21]];

  function storyFrame(time) {
    var y = scrollY, s = y / V, live = s < 6.8;
    frames.hold(s > 5.7 && roomFrames.loaded < 62);
    mouse.x += (mouse.tx - mouse.x) * .07; mouse.y += (mouse.ty - mouse.y) * .07;
    if (!live) { if (wasSteam !== false) { wasSteam = false; steamPlay(false); } return; }

    /* Kirish qatlamlari */
    if (s < 1.6) {
      var hs = clamp(s, 0, 1.6);
      props.forEach(function (p, i) { var d = +p.dataset.depth; p.style.transform = 'translate3d(' + (mouse.x * -26 * (d * 5)).toFixed(1) + 'px,' + (hs * V * d * (i ? -1 : 1.6) + mouse.y * -12 * (d * 5)).toFixed(1) + 'px,0) rotate(' + (hs * (i ? 0 : -7)).toFixed(2) + 'deg)'; });
      bits.forEach(function (b, i) {
        var pop = clamp(intro.bits * 1.9 - i * .05, 0, 1); pop = 1 - Math.pow(1 - pop, 3);
        var o = pop * (1 - smooth(s, .85, 1.25));
        put(b.el, o.toFixed(3), 'translate3d(' + (mouse.x * b.z * 74).toFixed(1) + 'px,' + (hs * V * b.z + mouse.y * b.z * 46 + (1 - pop) * 90).toFixed(1) + 'px,0) rotate(' + (b.r + hs * b.z * -260).toFixed(1) + 'deg) scale(' + (.4 + .6 * pop).toFixed(3) + ')');
      });
    }
    var so = intro.steam * (1 - smooth(s, .06, .3));
    put(steam, so.toFixed(3));
    if ((so > .01) !== wasSteam) { wasSteam = so > .01; steamPlay(wasSteam); }

    /* Film */
    var hover = window4(s, .9, 1.1, 2.3, 2.55), t = T(s) + Math.sin(time * .85) * 1.5 * hover;
    if (Math.abs(s - sPrev) > 1e-4 || dirty || hover > 0 || intro.dish < 1 || s < .4 && (Math.abs(mouse.tx - mouse.x) > .002 || Math.abs(mouse.ty - mouse.y) > .002)) {
      frames.focus(t, s >= sPrev ? 1 : -1);
      var e = 1 - Math.pow(1 - intro.dish, 3), k = .9 + .1 * e, near = 1 - smooth(s, 0, .5);
      film.draw({ t: t, x: K.x(s) + mouse.x * -14 * near, y: K.y(s) + (1 - e) * .07 * V + mouse.y * -9 * near, s: K.s(s) * k, r: K.r(s) + (1 - e) * .09 + mouse.x * .012 * near, sh: K.sh(s) * e, a: clamp(intro.dish * 1.8, 0, 1), soft: t > 83 && t < 101 });
      dirty = false; tPrev = t;
    }

    /* Meros matni */
    var hin = smooth(s, .7, .98), hout = smooth(s, 1.74, 1.98);
    put(heritage, (hin * (1 - hout)).toFixed(3), 'translate3d(0,' + ((1 - hin) * 70 - hout * 90).toFixed(1) + 'px,0)');

    /* Masalliqlar */
    var pin = clamp((s - 2.08) / .34, 0, 1), pout = 1 - smooth(s, 2.5, 2.66);
    put(parts, pin > 0 ? pout.toFixed(3) : '0', 'scale(' + (1 + (1 - pout) * .16).toFixed(3) + ')');
    put(partsH, smooth(pin, .1, .6).toFixed(3), 'translate3d(0,' + ((1 - smooth(pin, .1, .6)) * 40).toFixed(1) + 'px,0)');
    if (pin > 0 && pout > 0) marks.forEach(function (m, i) {
      var q = smooth(pin, i * .08, i * .08 + .46);
      m.c.style.opacity = m.t.style.opacity = q; m.li.style.opacity = smooth(q, .5, 1);
      if (!port) m.p.style.strokeDashoffset = m.len * (1 - q);
    });

    /* Yaqin planlar: orqada katta so‘z, oldinda izoh */
    words.forEach(function (w, i) { var a = WORDS[i], o = window4(s, a[0], a[1], a[2], a[3]), p = (s - a[0]) / (a[3] - a[0]); put(w, o.toFixed(3), o > 0 ? 'translate3d(' + ((.5 - p) * 9).toFixed(2) + 'vw,0,0) scale(' + (.82 + .3 * clamp(p, 0, 1)).toFixed(4) + ')' : 'none'); });
    beats.forEach(function (b, i) { var a = BEATS[i], inn = smooth(s, a[0], a[1]), out = smooth(s, a[2], a[3]); put(b, (inn * (1 - out)).toFixed(3), 'perspective(900px) translate3d(0,' + ((1 - inn) * 60 - out * 44).toFixed(1) + 'px,0) rotateX(' + ((1 - inn) * -34 + out * 22).toFixed(1) + 'deg)'); });

    /* Yakun */
    var f = smooth(s, 4.98, 5.24), g = smooth(s, 5.1, 5.32);
    put(finale, f > 0 ? 1 : 0); finale.style.pointerEvents = f > .5 ? 'auto' : 'none';
    if (finLine._f !== f) { finLine._f = f; finLine.style.transform = 'translateY(' + ((1 - f) * 112).toFixed(1) + '%) rotateX(' + ((1 - f) * -50).toFixed(1) + 'deg)'; }
    finRest.forEach(function (el) { put(el, g.toFixed(3), 'translate3d(0,' + ((1 - g) * 26).toFixed(1) + 'px,0)'); });
    sPrev = s;
  }
  finale.addEventListener('focusin', function () { if (scrollY / V < 5.2) scrollTo(0, top(tale) + tale.offsetHeight - innerHeight - 2); });

  /* ==================== Restoran ichida yurish ==================== */
  var roomFrames = new M.Frames({ count: 62, step: 1, parallel: 5, reach: 8, url: function (i) { return 'assets/interyer/' + dir + '/' + pad(i) + '.webp'; }, onready: function () { roomDirty = true; } });
  var roomCanvas = $('.place__canvas'), room = new M.Room(roomCanvas, roomFrames, light ? { view: .5, img: .5 } : { view: .623, img: .632 }), roomDirty = true, roomPrev = -1, roomOn = false, roomCalm = 0, roomY = -1;
  var lantern = $('.place__lantern video'), lampOn = false, placeCopy = $$('.place__copy > *'), placeTop = 0, placeEnd = 1;

  function roomFrame() {
    var y = scrollY, a = placeTop - V * .75, b = placeEnd - V;
    if (y > placeTop - V * 3.2) roomFrames.start();
    var vis = y > placeTop - V * 1.1 && y < placeEnd + V * .1;
    if (vis !== lampOn) { lampOn = vis; if (vis) play(lantern, function () { swap(lantern, lantern.poster); }); else lantern.pause(); }
    if (!vis) return;
    var p2 = clamp((y - a) / (b - a), 0, 1), f = p2 * 61;
    // Yurganda ikki kadr aralashadi, to‘xtaganda eng yaqin butun kadrga o‘tirib tiniqlashadi
    roomCalm = Math.abs(y - roomY) > .6 ? 0 : Math.min(roomCalm + .05, 1); roomY = y;
    f += (Math.round(f) - f) * roomCalm;
    if (Math.abs(f - roomPrev) > .004 || roomDirty) {
      roomFrames.focus(f, f >= roomPrev ? 1 : -1);
      if (room.draw(f) && !roomOn) { roomOn = true; roomCanvas.style.opacity = 1; }
      roomPrev = f; roomDirty = false;
    }
    var s = (y - placeTop) / V;
    placeCopy.forEach(function (el, i) { var q = smooth(s, -.22 + i * .1, .1 + i * .1); put(el, q.toFixed(3), 'translate3d(' + ((1 - q) * 70).toFixed(1) + 'px,0,0)'); });
  }

  /* Klaviatura bilan kelinganda matn ochilgan joyga o'tamiz, aks holda tugma hali ko'rinmaydi */
  $('.place__copy').addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible') && scrollY < placeTop + V * .36) scrollTo(0, placeTop + V * .4); });

  /* ==================== Umumiy sikl ==================== */
  function refresh() {
    measure(); layout();
    placeTop = top(place); placeEnd = placeTop + place.offsetHeight;
    var v = $('.place__view'); room.size(v.clientWidth, v.clientHeight); room.focus = tikka() ? { view: .5, img: light ? .5 : .632 } : { view: .623, img: light ? .5 : .632 };
    roomDirty = true;
  }
  function tick(time) { storyFrame(time); roomFrame(); drawHead(scrollY); }

  Promise.all([M.image('assets/img/plate' + (light ? '-m' : '') + '.webp', 3, true), M.image('assets/img/dish' + (light ? '-m' : '') + '.webp', 3, true)]).then(function (im) {
    frames.start();                        // avval lagan va taom, keyin kadrlar: sekin internetda ham palov birinchi ko‘rinadi
    film = new M.Film(canvas, frames, { plate: im[0], dish: im[1] });
    refresh();
    root.classList.add('film-on');
    gsap.ticker.add(tick);
    var w0 = innerWidth, qol = mob || matchMedia('(hover: none)').matches;   // telefonda manzil qatori yashirinsa, sahna sakramaydi
    ScrollTrigger.addEventListener('refresh', refresh);
    addEventListener('resize', function () { if (innerWidth !== w0 || !qol) { w0 = innerWidth; refresh(); } });

    /* Kirish harakati: matn va sarlavhaniki css/style.css da (skriptni kutmaydi), bu yerda taom, donalar va bug‘ */
    gsap.timeline({ delay: root.classList.contains('kirmoqda') ? Math.max(0, 1.05 - performance.now() / 1000) : 0 })
      .to(intro, { dish: 1, duration: 1.7, ease: 'none' }, .05)
      .to(intro, { bits: 1, duration: 1.8, ease: 'none' }, .5)
      .to(intro, { steam: 1, duration: 2.2, ease: 'none' }, 1);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }).catch(function (e) { console.error(e); root.classList.remove('motion'); measure(); });

  /* ==================== Menyu kartochkalari ==================== */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', function () {
    gsap.fromTo('.menu__row .dish', { rotationY: -82, rotationX: 10, z: -620, x: function (i) { return 160 + i * 46; }, opacity: 0, transformOrigin: '0% 50%' },
      { rotationY: 0, rotationX: 0, z: 0, x: 0, opacity: 1, stagger: .09, ease: 'power2.out', scrollTrigger: { trigger: '.menu__row', start: 'top 98%', end: 'top 30%', scrub: .4 } });
    gsap.from('.menu__intro > *', { x: -60, opacity: 0, stagger: .08, ease: 'power2.out', scrollTrigger: { trigger: '.menu__intro', start: 'top 92%', end: 'top 45%', scrub: .4 } });
  });
  mm.add('(max-width: 760px)', function () {
    gsap.fromTo('.menu__row .dish', { rotationY: -48, z: -260, x: 120, opacity: 0, transformOrigin: '0% 50%' }, { rotationY: 0, z: 0, x: 0, opacity: 1, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: '.menu__row', start: 'top 95%', end: 'top 45%', scrub: .3 } });
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.dish__card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - .5) * 20).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--my', (y * 100).toFixed(0) + '%');
    });
    c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ==================== Band qilish bo‘limi ==================== */
  gsap.from('.booking__mint', { xPercent: -46, rotation: -38, ease: 'none', scrollTrigger: { trigger: booking, start: 'top bottom', end: 'center 55%', scrub: .6 } });
  gsap.from('.booking__arch', { yPercent: 34, ease: 'none', scrollTrigger: { trigger: booking, start: 'top bottom', end: 'bottom bottom', scrub: .6 } });
  gsap.from('.booking__basil', { yPercent: 70, rotation: 30, ease: 'none', scrollTrigger: { trigger: booking, start: 'top 90%', end: 'bottom bottom', scrub: .6 } });
  gsap.from('.booking__text > *', { y: 34, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.booking__in', start: 'top 82%' } });
  gsap.from('.form > *', { y: 40, rotationX: -40, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%', duration: .9, stagger: .07, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: '.booking__in', start: 'top 78%' } });
})();
