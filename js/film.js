/*
  Kadrlar ketma-ketligi (scroll filmi) uchun kichik dvigatel.
  Frames: fayllarni avval siyrak, keyin joriy joyga yaqinidan boshlab yuklaydi
          va ekranga kerak bo‘ladigan kadrlarni oldindan ochib qo‘yadi.
  Film:   likopcha + harakatdagi masalliqlarni bitta canvasga chizadi.
*/
(function () {
  'use strict';

  var HTTP = /^https?:$/.test(location.protocol) && 'fetch' in window;
  var BITMAP = 'createImageBitmap' in window;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  function image(url, left, first) {        // left: xato bo‘lsa, yana necha marta so‘raladi; first: navbatsiz yuklanadi
    return new Promise(function (ok, no) {
      var im = new Image();
      im.decoding = 'async';
      if (first) im.fetchPriority = 'high';
      im.onload = function () { ok(im); };
      im.onerror = function (e) { if (left > 0) setTimeout(function () { image(url, left - 1, first).then(ok, no); }, 1200); else no(e); };
      im.src = url;
    });
  }

  /* ---------------- Frames ---------------- */
  function Frames(o) {
    this.last = o.count - 1;
    this.step = o.step || 1;
    this.url = o.url;
    this.parallel = o.parallel || 6;
    this.reach = o.reach || 12;          // nechta kadr oldindan ochiladi
    this.onready = o.onready || function () {};
    this.onrough = o.onrough;             // siyrak kadrlar so‘ralgach (film yura boshlagach) bir marta chaqiriladi
    this.src = {};                        // yuklangan fayllar (Blob yoki Image)
    this.state = {};                      // 1 yuklanmoqda, 2 tayyor, 3 xato
    this.miss = {};                       // yuklanmay qolganlar: necha marta urinildi
    this.open = new Map();                // ochilgan (chizishga tayyor) kadrlar
    this.opening = new Set();
    this.active = 0; this.cursor = 0; this.dir = 1; this.loaded = 0; this.on = false; this.held = false;
    this.path = o.path || function (t) { return t; };   // vaqt → kadr raqami
    this.end = o.end || this.last;
    this.coarse = [0, this.snap(this.last)];
    for (var i = 0; i <= this.last; i += 24) this.coarse.push(this.snap(i));
    for (i = 0; i <= this.last; i += 8) this.coarse.push(this.snap(i));
  }

  Frames.prototype.snap = function (i) {
    return clamp(Math.round(i / this.step) * this.step, 0, Math.floor(this.last / this.step) * this.step);
  };

  Frames.prototype.start = function () { if (!this.on) { this.on = true; this.pump(); } };

  /* Mehmon boshqa bo‘limga o‘tganda internet o‘sha bo‘limga beriladi, qaytib kelsa yuklash davom etadi */
  Frames.prototype.hold = function (v) { if (this.held !== v) { this.held = v; if (!v && this.on) this.pump(); } };

  Frames.prototype.next = function () {
    var i, best = -1, bd = Infinity, d;
    while (this.coarse.length) { i = this.coarse.shift(); if (!this.state[i]) return i; }
    var c = this.snap(this.path(this.cursor));
    for (i = 0; i <= this.last; i += this.step) {
      if (this.state[i]) continue;
      d = Math.abs(i - c);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };

  Frames.prototype.pump = function () {
    var self = this;
    while (!this.held && this.active < this.parallel) {
      var rough = this.coarse.length > 0, i = this.next();
      if (this.onrough && !this.coarse.length) { var f = this.onrough; this.onrough = null; f(); }
      if (i < 0) return;
      this.active++; this.state[i] = 1;
      (function (k) {                      // oraliq kadrlar past navbatda: sekin internetda boshqa rasmlarni to‘sib qo‘ymaydi
        var job = HTTP ? fetch(self.url(k), { priority: rough ? 'auto' : 'low' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }) : image(self.url(k));
        job.then(function (s) { self.src[k] = s; self.state[k] = 2; self.loaded++; self.prime(); },
                 function () {             // internet uzilsa, yana ikki marta so‘raladi
                   self.state[k] = 3;
                   if ((self.miss[k] = (self.miss[k] || 0) + 1) < 3) setTimeout(function () { self.state[k] = 0; self.pump(); }, 900 * self.miss[k]);
                 })
           .then(function () { self.active--; self.pump(); });
      })(i);
    }
  };

  /* Joriy joy atrofini ochib qo‘yadi, uzoqdagilarini xotiradan chiqaradi */
  Frames.prototype.focus = function (t, dir) {
    this.cursor = t;
    if (dir) this.dir = dir;
    this.prime();
  };

  Frames.prototype.key = function (t) { return this.snap(this.path(clamp(t, 0, this.end))); };

  Frames.prototype.prime = function () {
    var c = this.cursor, st = this.step, self = this, n, k = this.key(c);
    // Aynan shu kadr hali kelmagan bo‘lsa, yuklangan eng yaqin qo‘shnisi ochiladi
    for (n = 0; n <= 24; n += st) { if (this.src[k - n]) { this.decode(k - n); break; } if (this.src[k + n]) { this.decode(k + n); break; } }
    for (n = 0; n <= this.reach && this.opening.size < 4; n++) {
      this.decode(this.key(c + n * st * this.dir));
      if (n && n <= 4) this.decode(this.key(c - n * st * this.dir));
    }
    if (this.open.size > this.reach * 2 + 8) {
      var keep = new Set();
      for (n = -this.reach - 3; n <= this.reach + 3; n++) keep.add(this.key(c + n * st));
      this.open.forEach(function (b, key) {
        if (!keep.has(key)) { if (b.close) b.close(); self.open.delete(key); }
      });
    }
  };

  Frames.prototype.decode = function (k) {
    var s = this.src[k], self = this;
    if (!s || this.open.has(k) || this.opening.has(k)) return;
    this.opening.add(k);
    var done = function (b) { self.opening.delete(k); self.open.set(k, b); self.onready(k); self.prime(); };
    var plain = function () {
      if (s instanceof Blob) {
        var u = URL.createObjectURL(s);
        image(u).then(function (im) { URL.revokeObjectURL(u); done(im); }, function () { self.opening.delete(k); });
      } else (s.decode ? s.decode().catch(function () {}) : Promise.resolve()).then(function () { done(s); });
    };
    if (BITMAP) createImageBitmap(s).then(done, plain); else plain();
  };

  /* So‘ralgan kadr yoki unga eng yaqin ochilgani */
  Frames.prototype.at = function (i) {
    var k = this.snap(i), hit = this.open.get(k), best = null, bd = Infinity;
    if (hit) return hit;
    this.open.forEach(function (b, key) { var d = Math.abs(key - k); if (d < bd) { bd = d; best = b; } });
    return best;
  };
  Frames.prototype.exact = function (i) { return this.open.get(i) || null; };

  /* ---------------- Tuval ---------------- */
  function fit(canvas, w, h, maxPixels) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    dpr = Math.min(dpr, Math.sqrt(maxPixels / Math.max(w * h, 1)));
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    return dpr;
  }

  function Film(canvas, frames, stills) {
    this.cv = canvas; this.cx = canvas.getContext('2d');
    this.fr = frames; this.plate = stills.plate; this.dish = stills.dish;
    this.mix = document.createElement('canvas'); this.mx = this.mix.getContext('2d');
    this.shade = document.createElement('canvas'); this.shade.width = 512; this.shade.height = 128;
    var g = this.shade.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(18,2,2,1)'); r.addColorStop(.45, 'rgba(18,2,2,.62)'); r.addColorStop(1, 'rgba(18,2,2,0)');
    g.scale(4, 1); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    this.TOTAL = 293;
  }

  /* Vaqt chizig‘i: 0–208 kadrlar oldinga, 209–293 da 84→0 qaytadi (osh yana yig‘iladi) */
  Film.prototype.frame = function (t) { t = clamp(t, 0, this.TOTAL); return t <= 208 ? t : this.TOTAL - t; };

  Film.prototype.size = function (w, h) { this.w = w; this.h = h; this.dpr = fit(this.cv, w, h, 5.6e6); };

  Film.prototype.draw = function (p) {
    var c = this.cx, s = p.s, h = s / 2, f = this.frame(p.t), a = p.a == null ? 1 : p.a;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (a <= 0) return;
    c.imageSmoothingQuality = 'high';
    c.translate(p.x, p.y);
    if (p.r) c.rotate(p.r);
    if (p.sh > 0) { c.globalAlpha = p.sh * a; c.drawImage(this.shade, -s * .455, s * .355, s * .91, s * .155); }
    c.globalAlpha = a;
    if (p.t < 3 && this.dish) {
      // Boshlang‘ich tiniq rasm birinchi kadrlarga erib o‘tadi
      if (p.t > .02) this.body(c, h, s, f, p.soft);
      c.globalAlpha = a * (1 - clamp(p.t / 3, 0, 1));
      c.drawImage(this.dish, -h, -h, s, s);
    } else this.body(c, h, s, f, p.soft);
    c.globalAlpha = 1;
  };

  Film.prototype.body = function (c, h, s, f, soft) {
    c.drawImage(this.plate, -h, -h, s, s);
    var st = this.fr.step, lo = Math.floor(f / st) * st, k = (f - lo) / st, A, B;
    if (soft && k > .04 && k < .96 && (A = this.fr.exact(lo)) && (B = this.fr.exact(lo + st))) {
      // Sekin joylarda ikki kadr aralashtiriladi, harakat uzilib ko‘rinmaydi
      var n = A.width, m = this.mx;
      if (this.mix.width !== n) this.mix.width = this.mix.height = n;
      m.globalCompositeOperation = 'copy'; m.globalAlpha = 1 - k; m.drawImage(A, 0, 0);
      m.globalCompositeOperation = 'lighter'; m.globalAlpha = k; m.drawImage(B, 0, 0);
      c.drawImage(this.mix, -h, -h, s, s);
      return;
    }
    var im = this.fr.at(f);
    if (im) c.drawImage(im, -h, -h, s, s);
  };

  /* Restoran zali: kamera ichkariga yuradi, yozuv o‘z joyida turadi */
  function Room(canvas, frames, focus) { this.cv = canvas; this.cx = canvas.getContext('2d', { alpha: false }); this.fr = frames; this.focus = focus; }
  Room.prototype.size = function (w, h) { this.w = w; this.h = h; fit(this.cv, w, h, 3.4e6); };
  Room.prototype.draw = function (f) {
    var c = this.cx, W = this.cv.width, H = this.cv.height, lo = Math.floor(f), k = f - lo, A = this.fr.exact(lo), B = k > .02 ? this.fr.exact(lo + 1) : null;
    if (!A) { A = this.fr.at(f); B = null; }
    if (!A) return false;
    var sc = Math.max(W / A.width, H / A.height), w = A.width * sc, h = A.height * sc;
    var x = clamp(W * this.focus.view - w * this.focus.img, W - w, 0), y = (H - h) * .5;
    c.imageSmoothingQuality = 'high';
    c.globalAlpha = 1; c.drawImage(A, x, y, w, h);
    if (B) { c.globalAlpha = k; c.drawImage(B, x, y, w, h); c.globalAlpha = 1; }
    return true;
  };

  window.MilliyFilm = { Frames: Frames, Film: Film, Room: Room, image: image, clamp: clamp };
})();
