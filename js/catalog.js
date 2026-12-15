/* Product pages: search, machine-type filter and comparison tables.
   Everything is read from the product entries, so adding a product needs no change here. */
(function () {
  'use strict';
  var list = document.querySelector('.products');
  if (!list) return;
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var products = all('.product', list);

  var T = {
    ar: { search: 'ابحث عن ماكينة', all: 'الكل', auto: 'أوتوماتيك', semi: 'نصف أوتوماتيك', manual: 'يدوي',
          shown: 'عدد الماكينات: ', none: 'لا توجد ماكينة مطابقة. جرّب كلمة أخرى أو اسألنا على واتساب.',
          compare: 'قارن الماكينات', machine: 'الماكينة', type: 'النوع', types: 'نوع التشغيل' },
    en: { search: 'Search for a machine', all: 'All', auto: 'Automatic', semi: 'Semi-automatic', manual: 'Manual',
          shown: 'Machines shown: ', none: 'No machine matches. Try another word, or ask us on WhatsApp.',
          compare: 'Compare machines', machine: 'Machine', type: 'Type', types: 'Operation type' }
  };
  var lang = function () { return document.documentElement.lang === 'en' ? 'en' : 'ar'; };
  var make = function (tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  /* ignore hamza, ta marbuta, alef maqsura and vowel marks, so near spellings match */
  var norm = function (s) {
    return s.toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  };
  var haystack = products.map(function (p) {
    var parts = [p.id];
    all('h2, .p-body > p, .feats li', p).forEach(function (el) {
      parts.push(el.textContent, el.getAttribute('data-en') || '');
    });
    return norm(parts.join(' '));
  });

  /* search and filter bar */
  var bar = make('div', 'tools-bar'), input = make('input'), types = make('div', 'types'), count = make('p', 'count');
  var current = 'all';
  input.type = 'search';
  count.setAttribute('aria-live', 'polite');
  types.setAttribute('role', 'group');
  ['all', 'auto', 'semi', 'manual'].forEach(function (key) {
    if (key !== 'all' && !products.some(function (p) { return p.dataset.type === key; })) return;
    var b = make('button');
    b.type = 'button';
    b.dataset.type = key;
    b.setAttribute('aria-pressed', key === 'all');
    b.addEventListener('click', function () {
      current = key;
      all('button', types).forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      apply();
    });
    types.appendChild(b);
  });
  bar.appendChild(input);
  bar.appendChild(types);
  bar.appendChild(count);
  list.insertBefore(bar, list.firstChild);
  input.addEventListener('input', apply);

  var headings = all('.group', list);
  var extras = all('.jump, .also, .shots, .compare', list);

  function apply() {
    var words = norm(input.value).split(/\s+/).filter(Boolean), shown = 0;
    var filtering = words.length > 0 || current !== 'all';
    products.forEach(function (p, i) {
      var ok = (current === 'all' || p.dataset.type === current) &&
        words.every(function (w) { return haystack[i].indexOf(w) > -1; });
      p.hidden = !ok;
      if (ok) { shown++; p.classList.add('in'); }
    });
    headings.forEach(function (h) {
      var el = h.nextElementSibling, any = false;
      while (el && !el.classList.contains('group')) {
        if (el.classList.contains('product') && !el.hidden) any = true;
        el = el.nextElementSibling;
      }
      h.hidden = !any;
    });
    all('.jump, .also, .shots, .compare', list).forEach(function (el) { el.hidden = filtering; });
    var t = T[lang()];
    count.textContent = shown ? t.shown + shown : t.none;
  }

  /* comparison tables: one per section, or one for the whole page */
  function specsOf(p) {
    var out = {};
    var first = p.querySelector('.specs table');
    if (first) all('tr', first).forEach(function (tr) { out[tr.cells[0].textContent] = tr.cells[1].textContent; });
    return out;
  }
  function table(items) {
    var t = T[lang()];
    var rows = items.map(function (p) { return { p: p, s: specsOf(p) }; })
      .filter(function (r) { return Object.keys(r.s).length; });
    if (rows.length < 2) return null;
    var seen = {}, order = [];
    rows.forEach(function (r) {
      Object.keys(r.s).forEach(function (k) {
        if (!seen[k]) { seen[k] = 0; order.push(k); }
        seen[k]++;
      });
    });
    var cols = order.filter(function (k) { return seen[k] > 1; })
      .sort(function (a, b) { return seen[b] - seen[a]; }).slice(0, 4);
    if (!cols.length) return null;
    var typed = rows.some(function (r) { return r.p.dataset.type; });
    var box = make('details', 'compare'), wrap = make('div', 'scroll'), tb = make('table'),
      head = make('thead'), body = make('tbody'), hr = make('tr');
    box.appendChild(make('summary', '', t.compare + ' (' + rows.length + ')'));
    [t.machine].concat(typed ? [t.type] : [], cols).forEach(function (c) {
      var th = make('th', '', c);
      th.scope = 'col';
      hr.appendChild(th);
    });
    head.appendChild(hr);
    rows.forEach(function (r) {
      var tr = make('tr'), th = make('th'), a = make('a', '', r.p.querySelector('h2').textContent);
      th.scope = 'row';
      a.href = '#' + r.p.id;
      th.appendChild(a);
      tr.appendChild(th);
      if (typed) tr.appendChild(make('td', '', r.p.dataset.type ? t[r.p.dataset.type] : '—'));
      cols.forEach(function (c) { tr.appendChild(make('td', '', r.s[c] || '—')); });
      body.appendChild(tr);
    });
    tb.appendChild(head);
    tb.appendChild(body);
    wrap.appendChild(tb);
    box.appendChild(wrap);
    return box;
  }
  function tables() {
    all('.compare', list).forEach(function (el) { el.remove(); });
    if (headings.length) {
      headings.forEach(function (h) {
        var items = [], el = h.nextElementSibling;
        while (el && !el.classList.contains('group')) {
          if (el.classList.contains('product')) items.push(el);
          el = el.nextElementSibling;
        }
        var box = table(items);
        if (box) list.insertBefore(box, h.nextSibling);
      });
    } else {
      var box = table(products);
      if (box) list.insertBefore(box, bar.nextSibling);
    }
  }

  function labels() {
    var t = T[lang()];
    input.placeholder = t.search;
    input.setAttribute('aria-label', t.search);
    types.setAttribute('aria-label', t.types);
    all('button', types).forEach(function (b) { b.textContent = t[b.dataset.type]; });
    tables();
    apply();
  }
  new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  labels();
})();
