// Sminarium site: motion and small interactive demos. No network requests, no storage, no cookies.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal on scroll
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // The swarm: soft wisps drifting around the hero, gathering toward the pointer.
  var canvas = document.getElementById('swarm');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [], target = null, running = true;
    var colors = ['191,228,246', '255,244,220', '255,230,176'];
    function size() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, Math.max(26, W * H / 16000)));
      parts = [];
      for (var i = 0; i < n; i++) {
        parts.push({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * Math.PI * 2,
          s: 0.25 + Math.random() * 0.55, r: 0.8 + Math.random() * 2.2, c: colors[i % 3],
          t: Math.random() * 1000, hist: [] });
      }
    }
    function frame(time) {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.t += 0.01;
        p.a += Math.sin(p.t * 1.7 + i) * 0.03;
        var speed = p.s;
        if (target) {
          var dx = target.x - p.x, dy = target.y - p.y;
          var want = Math.atan2(dy, dx) + Math.sin(p.t * 3 + i) * 0.8;
          var diff = Math.atan2(Math.sin(want - p.a), Math.cos(want - p.a));
          p.a += diff * 0.10;
          speed += Math.min(Math.hypot(dx, dy) / 80, 2.4);
        }
        p.x += Math.cos(p.a) * speed; p.y += Math.sin(p.a) * speed;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        p.hist.push(p.x, p.y); if (p.hist.length > 24) p.hist.splice(0, 2);
        // tail
        ctx.beginPath();
        for (var k = 0; k < p.hist.length; k += 2) { if (k === 0) ctx.moveTo(p.hist[k], p.hist[k + 1]); else ctx.lineTo(p.hist[k], p.hist[k + 1]); }
        ctx.strokeStyle = 'rgba(' + p.c + ',0.18)'; ctx.lineWidth = p.r * 0.9; ctx.lineCap = 'round'; ctx.stroke();
        // head
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, 'rgba(' + p.c + ',0.9)'); g.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', size);
    if (reduce) {
      // One still frame: the wisps without motion.
      running = true; frame(0); running = false;
    } else {
      var hero = canvas.parentElement;
      hero.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); target = { x: e.clientX - r.left, y: e.clientY - r.top }; });
      hero.addEventListener('pointerleave', function () { target = null; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          var vis = es[0].isIntersecting;
          if (vis && !running) { running = true; requestAnimationFrame(frame); } else if (!vis) { running = false; }
        }).observe(hero);
      }
      requestAnimationFrame(frame);
    }
  }

  // Generic pressed-toggle groups
  function group(container, sel, onPick) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      var b = e.target.closest(sel); if (!b || !container.contains(b)) return;
      container.querySelectorAll(sel).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      onPick(b);
    });
  }

  // Agents detail
  var AGENTS = {
    claude: { name: 'Claude Code', maker: 'Anthropic', plan: 'A Claude plan', signin: 'Claude’s own sign-in, opened in your phone’s browser.',
      extra: 'Optional: a Claude Code task can also show up in the Claude app and at claude.ai/code, so you can carry on there. You see one explanation first, and it can be switched off per agent.' },
    codex: { name: 'Codex', maker: 'OpenAI', plan: 'A ChatGPT plan', signin: 'OpenAI’s device-code sign-in: open a link on your phone, enter the code. Nothing to paste back.',
      extra: 'Up to three Codex tasks can run at once, if the device has the memory for it.' },
    agy: { name: 'Antigravity', maker: 'Google', plan: 'A Google account', signin: 'Google’s own sign-in, opened in your phone’s browser.',
      extra: 'Downloads on the spare device when you pick it.' },
    pi: { name: 'Pi', maker: 'an open-source project', plan: 'A ChatGPT plan', signin: 'OpenAI’s official “Sign in with ChatGPT”.',
      extra: 'Downloads on the spare device when you pick it. Pi’s own telemetry is switched off.' },
    vibe: { name: 'Mistral Vibe', maker: 'Mistral AI', plan: 'A Mistral account', signin: 'Mistral’s own sign-in.',
      extra: 'Downloads on the spare device when you pick it. Vibe’s telemetry and update checks are switched off.' }
  };
  var detail = document.getElementById('agent-detail');
  function showAgent(id) {
    var a = AGENTS[id]; if (!a || !detail) return;
    detail.innerHTML = '<dl><dt>Agent</dt><dd><strong>' + a.name + '</strong>, by ' + a.maker + '</dd>' +
      '<dt>You need</dt><dd>' + a.plan + '</dd><dt>Sign-in</dt><dd>' + a.signin + '</dd>' +
      '<dt>Good to know</dt><dd>' + a.extra + '</dd></dl>';
  }
  group(document.getElementById('agent-buttons'), '.agent', function (b) { showAgent(b.dataset.id); });
  showAgent('claude');

  // The flow demo
  var SCRIPTS = {
    pdf: { title: 'Invoice totals as one PDF', lines: [
      ['p', '$ ls Documents/*.pdf'], ['', 'invoice-oct.pdf  invoice-nov.pdf  invoice-dec.pdf'],
      ['p', '$ pdftotext -layout invoice-oct.pdf -'], ['dim', '… reading three invoices'],
      ['p', '$ python3 totals.py'], ['', 'pandas: 3 invoices, 41 lines, 3 totals'],
      ['p', '$ pandoc totals.md -o totals.pdf'], ['ok', '✓ totals.pdf written']],
      result: 'totals.pdf is ready to preview.', file: 'totals.pdf' },
    chart: { title: 'Last month in a chart', lines: [
      ['p', '$ head -3 sales.csv'], ['', 'date,region,amount'],
      ['p', '$ python3 chart.py'], ['dim', '… pandas groups by week, Matplotlib draws'],
      ['ok', '✓ sales-november.png written'], ['', 'Week 3 is 40% above the others: one large order.']],
      result: 'One chart and a short summary.', file: 'sales-november.png' },
    repo: { title: 'Fix the failing tests', lines: [
      ['p', '$ git clone https://…/your-project.git'], ['p', '$ rg -n "def parse_date"'], ['', 'src/dates.py:14'],
      ['p', '$ python3 -m pytest'], ['', '2 failed, 48 passed'], ['dim', '… edits src/dates.py'],
      ['p', '$ python3 -m pytest'], ['ok', '✓ 50 passed'], ['p', '$ git switch -c fix/parse-date && git commit -am "…"']],
      result: 'Branch fix/parse-date: 50 tests pass.', file: null }
  };
  var agentName = 'Claude Code', task = 'pdf', busy = false;
  group(document.getElementById('demo-agents'), '.chip', function (b) { agentName = b.dataset.agent; });
  group(document.getElementById('demo-prompts'), '.prompt', function (b) { task = b.dataset.task; });

  var sendBtn = document.getElementById('demo-send');
  var term = document.getElementById('demo-term');
  var notif = document.getElementById('demo-notif');
  var notifText = document.getElementById('demo-notif-text');
  var card = document.getElementById('demo-card');
  var packet = document.getElementById('packet');
  var path = document.getElementById('link-path');

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function setCard(state, cls, text) {
    card.hidden = false;
    card.innerHTML = '<div class="state ' + cls + '">' + state + '</div><div>' + esc(text) + '</div><div class="fine">' + esc(agentName) + '</div>';
  }
  function fly(reverse, done) {
    if (!packet || !path || !path.getTotalLength || reduce) { done(); return; }
    var len = path.getTotalLength(), t0 = null, dur = 900, finished = false;
    function finish() { if (finished) return; finished = true; packet.setAttribute('visibility', 'hidden'); done(); }
    setTimeout(finish, dur + 400); // frames can pause (a hidden tab): the demo still completes
    packet.setAttribute('visibility', 'visible');
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var pt = path.getPointAtLength((reverse ? 1 - e : e) * len);
      packet.setAttribute('cx', pt.x); packet.setAttribute('cy', pt.y);
      if (finished) return;
      if (k < 1) requestAnimationFrame(step); else finish();
    }
    requestAnimationFrame(step);
  }
  if (sendBtn) sendBtn.addEventListener('click', function () {
    if (busy) return; busy = true; sendBtn.disabled = true;
    var s = SCRIPTS[task];
    setCard('Sending', 'working', s.title);
    term.innerHTML = '';
    fly(false, function () {
      setCard('Working on it', 'working', s.title);
      notif.classList.add('busy'); notifText.textContent = agentName + ' is working';
      term.innerHTML = '<span class="dim"># ' + esc(agentName) + ' · task received</span>\n';
      var i = 0, gap = reduce ? 0 : 520;
      (function next() {
        if (i < s.lines.length) {
          var L = s.lines[i++];
          term.innerHTML += '<span class="' + L[0] + '">' + esc(L[1]) + '</span>\n';
          setTimeout(next, gap);
        } else {
          fly(true, function () {
            notif.classList.remove('busy'); notifText.textContent = 'Ready for tasks · Send one from the phone you carry.';
            setCard('Done', 'done', s.result + (s.file ? ' Preview: ' + s.file : ''));
            busy = false; sendBtn.disabled = false; sendBtn.textContent = 'Send another';
          });
        }
      })();
    });
  });
  if (term) term.style.whiteSpace = 'pre-wrap';

  // Light up tools as they come into view, one by one, in a slow wave.
  var tools = document.querySelectorAll('#tool-groups .tool');
  if (tools.length && !reduce) {
    var idx = 0;
    setInterval(function () {
      tools.forEach(function (t) { t.classList.remove('lit'); });
      tools[idx % tools.length].classList.add('lit');
      tools[(idx + 7) % tools.length].classList.add('lit');
      idx++;
    }, 900);
  }
})();
