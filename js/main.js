/* CTG Food - layout, cart (localStorage), search and page logic. No backend. */
(function () {
  'use strict';

  /* Change this to your own WhatsApp number (country code first, digits only). */
  var WHATSAPP_NUMBER = '8801305989692';

  var FOODS = window.FOODS || [];
  var AREAS = window.AREAS || [];
  var BASE = document.body.getAttribute('data-base') || '';
  var PAGE = document.body.getAttribute('data-page') || '';
  var CART_KEY = 'ctgfood_cart';
  var MAX_QTY = 20;
  var memoryCart = [];

  /* ---------- helpers ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function money(n) { return 'Tk ' + Number(n).toLocaleString('en-US'); }

  function findFood(slug) {
    for (var i = 0; i < FOODS.length; i++) { if (FOODS[i].slug === slug) { return FOODS[i]; } }
    return null;
  }

  function foodUrl(slug) { return BASE + 'foods/' + slug + '.html'; }

  /* ---------- SVG icons ---------- */

  var I = {
    search: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    cart: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>',
    star: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
    plus: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    back: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    check: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    warn: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2L1 21h22L12 2zm0 6.5c.55 0 1 .45 1 1V14c0 .55-.45 1-1 1s-1-.45-1-1V9.5c0-.55.45-1 1-1zm0 9.5a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>',
    pin: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    phone: '<svg class="icon icon-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    whatsapp: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>'
  };

  /* ---------- flat vector food art (solid colors, replace with photos later) ---------- */

  function svgWrap(inner, label) {
    var a = label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"';
    return '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" ' + a + '>' + inner + '</svg>';
  }

  function plate() {
    return '<ellipse cx="200" cy="202" rx="134" ry="52" fill="#ffffff"/><ellipse cx="200" cy="198" rx="108" ry="37" fill="#ececec"/>';
  }

  function riceDish(c) {
    var s = plate() + '<path d="M104 196 C104 126 156 108 200 108 C244 108 296 126 296 196 Z" fill="' + c.rice + '"/>';
    [[170, 138], [205, 120], [238, 144], [148, 170], [196, 160], [250, 174], [218, 182], [176, 186]].forEach(function (p) {
      s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="9" ry="3.5" fill="' + c.grain + '" transform="rotate(-25 ' + p[0] + ' ' + p[1] + ')"/>';
    });
    [[124, 170, -14], [186, 106, 12], [258, 160, 22], [170, 178, 6]].forEach(function (m) {
      s += '<rect x="' + m[0] + '" y="' + m[1] + '" width="38" height="28" rx="12" fill="' + c.meat + '" transform="rotate(' + m[2] + ' ' + (m[0] + 19) + ' ' + (m[1] + 14) + ')"/>';
    });
    [[150, 152], [236, 128], [204, 142], [272, 190], [122, 196]].forEach(function (p) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="' + c.garnish + '"/>';
    });
    return s;
  }

  function chapPorota() {
    var s = '<ellipse cx="160" cy="214" rx="96" ry="28" fill="#c98a38"/><ellipse cx="160" cy="200" rx="96" ry="28" fill="#dba24f"/><ellipse cx="160" cy="186" rx="96" ry="28" fill="#eab863"/>';
    s += '<path d="M90 186 Q160 166 230 186" fill="none" stroke="#c98a38" stroke-width="4" stroke-linecap="round"/>';
    s += '<path d="M110 196 Q160 180 210 196" fill="none" stroke="#c98a38" stroke-width="3" stroke-linecap="round"/>';
    s += '<rect x="170" y="104" width="130" height="50" rx="25" fill="#8a3510" transform="rotate(-12 235 129)"/>';
    s += '<rect x="196" y="140" width="120" height="48" rx="24" fill="#a3441a" transform="rotate(8 256 164)"/>';
    s += '<circle cx="204" cy="124" r="6" fill="#f7efe0"/><circle cx="296" cy="180" r="6" fill="#f7efe0"/>';
    return s;
  }

  function fuchka() {
    var s = '<ellipse cx="200" cy="214" rx="140" ry="42" fill="#ffffff"/><ellipse cx="200" cy="210" rx="116" ry="30" fill="#ececec"/>';
    [[128, 176], [200, 184], [272, 176], [164, 134], [236, 134], [200, 92]].forEach(function (p) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="34" fill="#e0a24b"/><ellipse cx="' + (p[0] + 4) + '" cy="' + (p[1] - 18) + '" rx="12" ry="5" fill="#8a4a14"/><circle cx="' + (p[0] - 12) + '" cy="' + (p[1] + 6) + '" r="5" fill="#c98532"/>';
    });
    return s;
  }

  function chickenFry() {
    var s = '<path d="M236 128 L338 128 L324 242 L252 242 Z" fill="#d32f2f"/>';
    [[252, 70, -6], [268, 58, 2], [284, 66, 8], [300, 56, -2], [314, 72, 10]].forEach(function (f) {
      s += '<rect x="' + f[0] + '" y="' + f[1] + '" width="13" height="82" rx="3" fill="#f5c542" transform="rotate(' + f[2] + ' ' + (f[0] + 6) + ' ' + (f[1] + 41) + ')"/>';
    });
    s += '<path d="M236 128 L338 128 L336 150 L238 150 Z" fill="#b71c1c"/>';
    [[140, 150], [176, 206]].forEach(function (d) {
      s += '<path d="M' + (d[0] - 34) + ' ' + (d[1] + 52) + ' L' + (d[0] - 62) + ' ' + (d[1] + 82) + '" stroke="#f7efe0" stroke-width="12" stroke-linecap="round"/>';
      s += '<circle cx="' + (d[0] - 66) + '" cy="' + (d[1] + 86) + '" r="9" fill="#f7efe0"/>';
      s += '<ellipse cx="' + d[0] + '" cy="' + d[1] + '" rx="52" ry="36" fill="#b9651b" transform="rotate(-35 ' + d[0] + ' ' + d[1] + ')"/>';
      s += '<ellipse cx="' + (d[0] + 8) + '" cy="' + (d[1] - 8) + '" rx="26" ry="10" fill="#d4822f" transform="rotate(-35 ' + d[0] + ' ' + d[1] + ')"/>';
    });
    return s;
  }

  function momo() {
    var s = '<ellipse cx="200" cy="206" rx="140" ry="50" fill="#b98a50"/><ellipse cx="200" cy="200" rx="118" ry="38" fill="#d6ad72"/>';
    [[116, 142], [172, 142], [228, 142], [284, 142], [116, 188], [172, 188], [228, 188], [284, 188]].forEach(function (p) {
      s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><path d="M-28 12 Q0 -42 28 12 Q0 24 -28 12Z" fill="#f8ecd6"/>';
      s += '<path d="M-14 -4 L-10 10 M0 -10 L0 12 M14 -4 L10 10" stroke="#d8c3a0" stroke-width="3" stroke-linecap="round" fill="none"/></g>';
    });
    return s;
  }

  function glass(cx, top, bottom, wTop, wBot, bands) {
    function half(y) { return (wTop + (wBot - wTop) * (y - top) / (bottom - top)) / 2; }
    var s = '<polygon points="' + (cx - half(top)) + ',' + top + ' ' + (cx + half(top)) + ',' + top + ' ' + (cx + half(bottom)) + ',' + bottom + ' ' + (cx - half(bottom)) + ',' + bottom + '" fill="#ffffff"/>';
    bands.forEach(function (b) {
      s += '<polygon points="' + (cx - half(b[0])) + ',' + b[0] + ' ' + (cx + half(b[0])) + ',' + b[0] + ' ' + (cx + half(b[1])) + ',' + b[1] + ' ' + (cx - half(b[1])) + ',' + b[1] + '" fill="' + b[2] + '"/>';
    });
    s += '<polygon points="' + (cx - half(top)) + ',' + top + ' ' + (cx + half(top)) + ',' + top + ' ' + (cx + half(bottom)) + ',' + bottom + ' ' + (cx - half(bottom)) + ',' + bottom + '" fill="none" stroke="#bdbdbd" stroke-width="3" stroke-linejoin="round"/>';
    return s;
  }

  function drinks() {
    var s = '<line x1="160" y1="30" x2="146" y2="130" stroke="#ff6b00" stroke-width="9" stroke-linecap="round"/>';
    s += glass(136, 82, 252, 84, 56, [[112, 150, '#fde0ea'], [150, 204, '#f06292'], [204, 252, '#fff3f6']]);
    s += '<path d="M118 214 q8 -10 16 0 t16 0 M120 232 q8 -10 16 0 t16 0" fill="none" stroke="#f8bbd0" stroke-width="4" stroke-linecap="round"/>';
    s += '<circle cx="136" cy="84" r="32" fill="#fff5e1"/><circle cx="136" cy="54" r="9" fill="#c62828"/>';
    s += '<line x1="290" y1="70" x2="280" y2="150" stroke="#2e7d32" stroke-width="9" stroke-linecap="round"/>';
    s += glass(266, 112, 252, 76, 58, [[112, 134, '#fffbe8'], [134, 252, '#ffd966']]);
    return s;
  }

  var ART = {
    'mezbani-mangsho': function () { return riceDish({ rice: '#fff7e8', grain: '#e6d8bd', meat: '#9a3a14', garnish: '#2e7d32' }); },
    'kacchi-biryani': function () { return riceDish({ rice: '#f1d98f', grain: '#dcae3c', meat: '#b5651d', garnish: '#d84315' }); },
    'kala-bhuna': function () { return riceDish({ rice: '#fffaf0', grain: '#e6d8bd', meat: '#2b1710', garnish: '#d84315' }); },
    'hyderabadi-biryani': function () { return riceDish({ rice: '#f2a24d', grain: '#d9822b', meat: '#a2481a', garnish: '#2e7d32' }); },
    'beef-tehari': function () { return riceDish({ rice: '#f3c95e', grain: '#d6a336', meat: '#5b2a14', garnish: '#c62828' }); },
    'chicken-chap-porota': chapPorota,
    'fuchka-special': fuchka,
    'chicken-fry-combo': chickenFry,
    'momo-8-piece': momo,
    'faluda-lassi': drinks
  };

  function foodArt(f, labelled) {
    var fn = ART[f.slug];
    return svgWrap(fn ? fn() : plate(), labelled ? f.name : '');
  }

  function artClass(f) { return 'art-' + f.category.toLowerCase(); }

  /* ---------- cart (localStorage with in-memory fallback) ---------- */

  function readCart() {
    var raw = null;
    try { raw = window.localStorage.getItem(CART_KEY); } catch (e) { return memoryCart.slice(); }
    if (!raw) { return []; }
    try {
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) { return []; }
      return list.filter(function (i) {
        return i && findFood(i.slug) && typeof i.qty === 'number' && i.qty > 0;
      });
    } catch (e) { return []; }
  }

  function writeCart(list) {
    memoryCart = list.slice();
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked: memory fallback */ }
    updateBadge();
  }

  function addToCart(slug, qty) {
    var list = readCart();
    var found = false;
    list.forEach(function (i) {
      if (i.slug === slug) { i.qty = Math.min(MAX_QTY, i.qty + qty); found = true; }
    });
    if (!found) { list.push({ slug: slug, qty: Math.min(MAX_QTY, qty) }); }
    writeCart(list);
  }

  function setQty(slug, qty) {
    var list = readCart();
    list.forEach(function (i) { if (i.slug === slug) { i.qty = Math.max(1, Math.min(MAX_QTY, qty)); } });
    writeCart(list);
  }

  function removeItem(slug) {
    writeCart(readCart().filter(function (i) { return i.slug !== slug; }));
  }

  function clearCart() { writeCart([]); }

  function cartCount() {
    return readCart().reduce(function (n, i) { return n + i.qty; }, 0);
  }

  function cartTotal() {
    return readCart().reduce(function (n, i) { return n + findFood(i.slug).price * i.qty; }, 0);
  }

  function updateBadge() {
    var badge = $('#cart-count');
    var link = $('#cart-link');
    if (!badge) { return; }
    var n = cartCount();
    badge.textContent = n;
    badge.hidden = n === 0;
    if (link) { link.setAttribute('aria-label', n ? 'Cart, ' + n + ' items' : 'Cart'); }
  }

  /* ---------- toast ---------- */

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { return; }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }

  /* ---------- shared layout ---------- */

  function buildLayout() {
    var header = $('#site-header');
    if (header) {
      header.innerHTML =
        '<div class="header-row">' +
          '<a class="logo" href="' + BASE + 'index.html" aria-label="CTG Food home"><span>CTG</span><span>Food</span></a>' +
          '<form class="search" id="search-form" role="search" action="' + BASE + 'index.html" method="get">' +
            '<label class="visually-hidden" for="search-input">Khabar search korun</label>' +
            '<div class="search-field">' + I.search +
              '<input id="search-input" type="search" name="q" placeholder="Khabar khujun" autocomplete="off">' +
            '</div>' +
            '<ul class="search-results" id="search-results" hidden></ul>' +
          '</form>' +
          '<a class="cart-link" id="cart-link" href="' + BASE + 'cart.html" aria-label="Cart">' + I.cart +
            '<span class="cart-count" id="cart-count" hidden>0</span></a>' +
        '</div>';
    }

    var footer = $('#site-footer');
    if (footer) {
      footer.innerHTML =
        '<div class="container">' +
          '<h2>Terms &amp; Policy</h2>' +
          '<ol>' +
            '<li>Eti ekti Demo / Portfolio website.</li>' +
            '<li>Ekhane kono asol order neya hoy na ebong kono taka neya hoy na.</li>' +
            '<li>Chobi o dam shudhu matro dekhanor jonno.</li>' +
            '<li>Apnar deya nam / number kothao save hoy na.</li>' +
            '<li>Ei project ti Sami dwara shikkhamulok uddesshe banano.</li>' +
          '</ol>' +
          '<p class="footer-brand">CTG Food &ndash; Demo / Portfolio project</p>' +
        '</div>';
    }

    var wa = document.createElement('a');
    wa.className = 'wa-float';
    wa.href = 'https://wa.me/' + WHATSAPP_NUMBER;
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.setAttribute('aria-label', 'WhatsApp e message korun');
    wa.innerHTML = I.whatsapp;
    document.body.appendChild(wa);

    var t = document.createElement('div');
    t.className = 'toast';
    t.id = 'toast';
    t.setAttribute('role', 'status');
    t.hidden = true;
    document.body.appendChild(t);
  }

  /* ---------- search ---------- */

  function searchFoods(q) {
    var terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { return FOODS.slice(); }
    return FOODS.filter(function (f) {
      var hay = (f.name + ' ' + f.category + ' ' + f.description + ' ' + f.review).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) > -1; });
    });
  }

  /* Dropdown suggestions on every page except the home page (home filters the grid live). */
  function initSearchDropdown() {
    var input = $('#search-input');
    var box = $('#search-results');
    var form = $('#search-form');
    if (!input || !box || !form) { return; }

    function close() { box.hidden = true; }

    function open() {
      var q = input.value.trim();
      if (!q) { close(); return; }
      var list = searchFoods(q).slice(0, 6);
      if (!list.length) {
        box.innerHTML = '<li class="sr-empty">Kono khabar paoa jayni.</li>';
      } else {
        box.innerHTML = list.map(function (f) {
          return '<li><a href="' + foodUrl(f.slug) + '"><span>' + esc(f.name) + '</span><span class="sr-price">' + money(f.price) + '</span></a></li>';
        }).join('');
      }
      box.hidden = false;
    }

    input.addEventListener('input', open);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); }
      if (e.key === 'ArrowDown') {
        var a = box.querySelector('a');
        if (a) { e.preventDefault(); a.focus(); }
      }
    });
    box.addEventListener('keydown', function (e) {
      var links = Array.prototype.slice.call(box.querySelectorAll('a'));
      var idx = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && idx < links.length - 1) { e.preventDefault(); links[idx + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); if (idx > 0) { links[idx - 1].focus(); } else { input.focus(); } }
      if (e.key === 'Escape') { close(); input.focus(); }
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) { close(); } });
  }

  /* ---------- cards ---------- */

  function renderCard(f) {
    return '<article class="card">' +
      '<div class="card-art ' + artClass(f) + '">' + foodArt(f, false) + '</div>' +
      '<div class="card-body">' +
        '<span class="card-cat">' + esc(f.category) + '</span>' +
        '<h3 class="card-name"><a class="card-link" href="' + foodUrl(f.slug) + '">' + esc(f.name) + '</a></h3>' +
        '<span class="rating">' + I.star + f.rating.toFixed(1) + '<span class="visually-hidden"> out of 5</span></span>' +
        '<div class="card-foot"><span class="price">' + money(f.price) + '</span>' +
          '<button class="add-btn" type="button" data-add="' + f.slug + '" aria-label="Add ' + esc(f.name) + ' to cart">' + I.plus + '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ---------- home page ---------- */

  function initHome() {
    var grid = $('#food-grid');
    var note = $('#result-note');
    var filters = $('#filters');
    var input = $('#search-input');
    var form = $('#search-form');
    if (!grid) { return; }

    var params = new URLSearchParams(window.location.search);
    var state = { cat: 'All', q: params.get('q') || '' };
    input.value = state.q;

    function render() {
      var list = searchFoods(state.q).filter(function (f) { return state.cat === 'All' || f.category === state.cat; });
      if (!list.length) {
        grid.innerHTML = '';
        grid.hidden = true;
        var msg = $('#empty-state');
        msg.hidden = false;
      } else {
        grid.hidden = false;
        $('#empty-state').hidden = true;
        grid.innerHTML = list.map(renderCard).join('');
      }
      var text = 'Showing ' + list.length + (list.length === 1 ? ' food' : ' foods');
      if (state.cat !== 'All') { text += ' in ' + state.cat; }
      if (state.q.trim()) { text += ' for "' + state.q.trim() + '"'; }
      note.textContent = text;
    }

    function syncUrl() {
      try {
        var url = window.location.pathname + (state.q.trim() ? '?q=' + encodeURIComponent(state.q.trim()) : '');
        window.history.replaceState(null, '', url);
      } catch (e) { /* ignore */ }
    }

    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cat]');
      if (!btn) { return; }
      state.cat = btn.getAttribute('data-cat');
      Array.prototype.forEach.call(filters.querySelectorAll('[data-cat]'), function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      render();
    });

    input.addEventListener('input', function () { state.q = input.value; syncUrl(); render(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      state.q = input.value;
      syncUrl();
      render();
      var top = $('#menu');
      if (top) { top.scrollIntoView(); }
    });

    var reset = $('#reset-search');
    if (reset) {
      reset.addEventListener('click', function () {
        state.q = '';
        state.cat = 'All';
        input.value = '';
        Array.prototype.forEach.call(filters.querySelectorAll('[data-cat]'), function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-cat') === 'All' ? 'true' : 'false');
        });
        syncUrl();
        render();
      });
    }

    render();
  }

  /* ---------- food detail page ---------- */

  function relatedFor(food) {
    var others = FOODS.filter(function (f) { return f !== food; });
    var same = others.filter(function (f) { return f.category === food.category; });
    var rest = others.filter(function (f) { return f.category !== food.category; });
    return same.concat(rest).slice(0, 3);
  }

  function initFood() {
    var root = $('#food-detail');
    if (!root) { return; }
    var food = findFood(document.body.getAttribute('data-slug'));
    if (!food) {
      root.innerHTML = '<div class="container"><div class="empty">Ei khabar ti paoa jayni. <a href="' + BASE + 'index.html"><strong>Home e jan</strong></a></div></div>';
      return;
    }

    var qty = 1;
    root.innerHTML =
      '<div class="container">' +
        '<a class="back-link" href="' + BASE + 'index.html">' + I.back + 'Back to Home</a>' +
        '<div class="detail">' +
          '<div class="detail-art ' + artClass(food) + '">' + foodArt(food, true) + '</div>' +
          '<div class="detail-info">' +
            '<span class="card-cat">' + esc(food.category) + '</span>' +
            '<h1>' + esc(food.name) + '</h1>' +
            '<span class="rating">' + I.star + food.rating.toFixed(1) + '<span class="visually-hidden"> out of 5</span></span>' +
            '<p class="detail-price">' + money(food.price) + '</p>' +
            '<p class="detail-desc">' + esc(food.description) + '</p>' +
            '<div class="review"><span class="review-label">Customer review</span><q>' + esc(food.review) + '</q></div>' +
            '<div class="buy-row">' +
              '<div class="qty" role="group" aria-label="Quantity">' +
                '<button type="button" id="qty-minus" aria-label="Quantity komiye din">' + I.minus + '</button>' +
                '<output id="qty-val" aria-live="polite">1</output>' +
                '<button type="button" id="qty-plus" aria-label="Quantity barie din">' + I.plus + '</button>' +
              '</div>' +
              '<button class="btn" type="button" id="add-to-cart">' + I.cart + 'Add to Cart</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var val = $('#qty-val');
    $('#qty-minus').addEventListener('click', function () { qty = Math.max(1, qty - 1); val.textContent = qty; });
    $('#qty-plus').addEventListener('click', function () { qty = Math.min(MAX_QTY, qty + 1); val.textContent = qty; });
    $('#add-to-cart').addEventListener('click', function () {
      addToCart(food.slug, qty);
      toast(food.name + ' x' + qty + ' cart e add hoyeche');
    });

    var rel = $('#related');
    if (rel) {
      rel.innerHTML = '<div class="container"><h2 class="section-title">Related Foods</h2><div class="grid grid-related">' +
        relatedFor(food).map(renderCard).join('') + '</div></div>';
    }
  }

  /* ---------- cart page ---------- */

  function initCart() {
    var root = $('#cart-root');
    if (!root) { return; }
    var pending = null;

    function render() {
      var list = readCart();
      if (!list.length) {
        root.innerHTML =
          '<div class="empty"><p>Apnar cart khali.</p><p style="margin-top:16px"><a class="btn" href="' + BASE + 'index.html">Khabar dekhun</a></p></div>';
        return;
      }
      var rows = list.map(function (i) {
        var f = findFood(i.slug);
        return '<li class="cart-item">' +
          '<div class="cart-thumb ' + artClass(f) + '">' + foodArt(f, false) + '</div>' +
          '<div class="cart-item-main">' +
            '<div class="cart-item-top">' +
              '<div><a class="cart-item-name" href="' + foodUrl(f.slug) + '">' + esc(f.name) + '</a><div class="cart-item-unit">' + money(f.price) + ' each</div></div>' +
              '<div class="cart-item-line">' + money(f.price * i.qty) + '</div>' +
            '</div>' +
            '<div class="cart-item-actions">' +
              '<div class="qty" role="group" aria-label="Quantity of ' + esc(f.name) + '">' +
                '<button type="button" data-cart="dec" data-slug="' + f.slug + '" aria-label="Decrease quantity of ' + esc(f.name) + '"' + (i.qty <= 1 ? ' disabled' : '') + '>' + I.minus + '</button>' +
                '<output>' + i.qty + '</output>' +
                '<button type="button" data-cart="inc" data-slug="' + f.slug + '" aria-label="Increase quantity of ' + esc(f.name) + '"' + (i.qty >= MAX_QTY ? ' disabled' : '') + '>' + I.plus + '</button>' +
              '</div>' +
              '<button class="remove-btn" type="button" data-cart="remove" data-slug="' + f.slug + '" aria-label="Remove ' + esc(f.name) + ' from cart">Remove</button>' +
            '</div>' +
          '</div>' +
        '</li>';
      }).join('');

      root.innerHTML =
        '<div class="cart-layout">' +
          '<ul class="cart-list">' + rows + '</ul>' +
          '<aside class="summary" aria-label="Order summary">' +
            '<h2>Order Summary</h2>' +
            '<div class="summary-row summary-total"><span>Total</span><span>' + money(cartTotal()) + '</span></div>' +
            '<div class="warning" role="note">' + I.warn +
              '<p>Demo / Fake Order Only - No Real Delivery. Eti shudhu matro demo website. Ekhane order korle kono khabar asbe na.</p>' +
            '</div>' +
            '<a class="btn btn-block" href="' + BASE + 'checkout.html">Order Now</a>' +
          '</aside>' +
        '</div>';

      if (pending) {
        var target = root.querySelector('[data-cart="' + pending.action + '"][data-slug="' + pending.slug + '"]:not([disabled])');
        if (target) { target.focus(); }
        pending = null;
      }
    }

    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cart]');
      if (!btn) { return; }
      var slug = btn.getAttribute('data-slug');
      var action = btn.getAttribute('data-cart');
      var item = readCart().filter(function (i) { return i.slug === slug; })[0];
      if (!item) { return; }
      if (action === 'inc') { setQty(slug, item.qty + 1); pending = { action: 'inc', slug: slug }; }
      if (action === 'dec') { setQty(slug, item.qty - 1); pending = { action: 'dec', slug: slug }; }
      if (action === 'remove') { removeItem(slug); pending = null; var h = $('#page-title'); if (h) { h.focus(); } }
      render();
    });

    render();
  }

  /* ---------- checkout page ---------- */

  function initCheckout() {
    var root = $('#checkout-root');
    var thanks = $('#thanks');
    if (!root) { return; }

    var list = readCart();
    if (!list.length) {
      root.innerHTML = '<div class="empty"><p>Apnar cart khali. Age kichu cart e add korun.</p><p style="margin-top:16px"><a class="btn" href="' + BASE + 'index.html">Khabar dekhun</a></p></div>';
      return;
    }

    var foodNames = list.map(function (i) { return findFood(i.slug).name + ' x' + i.qty; }).join(', ');
    var lines = list.map(function (i) {
      var f = findFood(i.slug);
      return '<li><span>' + esc(f.name) + ' x' + i.qty + '</span><span>' + money(f.price * i.qty) + '</span></li>';
    }).join('');
    var areaOptions = AREAS.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('');

    root.innerHTML =
      '<div class="cart-layout">' +
        '<form class="form" id="order-form" novalidate>' +
          field('name', 'Tomar Nam', '<input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="e-name">', 'Tomar nam likhun') +
          field('mobile', I.phone.replace('class="icon', 'style="display:inline;vertical-align:-4px;margin-right:6px" class="icon') + 'Mobile Number', '<input id="f-mobile" name="mobile" type="tel" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="01XXXXXXXXX" required aria-describedby="e-mobile">', 'Mobile number 01 diye shuru hoye 11 digit hote hobe') +
          field('address', 'Thikana', '<input id="f-address" name="address" type="text" autocomplete="street-address" required aria-describedby="e-address">', 'Thikana likhun') +
          field('area', 'Area', '<select id="f-area" name="area" required aria-describedby="e-area"><option value="">Area select korun</option>' + areaOptions + '</select>', 'Area select korun') +
          '<div class="field"><label for="f-food">Khabarer Nam</label><input id="f-food" name="food" type="text" readonly value="' + esc(foodNames) + '" title="' + esc(foodNames) + '"></div>' +
          field('email', 'Email <span class="opt">(optional)</span>', '<input id="f-email" name="email" type="email" autocomplete="email" aria-describedby="e-email">', 'Email thik nai') +
          '<button class="btn btn-block" type="submit">Confirm Order</button>' +
        '</form>' +
        '<aside class="summary" aria-label="Order summary"><h2>Order Summary</h2><ul class="summary-lines">' + lines + '</ul>' +
          '<div class="summary-row summary-total"><span>Total</span><span>' + money(cartTotal()) + '</span></div></aside>' +
      '</div>';

    var form = $('#order-form');
    var mobile = $('#f-mobile');

    mobile.addEventListener('input', function () { mobile.value = mobile.value.replace(/\D/g, '').slice(0, 11); });

    function setError(id, bad) {
      var wrap = $('#' + id).closest('.field');
      var msg = wrap.querySelector('.field-error');
      wrap.classList.toggle('invalid', bad);
      msg.hidden = !bad;
      $('#' + id).setAttribute('aria-invalid', bad ? 'true' : 'false');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var checks = [
        ['f-name', $('#f-name').value.trim().length === 0],
        ['f-mobile', !/^01\d{9}$/.test(mobile.value.trim())],
        ['f-address', $('#f-address').value.trim().length === 0],
        ['f-area', $('#f-area').value === ''],
        ['f-email', $('#f-email').value.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#f-email').value.trim())]
      ];
      var firstBad = null;
      checks.forEach(function (c) {
        setError(c[0], c[1]);
        if (c[1] && !firstBad) { firstBad = c[0]; }
      });
      if (firstBad) { $('#' + firstBad).focus(); return; }

      /* Demo only: nothing is sent or stored. Just clear the cart and thank the visitor. */
      clearCart();
      root.hidden = true;
      var pt = $('#checkout-title');
      if (pt) { pt.hidden = true; }
      thanks.hidden = false;
      var h = $('#thanks-title');
      h.focus();
      window.scrollTo(0, 0);
    });
  }

  function field(key, label, control, error) {
    return '<div class="field"><label for="f-' + key + '">' + label + '</label>' + control +
      '<span class="field-error" id="e-' + key + '" hidden>' + error + '</span></div>';
  }

  /* ---------- global events + start ---------- */

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (!add) { return; }
    var f = findFood(add.getAttribute('data-add'));
    if (!f) { return; }
    addToCart(f.slug, 1);
    toast(f.name + ' cart e add hoyeche');
  });

  window.addEventListener('storage', updateBadge);

  buildLayout();
  updateBadge();
  if (PAGE === 'home') { initHome(); } else { initSearchDropdown(); }
  if (PAGE === 'food') { initFood(); }
  if (PAGE === 'cart') { initCart(); }
  if (PAGE === 'checkout') { initCheckout(); }
})();
