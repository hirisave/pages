(function () {
  var root = document.documentElement;

  function isDark() {
    var mode = root.getAttribute('data-color-mode');
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  // Theme toggle. "auto" follows the OS until the user picks a side.
  function setUtterancesTheme() {
    var frame = document.querySelector('.utterances-frame');
    if (frame) {
      frame.contentWindow.postMessage({ type: 'set-theme', theme: isDark() ? 'github-dark' : 'github-light' }, 'https://utteranc.es');
    }
  }

  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-color-mode', next);
      localStorage.setItem('theme', next);
      setUtterancesTheme();
    });
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', setUtterancesTheme);

  // Copy button on every code block.
  var COPY = '<svg class="octicon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path></svg>';
  var CHECK = '<svg class="octicon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"></path></svg>';

  document.querySelectorAll('.markdown-body pre').forEach(function (pre) {
    var wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm copy-btn';
    btn.setAttribute('aria-label', 'Copy code');
    btn.title = 'Copy';
    btn.innerHTML = COPY;
    btn.addEventListener('click', function () {
      var code = pre.querySelector('code') || pre;
      navigator.clipboard.writeText(code.innerText.replace(/\n$/, '')).then(function () {
        btn.innerHTML = CHECK;
        btn.classList.add('copied');
        setTimeout(function () {
          btn.innerHTML = COPY;
          btn.classList.remove('copied');
        }, 1500);
      });
    });
    wrap.appendChild(btn);
  });

  // Tag filter on /posts/. The tag lives in the URL hash, e.g. /posts/#java.
  var bar = document.querySelector('.tag-filter');
  if (bar) {
    var buttons = bar.querySelectorAll('[data-filter]');
    var rows = document.querySelectorAll('.post-list > li');

    var filter = function (tag) {
      var known = Array.prototype.some.call(buttons, function (b) { return b.getAttribute('data-filter') === tag; });
      if (!known) tag = 'all';
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === tag));
      });
      rows.forEach(function (li) {
        var tags = (li.getAttribute('data-tags') || '').trim().split(/\s+/);
        li.hidden = !(tag === 'all' || tags.indexOf(tag) !== -1);
      });
    };

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var tag = b.getAttribute('data-filter');
        if (tag === 'all') {
          history.replaceState(null, '', window.location.pathname);
        } else {
          history.replaceState(null, '', '#' + tag);
        }
        filter(tag);
      });
    });
    window.addEventListener('hashchange', function () { filter(window.location.hash.slice(1)); });
    filter(window.location.hash.slice(1) || 'all');
  }

  // utterances comments (stored as GitHub issues in the repo). Same mapping as before: one issue per page path.
  var comments = document.getElementById('comments');
  if (comments) {
    var s = document.createElement('script');
    s.src = 'https://utteranc.es/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('repo', comments.getAttribute('data-repo'));
    s.setAttribute('issue-term', 'pathname');
    s.setAttribute('theme', isDark() ? 'github-dark' : 'github-light');
    comments.appendChild(s);
  }
})();
