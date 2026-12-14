(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Language: Arabic lives in the HTML, English in data-en* attributes */
  var textEls = $('[data-en]');
  textEls.forEach(function (el) { el.dataset.ar = el.textContent; });
  var attrEls = [];
  [['data-en-label', 'aria-label'], ['data-en-alt', 'alt'], ['data-en-placeholder', 'placeholder'], ['data-en-href', 'href']].forEach(function (pair) {
    $('[' + pair[0] + ']').forEach(function (el) {
      attrEls.push({ el: el, name: pair[1], ar: el.getAttribute(pair[1]), en: el.getAttribute(pair[0]) });
    });
  });
  var lang = 'ar';
  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ar';
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    textEls.forEach(function (el) { el.textContent = lang === 'en' ? el.getAttribute('data-en') : el.dataset.ar; });
    attrEls.forEach(function (a) { a.el.setAttribute(a.name, a[lang]); });
    try { localStorage.setItem('ppt-lang', lang); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem('ppt-lang'); } catch (e) {}
  setLang(new URLSearchParams(location.search).get('lang') || saved || 'ar');
  $('[data-lang-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(lang === 'ar' ? 'en' : 'ar'); });
  });

  /* Mobile menu */
  var burger = document.querySelector('.burger');
  var drawer = document.getElementById('drawer');
  function menu(open) { drawer.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); }
  burger.addEventListener('click', function () { menu(!drawer.classList.contains('open')); });
  drawer.addEventListener('click', function (e) { if (e.target.tagName === 'A') menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* Products menu under "Solutions": opens on hover, or with the arrow on touch and keyboard */
  var item = document.querySelector('.has-menu');
  if (item) {
    var chev = item.querySelector('.chev'), closeTimer;
    var setMenu = function (open) { clearTimeout(closeTimer); item.classList.toggle('open', open); chev.setAttribute('aria-expanded', open); };
    item.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setMenu(true); });
    item.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') closeTimer = setTimeout(function () { setMenu(false); }, 220); });
    chev.addEventListener('click', function () { setMenu(!item.classList.contains('open')); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) setMenu(false); });
    item.querySelector('.mega').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (!item.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* Product photos: thumbnails and enlarge */
  $('.thumb').forEach(function (b) {
    b.addEventListener('click', function () {
      var media = b.closest('.p-media');
      media.querySelector('.zoom img').src = b.dataset.src;
      media.querySelectorAll('.thumb').forEach(function (o) { o.classList.toggle('on', o === b); });
    });
  });
  var box = document.querySelector('.lightbox');
  if (box) {
    $('.zoom').forEach(function (b) {
      b.addEventListener('click', function () {
        var from = b.querySelector('img'), to = box.querySelector('img');
        to.src = from.src; to.alt = from.alt;
        box.showModal();
      });
    });
    box.addEventListener('click', function (e) { if (e.target.tagName !== 'IMG') box.close(); });
  }

  /* Hero slider */
  if (document.querySelector('.hero')) {
    var slides = $('.slide'), dots = document.querySelector('.dots'), current = 0, timer;
    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', String(i + 1));
      b.addEventListener('click', function () { show(i); play(); });
      dots.appendChild(b);
    });
    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('active', n === current); });
      Array.prototype.forEach.call(dots.children, function (d, n) { d.setAttribute('aria-selected', n === current); });
    }
    function play() { clearInterval(timer); if (!reduced) timer = setInterval(function () { show(current + 1); }, 6500); }
    var hero = document.querySelector('.hero');
    hero.addEventListener('mouseenter', function () { clearInterval(timer); });
    hero.addEventListener('mouseleave', play);
    show(0); play();
  }

  /* Process carousel arrows */
  var track = document.querySelector('.track');
  $('[data-scroll]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!track) return;
      var step = track.firstElementChild.getBoundingClientRect().width + 22;
      var sign = root.dir === 'rtl' ? -1 : 1;
      track.scrollBy({ left: sign * Number(b.dataset.scroll) * step, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* Scroll state: active section and back-to-top */
  var subLinks = $('.subnav ul a'), totop = document.querySelector('.totop');
  function onScroll() {
    var active = null;
    subLinks.forEach(function (a) {
      var href = a.getAttribute('href');
      var s = href.charAt(0) === '#' && document.querySelector(href);
      if (s && s.getBoundingClientRect().top < 200) active = a;
    });
    if (!document.body.classList.contains('catalog')) subLinks.forEach(function (a) { a.classList.toggle('on', a === active); });
    totop.classList.toggle('show', window.scrollY > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll */
  if ('IntersectionObserver' in window) {
    root.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $('.reveal').forEach(function (el) { io.observe(el); });
  }

  /* Inquiry form opens WhatsApp with a prefilled message */
  if (document.querySelector('#inquiry')) {
    document.getElementById('inquiry').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target.elements;
      var ar = lang === 'ar';
      var fields = [['name', 'الاسم', 'Name'], ['company', 'الشركة', 'Company'], ['phone', 'الهاتف', 'Phone'], ['product', 'المنتج', 'Product'],
        ['pack', 'العبوة', 'Container'], ['capacity', 'الطاقة الإنتاجية', 'Capacity'], ['message', 'الرسالة', 'Message']];
      var msg = [ar ? 'مرحباً PPT GROUP، أرغب في دراسة مشروع:' : 'Hello PPT GROUP, I would like to discuss a project:'];
      fields.forEach(function (d) {
        var v = f.namedItem(d[0]).value.trim();
        if (v) msg.push(d[ar ? 1 : 2] + ': ' + v);
      });
      msg = msg.join('\n');
      window.open('https://wa.me/201050896750?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
