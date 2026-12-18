(function () {
  'use strict';

  var root = document.documentElement;
  var posts = window.RM_POSTS || [];
  var IG = 'https://www.instagram.com/p/';
  var $ = function (id) { return document.getElementById(id); };
  var BASE = root.dataset.root || ''; // '../' on the Russian page, which lives in /ru/
  var img = function (code) { return BASE + 'img/ig/' + code + '.jpg'; };
  // the few labels a script has to set itself; all other text is in the HTML
  var T = {
    uz: { toLight: 'Yorug‘ rejimga o‘tish', toDark: 'Tungi rejimga o‘tish', work: 'Reklama Master ishi, ', video: 'Instagram video', map: 'Reklama Master ofisi Yandex Xaritada' },
    ru: { toLight: 'Включить светлую тему', toDark: 'Включить ночной режим', work: 'Работа Reklama Master, ', video: 'Видео из Instagram', map: 'Офис Reklama Master на Яндекс Картах' }
  }[root.lang] || {};
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  /* ---------- light / dark theme ---------- */

  var themeBtn = $('theme');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function setTheme(dark, remember) {
    root.dataset.light = dark ? 'night' : 'day';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeBtn.title = dark ? T.toLight : T.toDark;
    themeMeta.setAttribute('content', dark ? '#070B26' : '#E9ECF1');
    if (remember) {
      try { localStorage.setItem('rm-theme', dark ? 'dark' : 'light'); } catch (e) {}
    }
  }

  themeBtn.addEventListener('click', function () { setTheme(root.dataset.light !== 'night', true); });
  // follow the device setting until the visitor picks a theme here
  systemDark.addEventListener('change', function (e) {
    var saved = null;
    try { saved = localStorage.getItem('rm-theme'); } catch (err) {}
    if (!saved) setTheme(e.matches, false);
  });
  setTheme(root.dataset.light === 'night', false);

  /* ---------- language switch: stay on the same section or service ---------- */

  Array.prototype.forEach.call(document.querySelectorAll('.lang a'), function (a) {
    a.addEventListener('click', function () { a.href = a.href.split('#')[0] + location.hash; });
  });

  /* ---------- Instagram wall ----------
     The chips and the first page of tiles are already in the HTML (tools/build_pages.py),
     so the content is there without scripts. This only filters and pages. */

  var PAGE = window.innerWidth < 760 ? 12 : 18;
  var filter = 'all';
  var shown = PAGE;

  function inCat(cat) {
    return cat === 'all' ? posts : posts.filter(function (p) { return p.k.indexOf(cat) !== -1; });
  }

  function tile(p) {
    var alt = p.t || T.work + p.dt;
    return '<li><a class="tile' + (p.v ? ' tile-video' : '') + '" href="' + IG + p.c + '/" target="_blank" rel="noopener" data-ig="' + p.c + '">' +
      '<img src="' + img(p.c) + '" alt="' + esc(alt) + '" loading="lazy" width="360" height="450">' +
      '<span class="tile-cap">' + (p.t ? '<span class="tile-t">' + esc(p.t) + '</span>' : '') +
      '<time datetime="' + p.d + '">' + p.dt + '</time></span></a></li>';
  }

  function renderGrid() {
    var list = inCat(filter);
    $('grid').innerHTML = list.slice(0, shown).map(tile).join('');
    $('more').parentNode.hidden = shown >= list.length;
    Array.prototype.forEach.call($('chips').children, function (chip) {
      chip.setAttribute('aria-pressed', String(chip.dataset.cat === filter));
    });
  }

  function setFilter(cat) { filter = cat; shown = PAGE; renderGrid(); }

  $('chips').addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (chip) setFilter(chip.dataset.cat);
  });
  $('more').addEventListener('click', function () { shown += PAGE; renderGrid(); });
  if ($('grid').children.length !== Math.min(PAGE, posts.length)) renderGrid();

  /* ---------- the sample wall ----------
     Plates and all twelve service panels are in the HTML; a plate shows its panel.
     Each panel has its own address (#xizmat-banner), so a link can open a service. */

  var wall = $('wall');
  var detail = $('detail');

  function selectService(id, animate) {
    var panel = $('xizmat-' + id);
    if (!panel) return false;
    Array.prototype.forEach.call(wall.children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.id === id));
    });
    Array.prototype.forEach.call(detail.children, function (p) {
      p.classList.toggle('is-on', p === panel);
    });
    if (animate) {
      detail.classList.remove('swap');
      void detail.offsetWidth; // restart the cue that shows the panel changed
      detail.classList.add('swap');
    }
    return true;
  }

  wall.addEventListener('click', function (e) {
    var plate = e.target.closest('.plate');
    if (plate) selectService(plate.dataset.id, true);
  });
  detail.addEventListener('click', function (e) {
    var b = e.target.closest('[data-show]');
    if (!b) return;
    e.preventDefault();
    setFilter(b.dataset.show);
    $('instagram').scrollIntoView();
  });

  function openFromAddress() {
    var m = /^#xizmat-([a-z]+)$/.exec(location.hash);
    if (!m || !selectService(m[1], true)) return;
    var plate = wall.querySelector('[data-id="' + m[1] + '"]');
    wall.scrollLeft = plate.offsetLeft - wall.offsetLeft - 16; // the phone strip scrolls sideways
    detail.scrollIntoView({ block: 'center' });
  }
  window.addEventListener('hashchange', openFromAddress);
  openFromAddress();

  /* ---------- video player: Instagram's own embed, loaded only when a post is opened ---------- */

  var player = $('player');
  var frame = $('player-frame');
  var group = [];
  var at = 0;

  function openAt(i) {
    at = i;
    var code = group[i].dataset.ig;
    frame.classList.remove('ready');
    frame.style.height = '';
    frame.innerHTML = '<img class="player-poster" src="' + img(code) + '" alt="">' +
      '<iframe title="' + T.video + '" src="https://www.instagram.com/p/' + code + '/embed/" scrolling="no" ' +
      'allow="autoplay; encrypted-media; fullscreen; picture-in-picture"></iframe>';
    $('player-prev').hidden = i === 0;
    $('player-next').hidden = i === group.length - 1;
    if (!player.open) {
      player.showModal();
      root.classList.add('locked');
    }
  }

  function step(d) {
    var j = at + d;
    if (j >= 0 && j < group.length) openAt(j);
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-ig]');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var box = link.closest('[data-ig-group]') || link.parentNode;
    // only links that are on screen (the hero keeps a day and a night photo of the building)
    group = Array.prototype.filter.call(box.querySelectorAll('a[data-ig]'), function (l) { return l.offsetParent !== null; });
    openAt(group.indexOf(link));
  });

  // The embed reports its own height; size the frame to it so nothing is cut off.
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://www.instagram.com') return;
    var iframe = frame.querySelector('iframe');
    if (!iframe || e.source !== iframe.contentWindow) return;
    var msg;
    try { msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (msg && msg.type === 'MEASURE' && msg.details && msg.details.height) {
      frame.style.height = msg.details.height + 'px';
      frame.classList.add('ready');
    }
  });

  $('player-prev').addEventListener('click', function () { step(-1); });
  $('player-next').addEventListener('click', function () { step(1); });
  $('player-close').addEventListener('click', function () { player.close(); });
  player.addEventListener('click', function (e) { if (e.target === player) player.close(); });
  player.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  player.addEventListener('close', function () {
    frame.innerHTML = ''; // stops the video
    root.classList.remove('locked');
  });

  /* ---------- map: Yandex widget, loaded when the contact section comes near ---------- */

  var map = $('map');
  function loadMap() {
    if (map.dataset.loaded) return;
    map.dataset.loaded = '1';
    var f = document.createElement('iframe');
    f.title = T.map;
    f.allowFullscreen = true;
    map.innerHTML = '';
    map.appendChild(f);
    f.src = map.dataset.src;
  }
  if ('IntersectionObserver' in window) {
    var mo = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { loadMap(); mo.disconnect(); }
    }, { rootMargin: '600px' });
    mo.observe(map);
  } else {
    loadMap();
  }
})();
