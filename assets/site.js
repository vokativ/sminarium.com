// Sminarium site: motion and small interactive demos. No network requests, no storage, no cookies.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Safe scroll reveal: never hide content that is already in or near the viewport.
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.remove('pre');
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px 40px 0px', threshold: 0.01 });
    reveals.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 1.05) {
        el.classList.add('pre');
        io.observe(el);
      } else {
        el.classList.add('in');
      }
    });
    // Safety fallback so nothing can stay hidden on tall captures or edge browsers.
    setTimeout(function () {
      reveals.forEach(function (el) { el.classList.remove('pre'); el.classList.add('in'); });
    }, 1200);
  }

  // Refined swarm canvas: delicate filament wisps orbiting gently around the icon / cursor.
  var canvas = document.getElementById('swarm');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [], target = null, running = true;
    var colors = ['191,228,246', '255,244,220', '255,226,163'];
    function size() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(54, Math.max(22, W * H / 20000)));
      parts = [];
      for (var i = 0; i < n; i++) {
        var cx = W > 820 ? W * 0.72 : W * 0.5;
        var cy = W > 820 ? H * 0.42 : H * 0.62;
        var ang = Math.random() * Math.PI * 2;
        var dist = 40 + Math.random() * Math.max(W, H) * 0.42;
        var p = {
          x: cx + Math.cos(ang) * dist,
          y: cy + Math.sin(ang) * dist * 0.75,
          a: ang + Math.PI / 2,
          s: 0.45 + Math.random() * 0.75,
          r: 0.8 + Math.random() * 1.25,
          c: colors[i % 3],
          t: Math.random() * 1000,
          hist: []
        };
        for (var w = 0; w < 18; w++) {
          p.hist.push(p.x, p.y);
          var dx0 = cx - p.x, dy0 = cy - p.y;
          var want0 = Math.atan2(dy0, dx0) + (i % 2 === 0 ? 1.25 : -1.25);
          var diff0 = Math.atan2(Math.sin(want0 - p.a), Math.cos(want0 - p.a));
          p.a += diff0 * 0.08 + Math.sin(p.t * 1.6 + i) * 0.04;
          p.x += Math.cos(p.a) * p.s * 2.1;
          p.y += Math.sin(p.a) * p.s * 2.1;
          p.t += 0.04;
        }
        parts.push(p);
      }
    }
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      var homeX = target ? target.x : (W > 820 ? W * 0.72 : W * 0.5);
      var homeY = target ? target.y : (W > 820 ? H * 0.4 : H * 0.6);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.t += 0.014;
        var dx = homeX - p.x, dy = homeY - p.y;
        var dist = Math.hypot(dx, dy);
        var tangent = Math.atan2(dy, dx) + (i % 2 === 0 ? 1.2 : -1.2);
        var pull = dist > 150 ? Math.atan2(dy, dx) : tangent;
        var want = pull + Math.sin(p.t * 1.6 + i) * 0.55;
        var diff = Math.atan2(Math.sin(want - p.a), Math.cos(want - p.a));
        p.a += diff * (target ? 0.09 : 0.045);
        var speed = p.s + (target ? Math.min(dist / 160, 1.5) : 0);
        p.x += Math.cos(p.a) * speed;
        p.y += Math.sin(p.a) * speed;
        if (p.x < -30) p.x = W + 30; if (p.x > W + 30) p.x = -30;
        if (p.y < -30) p.y = H + 30; if (p.y > H + 30) p.y = -30;
        p.hist.push(p.x, p.y);
        if (p.hist.length > 34) p.hist.splice(0, 2);

        // Delicate tail filament (skip wrap-around jumps)
        if (p.hist.length >= 4) {
          ctx.beginPath();
          for (var k = 0; k < p.hist.length; k += 2) {
            var hx = p.hist[k], hy = p.hist[k + 1];
            if (k === 0 || Math.hypot(hx - p.hist[k - 2], hy - p.hist[k - 1]) > 50) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.strokeStyle = 'rgba(' + p.c + ',0.24)';
          ctx.lineWidth = p.r;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        // Crisp glowing core (no blurry oversized bokeh)
        ctx.fillStyle = 'rgba(' + p.c + ',0.85)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', size);
    if (reduce) {
      for (var step = 0; step < 18; step++) {
        // pre-warm tails once for still frame
        parts.forEach(function (p) {
          p.hist.push(p.x, p.y);
          p.x += Math.cos(p.a) * p.s * 3;
          p.y += Math.sin(p.a) * p.s * 3;
          p.a += 0.08;
        });
      }
      running = true; frame(); running = false;
    } else {
      var hero = canvas.parentElement;
      hero.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect();
        target = { x: e.clientX - r.left, y: e.clientY - r.top };
      });
      hero.addEventListener('pointerleave', function () { target = null; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          var vis = es[0].isIntersecting;
          if (vis && !running) { running = true; requestAnimationFrame(frame); }
          else if (!vis) { running = false; }
        }).observe(hero);
      }
      requestAnimationFrame(frame);
    }
  }

  // Subtle live cycling in hero swarm feed
  var feedList = document.getElementById('swarm-rows');
  if (feedList && !reduce) {
    var feedSets = [
      [
        ['c-claude', 'Claude Code', 'totals.pdf ready', 'is-done', 'Done'],
        ['c-codex', 'Codex', '50/50 tests pass', 'is-busy', 'Working'],
        ['c-agy', 'Antigravity', 'Needs you on page', 'is-needs', 'Needs you']
      ],
      [
        ['c-pi', 'Pi', 'sales-november.png saved', 'is-done', 'Done'],
        ['c-vibe', 'Mistral Vibe', 'Summarising PDF notes', 'is-busy', 'Working'],
        ['c-claude', 'Claude Code', 'Drafted PR summary', 'is-done', 'Done']
      ],
      [
        ['c-codex', 'Codex', 'Branch fix/parse-date', 'is-done', 'Done'],
        ['c-agy', 'Antigravity', 'Checking docs page', 'is-busy', 'Working'],
        ['c-pi', 'Pi', 'Queued behind slot 2', 'is-busy', 'In line']
      ]
    ];
    var fIdx = 0;
    setInterval(function () {
      fIdx = (fIdx + 1) % feedSets.length;
      var items = feedList.querySelectorAll('li');
      var rows = feedSets[fIdx];
      items.forEach(function (li, i) {
        var d = rows[i];
        if (!d) return;
        li.className = d[3];
        li.innerHTML = '<span class="agent-dot ' + d[0] + '"></span><span class="row-text"><b>' + d[1] + '</b> · ' + d[2] + '</span><span class="row-state">' + d[4] + '</span>';
      });
    }, 3400);
  }

  // Generic pressed-toggle groups
  function group(container, sel, onPick) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      var b = e.target.closest(sel);
      if (!b || !container.contains(b)) return;
      container.querySelectorAll(sel).forEach(function (x) {
        var active = x === b;
        x.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      onPick(b);
    });
  }

  // Agents detail
  var AGENTS = {
    claude: {
      name: 'Claude Code', maker: 'Anthropic', plan: 'A Claude plan',
      signin: 'Claude’s own sign-in, opened in your phone’s browser.',
      extra: 'Optional: a Claude Code task can also show up in the Claude app and at claude.ai/code, so you can carry on there. One explanation first, with a clear Off switch per agent.'
    },
    codex: {
      name: 'Codex', maker: 'OpenAI', plan: 'A ChatGPT plan',
      signin: 'OpenAI’s device-code sign-in: open a link on your phone, enter the code. Nothing to paste back.',
      extra: 'Up to three Codex tasks can run at once, if the device has the memory for it.'
    },
    agy: {
      name: 'Antigravity', maker: 'Google', plan: 'A Google account',
      signin: 'Google’s own sign-in, opened in your phone’s browser.',
      extra: 'Downloads on the spare device when you pick it.'
    },
    pi: {
      name: 'Pi', maker: 'an open-source project', plan: 'A ChatGPT plan',
      signin: 'OpenAI’s official “Sign in with ChatGPT”.',
      extra: 'Downloads on the spare device when you pick it. Pi’s own telemetry is switched off.'
    },
    vibe: {
      name: 'Mistral Vibe', maker: 'Mistral AI', plan: 'A Mistral account',
      signin: 'Mistral’s own sign-in.',
      extra: 'Downloads on the spare device when you pick it. Vibe’s telemetry and update checks are switched off.'
    }
  };
  var detail = document.getElementById('agent-detail');
  function showAgent(id) {
    var a = AGENTS[id];
    if (!a || !detail) return;
    detail.innerHTML = '<dl>' +
      '<dt>Agent</dt><dd><strong>' + a.name + '</strong>, by ' + a.maker + '</dd>' +
      '<dt>You need</dt><dd>' + a.plan + '</dd>' +
      '<dt>Sign-in</dt><dd>' + a.signin + '</dd>' +
      '<dt>Good to know</dt><dd>' + a.extra + '</dd></dl>';
  }
  group(document.getElementById('agent-buttons'), '.agent-tab', function (b) { showAgent(b.dataset.id); });
  showAgent('claude');

  // The flow demo (supports both horizontal desktop and vertical mobile packet paths)
  var SCRIPTS = {
    pdf: {
      title: 'Invoice totals as one PDF',
      lines: [
        ['p', '$ ls Documents/*.pdf'],
        ['', 'invoice-oct.pdf  invoice-nov.pdf  invoice-dec.pdf'],
        ['p', '$ pdftotext -layout invoice-oct.pdf -'],
        ['dim', '… reading three invoices'],
        ['p', '$ python3 totals.py'],
        ['', 'pandas: 3 invoices, 41 lines, 3 totals'],
        ['p', '$ pandoc totals.md -o totals.pdf'],
        ['ok', '✓ totals.pdf written']
      ],
      result: 'totals.pdf is ready to preview.', file: 'totals.pdf'
    },
    chart: {
      title: 'Last month in a chart',
      lines: [
        ['p', '$ head -3 sales.csv'],
        ['', 'date,region,amount'],
        ['p', '$ python3 chart.py'],
        ['dim', '… pandas groups by week, Matplotlib draws'],
        ['ok', '✓ sales-november.png written'],
        ['', 'Week 3 is 40% above average: one large order.']
      ],
      result: 'One chart and a short summary.', file: 'sales-november.png'
    },
    repo: {
      title: 'Fix the failing tests',
      lines: [
        ['p', '$ git clone https://…/your-project.git'],
        ['p', '$ rg -n "def parse_date"'],
        ['', 'src/dates.py:14'],
        ['p', '$ python3 -m pytest'],
        ['', '2 failed, 48 passed'],
        ['dim', '… edits src/dates.py'],
        ['p', '$ python3 -m pytest'],
        ['ok', '✓ 50 passed'],
        ['p', '$ git switch -c fix/parse-date && git commit -am "…"']
      ],
      result: 'Branch fix/parse-date: 50 tests pass.', file: null
    }
  };
  var agentName = 'Claude Code', task = 'pdf', busy = false;
  group(document.getElementById('demo-agents'), '.chip', function (b) { agentName = b.dataset.agent; });
  group(document.getElementById('demo-prompts'), '.prompt', function (b) { task = b.dataset.task; });

  var sendBtn = document.getElementById('demo-send');
  var term = document.getElementById('demo-term');
  var notif = document.getElementById('demo-notif');
  var notifText = document.getElementById('demo-notif-text');
  var card = document.getElementById('demo-card');

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function setCard(state, cls, text) {
    card.hidden = false;
    card.innerHTML = '<div class="state ' + cls + '">' + state + '</div><div>' + esc(text) + '</div><div class="fine">' + esc(agentName) + '</div>';
  }
  function activeLink() {
    var desktop = window.matchMedia && window.matchMedia('(min-width: 940px)').matches;
    return desktop
      ? { path: document.getElementById('link-path-h'), packet: document.getElementById('packet-h') }
      : { path: document.getElementById('link-path-v'), packet: document.getElementById('packet-v') };
  }
  function fly(reverse, done) {
    var link = activeLink();
    if (!link.packet || !link.path || !link.path.getTotalLength || reduce) { done(); return; }
    var len = link.path.getTotalLength(), t0 = null, dur = 760, finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      link.packet.setAttribute('visibility', 'hidden');
      done();
    }
    setTimeout(finish, dur + 350);
    link.packet.setAttribute('visibility', 'visible');
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var pt = link.path.getPointAtLength((reverse ? 1 - e : e) * len);
      link.packet.setAttribute('cx', pt.x);
      link.packet.setAttribute('cy', pt.y);
      if (finished) return;
      if (k < 1) requestAnimationFrame(step); else finish();
    }
    requestAnimationFrame(step);
  }
  if (sendBtn) sendBtn.addEventListener('click', function () {
    if (busy) return;
    busy = true; sendBtn.disabled = true;
    var s = SCRIPTS[task];
    setCard('Sending', 'working', s.title);
    term.innerHTML = '';
    fly(false, function () {
      setCard('Working on it', 'working', s.title);
      notif.classList.add('busy');
      notifText.textContent = agentName + ' is working';
      term.innerHTML = '<span class="dim"># ' + esc(agentName) + ' · task received</span>\n';
      var i = 0, gap = reduce ? 0 : 440;
      (function next() {
        if (i < s.lines.length) {
          var L = s.lines[i++];
          term.innerHTML += '<span class="' + L[0] + '">' + esc(L[1]) + '</span>\n';
          setTimeout(next, gap);
        } else {
          fly(true, function () {
            notif.classList.remove('busy');
            notifText.textContent = 'Ready for tasks · waiting in the drawer';
            setCard('Done', 'done', s.result + (s.file ? ' Preview: ' + s.file : ''));
            busy = false; sendBtn.disabled = false; sendBtn.textContent = 'Send another';
          });
        }
      })();
    });
  });

  // Gentle highlight wave across tools
  var tools = document.querySelectorAll('#tool-groups .tool');
  if (tools.length && !reduce) {
    var idx = 0;
    setInterval(function () {
      tools.forEach(function (t) { t.classList.remove('lit'); });
      tools[idx % tools.length].classList.add('lit');
      tools[(idx + 7) % tools.length].classList.add('lit');
      idx++;
    }, 1000);
  }
})();
