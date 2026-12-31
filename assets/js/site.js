---
# Processed by Jekyll so it can share the Octicons in _data/octicons.yml. Avoid double curly braces below.
layout: null
sitemap: false
---
(function () {
  'use strict';

  var root = document.documentElement;
  var ICONS = {{ site.data.octicons | jsonify }};
  var URLS = {
    home: {{ '/' | relative_url | jsonify }},
    posts: {{ '/posts/' | relative_url | jsonify }},
    about: {{ '/about/' | relative_url | jsonify }},
    rss: {{ '/atom.xml' | relative_url | jsonify }},
    feed: {{ '/feed.json' | relative_url | jsonify }}
  };
  var EMAIL = {{ site.email | jsonify }};

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function icon(name, cls) {
    return '<svg class="octicon' + (cls ? ' ' + cls : '') + '" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">' + (ICONS[name] || '') + '</svg>';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------------------------------------------------------------------------
  // Theme: dark (default) -> light -> dimmed -> dark. The choice is saved in localStorage.
  var THEMES = ['dark', 'light', 'dimmed'];
  var THEME_LABEL = { light: 'Light', dark: 'Dark', dimmed: 'Dark dimmed' };
  var UTTERANCES_THEME = { light: 'github-light', dark: 'github-dark', dimmed: 'dark-blue' };

  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (THEMES.indexOf(t) !== -1) return t;
    return 'dark';
  }
  function nextTheme() { return THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length]; }

  var toggle = $('#theme-toggle');
  function updateToggle() {
    if (!toggle) return;
    var label = 'Theme: ' + THEME_LABEL[currentTheme()] + '. Switch to ' + THEME_LABEL[nextTheme()].toLowerCase() + ' (t)';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }
  function setUtterancesTheme() {
    var frame = $('.utterances-frame');
    if (frame) frame.contentWindow.postMessage({ type: 'set-theme', theme: UTTERANCES_THEME[currentTheme()] }, 'https://utteranc.es');
  }
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    root.setAttribute('data-color-mode', t === 'light' ? 'light' : 'dark');
    root.setAttribute('data-dark-theme', t === 'dimmed' ? 'dark_dimmed' : 'dark');
    try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ }
    updateToggle();
    setUtterancesTheme();
  }
  function cycleTheme() { applyTheme(nextTheme()); }

  if (toggle) toggle.addEventListener('click', cycleTheme);
  updateToggle();

  // Show "Ctrl K" instead of "⌘K" outside Apple platforms.
  if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)) {
    $$('[data-mod-key]').forEach(function (k) { k.textContent = 'Ctrl K'; });
  }

  // ---------------------------------------------------------------------------
  // Header: glass after scrolling, and the sliding underline under the nav links.
  var headerEl = $('.site-header');
  if (headerEl) {
    var setScrolled = function () { headerEl.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', setScrolled, { passive: true });
    setScrolled();

    // Show the header name only once the page's own intro (which already says the name) is out of view.
    if (headerEl.classList.contains('name-hidden')) {
      var nameAnchor = $('[data-name-anchor]');
      if (!nameAnchor || !('IntersectionObserver' in window)) {
        headerEl.classList.remove('name-hidden');
      } else {
        new IntersectionObserver(function (entries) {
          headerEl.classList.toggle('name-hidden', entries[0].isIntersecting);
        }, { rootMargin: '-' + headerEl.offsetHeight + 'px 0px 0px 0px' }).observe(nameAnchor);
      }
    }
  }

  var navLinks = $('.nav-links');
  var indicator = $('.nav-indicator');
  if (navLinks && indicator) {
    var current = $('.nav-link.selected', navLinks);
    var moveIndicator = function (link, animate) {
      if (!animate) indicator.style.transition = 'none';
      if (!link) {
        indicator.classList.remove('is-on');
      } else {
        // Underline spans the link text, not its padding.
        indicator.style.width = (link.offsetWidth - 20) + 'px';
        indicator.style.transform = 'translateX(' + (link.offsetLeft + 10) + 'px)';
        indicator.classList.add('is-on');
      }
      if (!animate) { indicator.offsetWidth; indicator.style.transition = ''; }
    };
    moveIndicator(current, false);
    $$('.nav-link', navLinks).forEach(function (link) {
      link.addEventListener('mouseenter', function () { moveIndicator(link, indicator.classList.contains('is-on')); });
      link.addEventListener('focus', function () { moveIndicator(link, indicator.classList.contains('is-on')); });
    });
    navLinks.addEventListener('mouseleave', function () { moveIndicator(current, true); });
    navLinks.addEventListener('focusout', function (e) { if (!navLinks.contains(e.relatedTarget)) moveIndicator(current, true); });
    // Fonts change the link widths once they load.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveIndicator(current, false); });
    window.addEventListener('resize', function () { moveIndicator(current, false); });
  }

  // ---------------------------------------------------------------------------
  // Command palette (⌘K or /). Searches posts from /feed.json.
  var palette = $('#palette');
  var shortcuts = $('#shortcuts');
  var input = $('#palette-input');
  var list = $('#palette-list');
  var posts = null;
  var loading = null;
  var entries = [];
  var active = 0;

  var COMMANDS = [
    { title: 'Home', sub: 'Go to the home page', icon: 'home', href: URLS.home },
    { title: 'Posts', sub: 'All posts, filter by tag', icon: 'book', href: URLS.posts },
    { title: 'About', sub: 'Who writes this', icon: 'person', href: URLS.about },
    { title: 'Switch theme', sub: 'Dark, light, dark dimmed', icon: 'sun', action: cycleTheme },
    { title: 'Keyboard shortcuts', sub: 'Press ? anywhere', icon: 'command-palette', action: function () { shortcuts.showModal(); } },
    { title: 'RSS feed', sub: 'Subscribe in your reader', icon: 'rss', href: URLS.rss }
  ];
  if (EMAIL) COMMANDS.splice(3, 0, { title: 'Email me', sub: EMAIL, icon: 'mail', href: 'mailto:' + EMAIL });

  function loadPosts() {
    if (posts) return Promise.resolve(posts);
    if (!loading) {
      loading = fetch(URLS.feed)
        .then(function (r) { return r.json(); })
        .then(function (feed) {
          posts = feed.items.map(function (it) {
            return {
              title: it.title,
              href: it.url.replace(/^https?:\/\/[^/]+/, ''),
              tags: it.tags || [],
              date: it.date_published,
              text: (it.content_text || '').replace(/\s+/g, ' ').trim()
            };
          });
          return posts;
        })
        .catch(function () { posts = []; return posts; });
    }
    return loading;
  }

  function highlight(text, terms) {
    if (!terms.length) return escapeHtml(text);
    var re = new RegExp('(' + terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig');
    return text.split(re).map(function (part, i) {
      return i % 2 ? '<mark>' + escapeHtml(part) + '</mark>' : escapeHtml(part);
    }).join('');
  }

  function snippet(text, term) {
    var i = text.toLowerCase().indexOf(term);
    if (i < 0) return '';
    var start = Math.max(0, i - 30);
    return (start > 0 ? '…' : '') + text.slice(start, i + 70) + '…';
  }

  function formatDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function search(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var found = (posts || []).map(function (p) {
      var title = p.title.toLowerCase(), tags = p.tags.join(' ').toLowerCase(), text = p.text.toLowerCase();
      var score = 0, sub = null;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i];
        if (title.indexOf(t) !== -1) score += 10;
        else if (tags.indexOf(t) !== -1) score += 5;
        else if (text.indexOf(t) !== -1) { score += 1; if (!sub) sub = snippet(p.text, t); }
        else return null;
      }
      return { item: p, score: score, sub: sub };
    }).filter(Boolean);
    found.sort(function (a, b) { return b.score - a.score || (a.item.date < b.item.date ? 1 : -1); });
    if (!terms.length) found = found.slice(0, 6);

    var cmds = COMMANDS.filter(function (c) {
      var hay = (c.title + ' ' + c.sub).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    return { terms: terms, posts: found, commands: cmds };
  }

  function render() {
    var res = search(input.value.trim());
    var html = '';
    entries = [];

    function add(e, title, sub, iconName) {
      var id = 'palette-item-' + entries.length;
      entries.push(e);
      html += '<li class="palette-item" role="option" id="' + id + '" data-index="' + (entries.length - 1) + '">' +
        '<a href="' + escapeHtml(e.href || '#') + '" tabindex="-1">' + icon(iconName) +
        '<span class="palette-item-text"><span class="palette-item-title">' + title + '</span>' +
        (sub ? '<span class="palette-item-sub">' + sub + '</span>' : '') + '</span></a></li>';
    }

    if (res.posts.length) {
      html += '<li class="palette-group" role="presentation">' + (res.terms.length ? 'Posts' : 'Recent posts') + '</li>';
      res.posts.forEach(function (r) {
        var p = r.item;
        var sub = r.sub ? highlight(r.sub, res.terms) : escapeHtml([formatDate(p.date)].concat(p.tags).join(' · '));
        add(p, highlight(p.title, res.terms), sub, 'note');
      });
    }
    if (res.commands.length) {
      html += '<li class="palette-group" role="presentation">Pages and actions</li>';
      res.commands.forEach(function (c) { add(c, highlight(c.title, res.terms), escapeHtml(c.sub), c.icon); });
    }
    if (!entries.length) {
      html = '<li class="palette-empty" role="presentation">' + (posts ? 'No results for “' + escapeHtml(input.value.trim()) + '”' : 'Loading…') + '</li>';
    }
    list.innerHTML = html;
    setActive(0);
  }

  function setActive(i) {
    if (!entries.length) { input.removeAttribute('aria-activedescendant'); return; }
    active = (i + entries.length) % entries.length;
    $$('.palette-item', list).forEach(function (li) {
      var on = Number(li.getAttribute('data-index')) === active;
      li.setAttribute('aria-selected', String(on));
      if (on) {
        input.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function runEntry(i) {
    var e = entries[i];
    if (!e) return;
    palette.close();
    if (e.action) e.action();
    else window.location.href = e.href;
  }

  function openPalette() {
    if (!palette || palette.open) return;
    if (shortcuts && shortcuts.open) shortcuts.close();
    input.value = '';
    palette.showModal();
    input.focus();
    render();
    loadPosts().then(function () { if (palette.open) render(); });
  }

  if (palette) {
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); runEntry(active); }
    });
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest('.palette-item');
      if (li && Number(li.getAttribute('data-index')) !== active) setActive(Number(li.getAttribute('data-index')));
    });
    list.addEventListener('click', function (e) {
      var li = e.target.closest('.palette-item');
      if (!li) return;
      e.preventDefault();
      runEntry(Number(li.getAttribute('data-index')));
    });
    // Close when clicking the backdrop.
    [palette, shortcuts].forEach(function (d) {
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    });
    $$('[data-open-palette]').forEach(function (b) { b.addEventListener('click', openPalette); });
  }

  // ---------------------------------------------------------------------------
  // GitHub-style keyboard shortcuts.
  var goPending = false, goTimer = null;
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.open) palette.close(); else openPalette();
      return;
    }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
    if ((palette && palette.open) || (shortcuts && shortcuts.open)) return;

    if (goPending) {
      goPending = false;
      clearTimeout(goTimer);
      var dest = { h: URLS.home, p: URLS.posts, a: URLS.about }[e.key];
      if (dest) { e.preventDefault(); window.location.href = dest; }
      return;
    }
    if (e.key === '/') { e.preventDefault(); openPalette(); }
    else if (e.key === '?') { e.preventDefault(); shortcuts.showModal(); }
    else if (e.key === 't') { cycleTheme(); }
    else if (e.key === 'g') {
      goPending = true;
      goTimer = setTimeout(function () { goPending = false; }, 1500);
    }
  });

  // ---------------------------------------------------------------------------
  // GitHub alerts: a blockquote starting with [!NOTE], [!TIP], [!IMPORTANT], [!WARNING] or [!CAUTION].
  var ALERTS = {
    note: ['info', 'Note'],
    tip: ['light-bulb', 'Tip'],
    important: ['report', 'Important'],
    warning: ['alert', 'Warning'],
    caution: ['stop', 'Caution']
  };
  $$('.markdown-body blockquote').forEach(function (bq) {
    var p = bq.firstElementChild;
    if (!p || p.tagName !== 'P') return;
    var m = p.innerHTML.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(<br\s*\/?>)?\s*/i);
    if (!m) return;
    var type = m[1].toLowerCase();
    p.innerHTML = p.innerHTML.slice(m[0].length);
    if (!p.innerHTML.trim()) p.remove();

    var alert = document.createElement('div');
    alert.className = 'markdown-alert markdown-alert-' + type;
    var title = document.createElement('p');
    title.className = 'markdown-alert-title';
    title.innerHTML = icon(ALERTS[type][0]) + ALERTS[type][1];
    alert.appendChild(title);
    while (bq.firstChild) alert.appendChild(bq.firstChild);
    bq.replaceWith(alert);
  });

  // ---------------------------------------------------------------------------
  // Code blocks: file-style header with language, line count and a copy button.
  $$('.markdown-body pre').forEach(function (pre) {
    var block = pre.closest('.highlighter-rouge') || pre;
    if (block.parentElement.classList.contains('code-block')) return;
    var m = (block.className || '').match(/language-([\w+#.-]+)/);
    var lang = m ? m[1] : 'text';
    if (lang === 'plaintext') lang = 'text';
    var code = pre.querySelector('code') || pre;
    var lines = code.textContent.replace(/\n$/, '').split('\n').length;

    var wrap = document.createElement('div');
    wrap.className = 'code-block';
    var header = document.createElement('div');
    header.className = 'code-header';
    header.innerHTML = icon('file-code') + '<span class="code-lang">' + escapeHtml(lang) + '</span>' +
      '<span class="code-lines">' + lines + (lines === 1 ? ' line' : ' lines') + '</span>';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-octicon copy-btn m-0';
    btn.setAttribute('aria-label', 'Copy code');
    btn.innerHTML = icon('copy') + '<span>Copy</span>';
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(code.innerText.replace(/\n$/, '')).then(function () {
        btn.innerHTML = icon('check') + '<span>Copied!</span>';
        btn.classList.add('copied');
        setTimeout(function () {
          btn.innerHTML = icon('copy') + '<span>Copy</span>';
          btn.classList.remove('copied');
        }, 1500);
      });
    });
    header.appendChild(btn);

    block.parentNode.insertBefore(wrap, block);
    wrap.appendChild(header);
    wrap.appendChild(block);
  });

  // ---------------------------------------------------------------------------
  // Outline (table of contents) for posts with 3+ headings, with scroll-spy.
  var toc = $('#toc');
  var article = $('#post-content');
  var siteHeader = $('.site-header');
  function headerHeight() { return siteHeader ? siteHeader.offsetHeight : 0; }

  if (toc && article) {
    var heads = $$('h2[id], h3[id]', article);
    if (heads.length >= 3) {
      var topLevel = Math.min.apply(null, heads.map(function (h) { return Number(h.tagName[1]); }));
      $('.toc-list', toc).innerHTML = heads.map(function (h) {
        var sub = Number(h.tagName[1]) > topLevel ? ' class="toc-sub"' : '';
        return '<li' + sub + '><a href="#' + encodeURIComponent(h.id) + '" data-target="' + escapeHtml(h.id) + '">' + escapeHtml(h.textContent) + '</a></li>';
      }).join('');
      toc.hidden = false;

      var wide = window.matchMedia('(min-width: 1012px)');
      var syncOpen = function () { toc.open = wide.matches; };
      syncOpen();
      wide.addEventListener('change', syncOpen);

      var tocLinks = $$('a', toc);
      var spy = function () {
        var current = heads[0];
        for (var i = 0; i < heads.length; i++) {
          if (heads[i].getBoundingClientRect().top <= headerHeight() + 40) current = heads[i];
          else break;
        }
        tocLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-target') === current.id); });
      };
      window.addEventListener('scroll', spy, { passive: true });
      spy();
    }
  }

  // ---------------------------------------------------------------------------
  // Reading progress bar.
  var bar = $('#read-progress');
  if (bar && article) {
    var ticking = false;
    var progress = function () {
      ticking = false;
      var r = article.getBoundingClientRect();
      var span = Math.max(1, r.height - window.innerHeight + headerHeight());
      var p = Math.min(1, Math.max(0, (headerHeight() - r.top) / span));
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) p = 1;
      bar.style.transform = 'scaleX(' + p + ')';
    };
    var onScroll = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(progress); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    progress();
  }

  // ---------------------------------------------------------------------------
  // Tag filter on /posts/. The tag lives in the URL hash, e.g. /posts/#java.
  var filterBar = $('.tag-filter');
  if (filterBar) {
    var buttons = $$('[data-filter]', filterBar);
    var rows = $$('.post-list > li');
    var filter = function (tag) {
      var known = buttons.some(function (b) { return b.getAttribute('data-filter') === tag; });
      if (!known) tag = 'all';
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === tag)); });
      rows.forEach(function (li) {
        var tags = (li.getAttribute('data-tags') || '').trim().split(/\s+/);
        li.hidden = !(tag === 'all' || tags.indexOf(tag) !== -1);
      });
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var tag = b.getAttribute('data-filter');
        history.replaceState(null, '', tag === 'all' ? window.location.pathname : '#' + tag);
        filter(tag);
      });
    });
    window.addEventListener('hashchange', function () { filter(window.location.hash.slice(1)); });
    filter(window.location.hash.slice(1) || 'all');
  }

  // ---------------------------------------------------------------------------
  // Home: scroll cue, fade-up reveal of the latest posts, and the card spotlight.
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cue = $('.scroll-cue');
  if (cue) {
    var toggleCue = function () { cue.classList.toggle('is-hidden', window.scrollY > 40); };
    window.addEventListener('scroll', toggleCue, { passive: true });
    toggleCue();
    cue.addEventListener('click', function (e) {
      var target = $(cue.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // Once revealed, drop the reveal classes so hover effects aren't slowed by the stagger delay.
  function revealDone(el) { el.classList.remove('reveal', 'is-visible'); el.style.removeProperty('--i'); }
  var reveals = $$('.reveal');
  if (reveals.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(revealDone);
    } else {
      var io = new IntersectionObserver(function (entries) {
        var batch = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          io.unobserve(el);
          el.style.setProperty('--i', batch++);
          el.classList.add('is-visible');
          el.addEventListener('transitionend', function onEnd(ev) {
            if (ev.propertyName !== 'opacity') return;
            el.removeEventListener('transitionend', onEnd);
            revealDone(el);
          });
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  $$('.post-card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // ---------------------------------------------------------------------------
  // Copy buttons: <button data-copy="text">. Shows "Copied!" for a moment.
  $$('[data-copy]').forEach(function (btn) {
    var label = btn.innerHTML;
    btn.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
        btn.innerHTML = icon('check') + ' Copied!';
        btn.classList.add('copied');
        setTimeout(function () { btn.innerHTML = label; btn.classList.remove('copied'); }, 1500);
      });
    });
  });

  // ---------------------------------------------------------------------------
  // utterances comments (GitHub issues in the repo), one issue per page path.
  var comments = $('#comments');
  if (comments) {
    var s = document.createElement('script');
    s.src = 'https://utteranc.es/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('repo', comments.getAttribute('data-repo'));
    s.setAttribute('issue-term', 'pathname');
    s.setAttribute('theme', UTTERANCES_THEME[currentTheme()]);
    comments.appendChild(s);
  }
})();
