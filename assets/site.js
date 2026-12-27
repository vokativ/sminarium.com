// Sminarium site scripts: zero network requests, zero cookies, zero storage.
(function () {
  'use strict';

  // Contrast flip cards
  var flipGrid = document.getElementById('flip-grid');
  var flipAllBtn = document.getElementById('flip-all');
  if (flipGrid) {
    var cards = Array.prototype.slice.call(flipGrid.querySelectorAll('.flip-card'));
    var setCard = function (el, toNew) {
      el.dataset.state = toNew ? 'new' : 'old';
      el.classList.toggle('is-new', toNew);
      el.setAttribute('aria-pressed', toNew ? 'true' : 'false');
      var pill = el.querySelector('.flip-pill');
      var title = el.querySelector('.flip-title');
      var sub = el.querySelector('.flip-sub');
      if (pill) pill.textContent = toNew ? 'Sminarium ✓ ↻' : 'Usual way ↻';
      if (title) title.textContent = toNew ? el.dataset.newT : el.dataset.oldT;
      if (sub) sub.textContent = toNew ? el.dataset.newS : el.dataset.oldS;
    };
    var syncFlipAll = function () {
      if (!flipAllBtn) return;
      var allOld = cards.every(function (c) { return c.dataset.state === 'old'; });
      flipAllBtn.textContent = allOld ? 'Show Sminarium' : 'Show usual way';
    };
    flipGrid.addEventListener('click', function (e) {
      var c = e.target.closest('.flip-card');
      if (!c) return;
      setCard(c, c.dataset.state !== 'new');
      syncFlipAll();
    });
    if (flipAllBtn) {
      flipAllBtn.addEventListener('click', function () {
        var allOld = cards.every(function (c) { return c.dataset.state === 'old'; });
        cards.forEach(function (c) { setCard(c, allOld); });
        syncFlipAll();
      });
      syncFlipAll();
    }
  }

  // Toggle group helper
  function group(el, sel, fn) {
    if (!el) return;
    el.addEventListener('click', function (e) {
      var b = e.target.closest(sel);
      if (!b || !el.contains(b)) return;
      el.querySelectorAll(sel).forEach(function (x) {
        var active = x === b;
        x.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      fn(b);
    });
  }

  // Five agents tab panel
  var detail = document.getElementById('agent-detail');
  var agentTabs = document.getElementById('agent-tabs');
  if (detail && agentTabs) {
    var AGENTS = {
      claude: {
        name: 'Claude Code', maker: 'Anthropic', plan: 'A Claude plan',
        signin: 'Claude’s own sign-in, opened in your phone’s browser.',
        note: 'Optional: tasks can also show up in the Claude app and claude.ai/code, after a one-time notice and with an easy Off switch.'
      },
      codex: {
        name: 'Codex', maker: 'OpenAI', plan: 'A ChatGPT plan',
        signin: 'OpenAI’s quick code sign-in: open a link on your phone and enter the code.',
        note: 'Up to three Codex tasks can run at once if the spare phone has enough memory.'
      },
      agy: {
        name: 'Antigravity', maker: 'Google', plan: 'A Google account',
        signin: 'Google’s own sign-in, opened in your phone’s browser.',
        note: 'Downloads to the spare device only when you pick it.'
      },
      pi: {
        name: 'Pi', maker: 'Open-source project', plan: 'A ChatGPT plan',
        signin: 'OpenAI’s official “Sign in with ChatGPT”.',
        note: 'Pi’s own telemetry is turned off.'
      },
      vibe: {
        name: 'Mistral Vibe', maker: 'Mistral AI', plan: 'A Mistral account',
        signin: 'Mistral’s own sign-in.',
        note: 'Vibe’s telemetry and update checks are turned off.'
      }
    };
    var showAgent = function (id) {
      var a = AGENTS[id];
      if (!a) return;
      detail.innerHTML = '<dl>' +
        '<dt>Agent</dt><dd><strong>' + a.name + '</strong> · ' + a.maker + '</dd>' +
        '<dt>You need</dt><dd>' + a.plan + '</dd>' +
        '<dt>Sign-in</dt><dd>' + a.signin + '</dd>' +
        '<dt>Good to know</dt><dd>' + a.note + '</dd>' +
        '</dl>';
    };
    group(agentTabs, '.ag-tab', function (b) { showAgent(b.dataset.id); });
    showAgent('claude');
  }

  // Interactive pocket-to-drawer flow demo
  var sendBtn = document.getElementById('demo-send');
  var term = document.getElementById('demo-term');
  var notif = document.getElementById('demo-notif');
  var notifText = document.getElementById('demo-notif-text');
  var card = document.getElementById('demo-card');
  if (sendBtn && term && notif && notifText && card) {
    var SCRIPTS = {
      pdf: {
        title: 'Invoice totals as one PDF',
        lines: [
          ['p', '$ ls Documents/*.pdf'],
          ['', 'oct.pdf  nov.pdf  dec.pdf'],
          ['p', '$ python3 totals.py'],
          ['dim', '… adding up 41 line items'],
          ['p', '$ pandoc totals.md -o totals.pdf'],
          ['ok', '✓ totals.pdf ready to preview']
        ],
        done: 'totals.pdf is ready to preview.'
      },
      chart: {
        title: 'Last month in a chart',
        lines: [
          ['p', '$ head -3 sales.csv'],
          ['', 'date,region,amount'],
          ['p', '$ python3 chart.py'],
          ['dim', '… drawing weekly chart'],
          ['ok', '✓ sales-november.png saved']
        ],
        done: 'Chart and short summary ready.'
      },
      repo: {
        title: 'Fix failing tests',
        lines: [
          ['p', '$ git clone …/your-project.git'],
          ['p', '$ rg -n "def parse_date"'],
          ['p', '$ python3 -m pytest'],
          ['', '2 failed, 48 passed'],
          ['dim', '… fixing src/dates.py'],
          ['ok', '✓ 50 passed on fix/parse-date']
        ],
        done: 'Branch fix/parse-date: all 50 tests pass.'
      }
    };
    var agentName = 'Claude Code', task = 'pdf', busy = false;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    group(document.getElementById('demo-agents'), '.chip', function (b) { agentName = b.dataset.agent; });
    group(document.getElementById('demo-prompts'), '.prompt-btn', function (b) { task = b.dataset.task; });

    var esc = function (s) {
      return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; });
    };
    var linkEl = function () {
      var d = window.matchMedia && window.matchMedia('(min-width: 900px)').matches;
      return d
        ? { p: document.getElementById('link-path-h'), c: document.getElementById('packet-h') }
        : { p: document.getElementById('link-path-v'), c: document.getElementById('packet-v') };
    };
    var fly = function (rev, cb) {
      var lk = linkEl();
      if (!lk.p || !lk.c || reduce) { cb(); return; }
      var len = lk.p.getTotalLength(), t0 = null, dur = 680, fin = false;
      var end = function () { if (fin) return; fin = true; lk.c.setAttribute('visibility', 'hidden'); cb(); };
      setTimeout(end, dur + 300);
      lk.c.setAttribute('visibility', 'visible');
      var tick = function (ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur);
        var pt = lk.p.getPointAtLength((rev ? 1 - k : k) * len);
        lk.c.setAttribute('cx', pt.x);
        lk.c.setAttribute('cy', pt.y);
        if (k < 1 && !fin) requestAnimationFrame(tick);
        else end();
      };
      requestAnimationFrame(tick);
    };

    sendBtn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      sendBtn.disabled = true;
      var s = SCRIPTS[task];
      card.hidden = false;
      card.textContent = 'SENDING · ' + agentName + ' · ' + s.title;
      term.innerHTML = '';
      fly(false, function () {
        notif.classList.add('busy');
        notifText.textContent = agentName + ' is working';
        card.textContent = 'WORKING ON IT · ' + agentName;
        term.innerHTML = '<span class="dim"># ' + esc(agentName) + ' · task received</span>\n';
        var i = 0;
        (function next() {
          if (i < s.lines.length) {
            var L = s.lines[i++];
            term.innerHTML += '<span class="' + L[0] + '">' + esc(L[1]) + '</span>\n';
            setTimeout(next, reduce ? 0 : 400);
          } else {
            fly(true, function () {
              notif.classList.remove('busy');
              notifText.textContent = 'Ready for tasks · waiting in the drawer';
              card.textContent = 'DONE · ' + s.done;
              busy = false;
              sendBtn.disabled = false;
              sendBtn.textContent = 'Send another →';
            });
          }
        })();
      });
    });
  }

  // Persistent section scrollspy for mobile jump bar & desktop header nav
  var jumpBar = document.querySelector('.jump-bar');
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.jump-in a[href^="#"], .site-head .nav a[href^="#"]')
  );
  if (navLinks.length) {
    var sectionIds = [];
    navLinks.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (id && sectionIds.indexOf(id) === -1) sectionIds.push(id);
    });
    var sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    sections.sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    var activeId = '';
    var setActive = function (id) {
      if (id === activeId) return;
      activeId = id;
      navLinks.forEach(function (a) {
        var match = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', match);
        if (match && jumpBar && jumpBar.contains(a) && jumpBar.offsetParent !== null) {
          var left = a.offsetLeft - (jumpBar.clientWidth - a.offsetWidth) / 2;
          if (jumpBar.scrollTo) jumpBar.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
          else jumpBar.scrollLeft = Math.max(0, left);
        }
      });
    };
    var ticking = false;
    var update = function () {
      ticking = false;
      var cutoff = window.innerWidth < 820 ? 150 : 120;
      var current = sections.length ? sections[0].id : '';
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= cutoff) current = sections[i].id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && sections.length) {
        current = sections[sections.length - 1].id;
      }
      setActive(current);
    };
    if (sections.length) {
      window.addEventListener('scroll', function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      }, { passive: true });
      window.addEventListener('resize', update, { passive: true });
      update();
    }
  }
})();
