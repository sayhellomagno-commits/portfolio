(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PT = document.documentElement.lang.startsWith('pt');
  const T = x => Array.isArray(x) ? x[PT ? 1 : 0] : x;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, RM ? Math.min(ms, 120) : ms));
  const press = (group, btn) => $$('button', group).forEach(b => b.setAttribute('aria-pressed', b === btn));
  const fmt = n => { const s = Math.round(n).toLocaleString('en-US'); return PT ? s.replace(/,/g, '.') : s; };

  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));

  /* reveal on scroll */
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px 12% 0px' });
    $$('.rv').forEach(e => io.observe(e));
  } else $$('.rv').forEach(e => e.classList.add('in'));

  /* visibility helper: run once when an element is in view, and know if it still is */
  const inView = new WeakMap();
  const ioV = new IntersectionObserver(es => es.forEach(e => {
    inView.set(e.target, e.isIntersecting);
    if (e.isIntersecting && e.target._once) { const f = e.target._once; e.target._once = null; f(); }
  }), { threshold: .3 });
  const watch = (el, once) => { el._once = once || null; ioV.observe(el); };
  const seen = el => inView.get(el);

  /* nav border + reading progress */
  const nav = $('.nav'), bar = $('.progress');
  const onScroll = () => {
    nav && nav.classList.toggle('solid', scrollY > 8);
    if (bar) { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* home: list swaps the square image, and cycles on its own until someone points at it */
  const svc = $('.svc');
  if (svc) {
    const items = $$('.svc-item', svc), imgs = $$('.svc-stage img', svc);
    let cur = -1, auto = true;
    const pick = i => {
      if (i === cur) return;
      imgs.forEach(im => im.classList.remove('prev'));
      if (cur > -1) imgs[cur].classList.add('prev');
      cur = i;
      items.forEach((it, k) => it.classList.toggle('on', k === i));
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
    };
    const stop = () => { auto = false; };
    items.forEach((it, i) => {
      it.addEventListener('mouseenter', () => { stop(); pick(i); });
      it.addEventListener('focus', () => { stop(); pick(i); });
      it.addEventListener('touchstart', stop, { passive: true });
    });
    pick(0);
    if (!RM) setInterval(() => { if (auto && !document.hidden) pick((cur + 1) % items.length); }, 3200);
  }

  /* home: greeting rotates Olá → Hello → Salut */
  const rot = $('.rot');
  if (rot && !RM) {
    const ws = $$('span', rot); let i = 0;
    const fit = () => { rot.style.width = ws[i].offsetWidth + 'px'; };
    fit(); addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);
    setInterval(() => {
      if (document.hidden) return;
      const a = ws[i]; i = (i + 1) % ws.length; const b = ws[i];
      b.classList.add('reset'); b.classList.remove('out', 'on'); void b.offsetWidth; b.classList.remove('reset');
      a.classList.remove('on'); a.classList.add('out'); b.classList.add('on'); fit();
    }, 2600);
  }

  /* contents menu in the nav: marks the current section and closes after a choice */
  const nt = $('.nv-toc');
  if (nt) {
    const ls = $$('a', nt), secs = ls.map(a => document.getElementById(a.hash.slice(1)));
    const mark = () => { let k = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) k = i; }); ls.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    nt.addEventListener('toggle', mark);
    addEventListener('scroll', () => { if (nt.open) mark(); }, { passive: true });
    ls.forEach(a => a.addEventListener('click', () => { nt.open = false; }));
    document.addEventListener('click', e => { if (nt.open && !nt.contains(e.target)) nt.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nt.open) { nt.open = false; $('summary', nt).focus(); } });
  }

  /* case pages with a contents list */
  const toc = $$('.toc a');
  if (toc.length) {
    const map = new Map(toc.map(a => [a.getAttribute('href').slice(1), a]));
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { toc.forEach(a => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); }
    }), { rootMargin: '-30% 0px -60% 0px' });
    $$('.blk[id]').forEach(s => io2.observe(s));
  }

  /* ================= 1 · before / car makers / after ================= */
  $$('.scrolly').forEach(sc => {
    const s1 = $('.s1', sc), svg = $('.s1-lines', s1), steps = $$('.sc-step', sc), segB = $$('.s1-foot .seg button', sc);
    const who = $('.s1-who', s1), row = $('.s1-libs', s1), libs = $$('.lib', s1), one = $('.one', s1), apps = $$('.app .scr', s1);
    const NS = 'http://www.w3.org/2000/svg';
    let st = null, raf = 0, paths = [], lastScroll = null;
    const pairs = s => s === 'after'
      ? [[who, one, 1], ...apps.map(a => [one, a, 1])]
      : [...libs.map(l => [who, l]), ...libs.map((l, i) => [l, apps[i]])];
    const curve = (a, b) => {
      const R = s1.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
      const x1 = A.left + A.width / 2 - R.left, y1 = A.bottom - R.top, x2 = B.left + B.width / 2 - R.left, y2 = B.top - R.top, my = (y1 + y2) / 2;
      return `M${x1.toFixed(1)},${y1.toFixed(1)} C${x1.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    };
    const geo = () => libs.forEach(l => l.style.setProperty('--dx', (row.offsetWidth / 2 - (l.offsetLeft + l.offsetWidth / 2)) + 'px'));
    const draw = () => paths.forEach(([p, a, b]) => p.setAttribute('d', curve(a, b)));
    const follow = ms => { const t0 = performance.now(); cancelAnimationFrame(raf); const loop = () => { draw(); if (performance.now() - t0 < ms) raf = requestAnimationFrame(loop); }; loop(); };
    function set(s) {
      if (s === st) return;
      st = s; s1.dataset.st = s;
      segB.forEach(b => b.setAttribute('aria-pressed', b.dataset.go === s));
      steps.forEach(x => x.classList.toggle('on', x.dataset.st === s));
      svg.innerHTML = '';
      paths = pairs(s).map(([a, b, hot]) => {
        const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', '1'); if (hot) p.classList.add('hot');
        svg.appendChild(p); return [p, a, b];
      });
      follow(1200);
    }
    const fromScroll = () => {
      const th = innerHeight * (innerWidth <= 960 ? .82 : .56);
      let cur = steps[0].dataset.st;
      steps.forEach(x => { if (x.getBoundingClientRect().top < th) cur = x.dataset.st; });
      if (cur !== lastScroll) { lastScroll = cur; set(cur); }
    };
    segB.forEach(b => b.addEventListener('click', () => set(b.dataset.go)));
    addEventListener('scroll', fromScroll, { passive: true });
    addEventListener('resize', () => { geo(); draw(); });
    addEventListener('load', () => { geo(); draw(); });
    geo(); fromScroll(); set(lastScroll || 'before');
  });

  /* ================= 2 · layers ================= */
  $$('.lay').forEach(lay => {
    const li = $$('.lay-list li', lay); let auto = true, k = 0;
    li.forEach(x => {
      const f = () => { auto = false; lay.dataset.l = x.dataset.l; };
      x.addEventListener('mouseenter', f); x.addEventListener('focus', f); x.addEventListener('click', f);
    });
    watch(lay);
    if (!RM) setInterval(() => { if (auto && seen(lay)) { k = (k + 1) % 5; lay.dataset.l = k; } }, 2400);
  });

  /* ================= 3 · breakpoints ================= */
  $$('[data-sim="bp"]').forEach(root => {
    const scr = $('.bp-scr', root), cards = $$('.bp-grid i', root), read = $('.bp-read', root), ruler = $('.bp-ruler', root), mtag = $('.bp-mtag', root);
    const wB = $$('.bp-w button', root), hB = $$('.bp-h button', root);
    const WP = { 720: 34, 1280: 50, 1920: 66, 2560: 82, 3840: 100 }, HP = { s: 44, m: 64, t: 84 }, ROWS = { s: 1, m: 2, t: 3 };
    const HL = { s: ['Short', 'Baixo'], m: ['Medium', 'Médio'], t: ['Tall', 'Alto'] };
    let bp = '1280', h = 'm', auto = true;
    function apply() {
      const b = wB.find(x => x.dataset.bp === bp), cols = +b.dataset.cols, m = +b.dataset.m, rows = ROWS[h];
      root.dataset.bp = bp;
      scr.style.setProperty('--w', WP[bp] + '%'); scr.style.setProperty('--hh', HP[h] + '%');
      scr.style.setProperty('--m', (m / +bp * 100).toFixed(2) + '%');
      scr.style.setProperty('--cols', cols); scr.style.setProperty('--rows', rows);
      cards.forEach((c, i) => c.hidden = i >= cols * rows);
      ruler.textContent = `← ${bp} dp →`;
      mtag.textContent = T(['margins ', 'margens ']) + m + ' dp';
      read.innerHTML = `<b>${b.dataset.name} ${bp}</b> · ${b.dataset.ex}. ${T(HL[h])}: ${rows} ${T(rows > 1 ? ['rows of cards', 'filas de cartões'] : ['row of cards', 'fila de cartões'])}, ${T(['same type size.', 'o mesmo tamanho de texto.'])}`;
      wB.forEach(x => x.setAttribute('aria-pressed', x === b));
      hB.forEach(x => x.setAttribute('aria-pressed', x.dataset.h === h));
    }
    wB.forEach(b => b.addEventListener('click', () => { auto = false; bp = b.dataset.bp; apply(); }));
    hB.forEach(b => b.addEventListener('click', () => { auto = false; h = b.dataset.h; apply(); }));
    apply();
    watch(root);
    const order = ['720', '1280', '1920', '2560', '3840'];
    if (!RM) setInterval(() => { if (auto && seen(root)) { bp = order[(order.indexOf(bp) + 1) % 5]; apply(); } }, 1900);
  });

  /* ================= 4 · 5,000+ ================= */
  $$('[data-sim="cnt"]').forEach(root => {
    const cv = $('canvas', root), ctx = cv.getContext('2d'), nEl = $('.cnt-n b', root), li = $$('.cnt-steps li', root);
    const TOT = [1, 5, 20, 80, 240, 1200, 5000], N = 5000;
    let pos = [], size = 2, shown = 0, stepAt = -1, run = 0;
    function layout() {
      const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pitch0 = Math.sqrt(w * h / (N * 1.04)), cols = Math.max(1, Math.floor(w / pitch0)), rows = Math.ceil(N / cols);
      const p = Math.min(w / cols, h / rows), ox = (w - cols * p) / 2, oy = (h - rows * p) / 2;
      size = Math.max(1.4, p * .7); pos = [];
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < cols * rows; i++) {
        const x = ox + (i % cols) * p + p / 2, y = oy + Math.floor(i / cols) * p + p / 2;
        pos.push([x, y, Math.hypot(x - w / 2, (y - h / 2) * 1.6) + rnd() * p * 3]);
      }
      pos.sort((a, b) => a[2] - b[2]); pos = pos.slice(0, N);
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const prev = stepAt > 0 ? TOT[stepAt - 1] : 0;
      for (let i = 0; i < pos.length; i++) {
        ctx.fillStyle = i >= shown ? '#e3e3e9' : i >= prev ? '#5b5bf6' : '#111113';
        ctx.fillRect(pos[i][0] - size / 2, pos[i][1] - size / 2, size, size);
      }
    }
    async function play() {
      const id = ++run; shown = 0; stepAt = -1; li.forEach(x => x.className = ''); nEl.textContent = '0'; draw();
      for (let k = 0; k < TOT.length; k++) {
        if (id !== run) return;
        stepAt = k; li.forEach((x, j) => x.className = j < k ? 'done' : j === k ? 'on' : '');
        const from = shown, to = TOT[k], dur = RM ? 1 : k < 4 ? 420 : k < 6 ? 800 : 1400, t0 = performance.now();
        await new Promise(res => {
          const tick = now => {
            if (id !== run) return res();
            const q = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - q, 3);
            shown = Math.round(from + (to - from) * e); nEl.textContent = fmt(shown); draw();
            q < 1 ? requestAnimationFrame(tick) : res();
          };
          requestAnimationFrame(tick);
        });
        await sleep(k < 6 ? 300 : 0);
      }
      if (id === run) { nEl.textContent = fmt(5000) + '+'; li.forEach(x => x.className = 'done'); li[li.length - 1].className = 'on'; }
    }
    layout(); addEventListener('resize', layout);
    $('.cnt-re', root).addEventListener('click', play);
    watch(root, play);
  });

  /* ================= 5 · AI pipeline ================= */
  const AI = {
    button: { n: ['Button', 'Botão'], kt: 'WlButton', m3: 'Button',
      code: `@Composable\nfun WlButton(\n    onClick: () -> Unit,\n    modifier: Modifier = Modifier,\n    enabled: Boolean = true,\n    content: @Composable RowScope.() -> Unit,\n) = Button(                         // Material 3, wrapped\n    onClick = onClick,\n    enabled = enabled,\n    shape = WlTheme.shape.button,    // from the surface treatment\n    colors = WlTheme.buttonColors(), // roles, never hex\n    modifier = modifier\n        .minimumInteractiveComponentSize(WlTheme.touch.target) // 76 dp\n        .wlFocusRing(),\n    content = content,\n)`,
      q: ['Disabled on a gradient fill: fade the gradient, or switch to a flat tone?', 'Desativado sobre gradiente: esbater o gradiente ou passar a um tom liso?'],
      a: [['Flat tone', 'Tom liso'], ['Fade the gradient', 'Esbater o gradiente']] },
    chip: { n: ['Chip', 'Chip'], kt: 'WlFilterChip', m3: 'FilterChip',
      code: `@Composable\nfun WlFilterChip(\n    selected: Boolean,\n    onClick: () -> Unit,\n    label: String,\n    modifier: Modifier = Modifier,\n) = FilterChip(                     // Material 3, wrapped\n    selected = selected,\n    onClick = onClick,\n    label = { Text(label, style = WlTheme.type.labelLarge) },\n    shape = WlTheme.shape.chip,\n    colors = WlTheme.chipColors(),   // roles, never hex\n    modifier = modifier\n        .minimumInteractiveComponentSize(WlTheme.touch.target) // 76 dp\n        .wlFocusRing(),\n)`,
      q: ['Selected chip while driving: keep the check icon, or rely on the fill alone?', 'Chip selecionado a conduzir: manter o ícone de visto ou só o preenchimento?'],
      a: [['Keep the icon', 'Manter o ícone'], ['Fill only', 'Só preenchimento']] },
    switch: { n: ['Switch', 'Interruptor'], kt: 'WlSwitch', m3: 'Switch',
      code: `@Composable\nfun WlSwitch(\n    checked: Boolean,\n    onCheckedChange: (Boolean) -> Unit,\n    modifier: Modifier = Modifier,\n) = Switch(                         // Material 3, wrapped\n    checked = checked,\n    onCheckedChange = onCheckedChange,\n    colors = WlTheme.switchColors(), // roles, never hex\n    modifier = modifier\n        .minimumInteractiveComponentSize(WlTheme.touch.target) // 76 dp\n        .wlFocusRing(),\n)`,
      q: ['Pressed state: take the wash from the surface below, or from the thumb colour?', 'Estado pressionado: a camada vem da superfície por baixo ou da cor do botão?'],
      a: [['Surface below', 'Superfície por baixo'], ['Thumb colour', 'Cor do botão']] }
  };
  const hl = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>')
    .replace(/(@Composable)/g, '<span class="k">$1</span>')
    .replace(/\b(fun|Boolean|Unit|String|Modifier)\b/g, '<span class="k">$1</span>')
    .replace(/\b(Wl[A-Za-z]+|Button|FilterChip|Switch|Text)\(/g, '<span class="f">$1</span>(')
    .replace(/\b(76 dp)\b/g, '<span class="n">$1</span>');
  $$('[data-sim="ai"]').forEach(root => {
    const log = $('.ai-log', root), code = $('.ai-code', root), q = $('.ai-q', root), runB = $('.ai-run', root);
    const nodes = Object.fromEntries($$('.ai-flow li', root).map(li => [li.dataset.n, li]));
    let comp = 'switch', run = 0;
    const node = (k, cls) => { Object.values(nodes).forEach(n => n.classList.remove('run', 'ask')); if (k) nodes[k].classList.add(cls); };
    const ok = k => { nodes[k].classList.remove('run'); nodes[k].classList.add('ok'); };
    const line = (m, html) => { const li = document.createElement('li'); li.style.setProperty('--m', { m1: '#fff', m2: '#19b5fe', m3: '#7c6cff', m4: '#ffb020' }[m]); li.innerHTML = html; log.appendChild(li); };
    async function go() {
      const id = ++run, d = AI[comp], alive = () => id === run, N = T(d.n);
      log.innerHTML = ''; code.classList.remove('on'); q.classList.remove('on'); q.innerHTML = '';
      Object.values(nodes).forEach(n => n.classList.remove('ok', 'run', 'ask'));
      const S = [
        ['build', 'm3', T([`build   ${N}: every style, size and state`, `build   ${N}: todos os estilos, tamanhos e estados`])],
        ['build', 'm3', T(['build   × 3 surface treatments × 5 breakpoints, bound to tokens', 'build   × 3 tratamentos de superfície × 5 breakpoints, ligados a tokens'])],
        ['docs', 'm2', T(['docs    spec.md · guidelines.md · handoff.md drafted for review', 'docs    spec.md · guidelines.md · handoff.md prontos para revisão'])],
        ['docs', 'm3', T(['mirror  docs match the Figma file <span class="ok">✓</span>', 'mirror  a documentação bate com o Figma <span class="ok">✓</span>'])],
        ['code', 'm3', T([`code    ${d.kt}.kt generated, wraps Material 3 ${d.m3}`, `code    ${d.kt}.kt gerado, envolve o ${d.m3} do Material 3`])],
        ['audit', 'm3', T(['audit   no raw values · 76 dp target · focus ring · pressed and disabled <span class="ok">✓</span>', 'audit   sem valores soltos · área de 76 dp · anel de foco · pressionado e desativado <span class="ok">✓</span>'])],
        ['audit', 'm4', T(['audit   1 design question, sent to the designer', 'audit   1 questão de design, enviada ao designer'])]
      ];
      runB.disabled = true;
      let last = null;
      for (const [k, m, txt] of S) {
        if (!alive()) return;
        if (last && last !== k) ok(last);
        node(k, 'run'); last = k;
        await sleep(560); if (!alive()) return;
        line(m, txt);
        if (k === 'code') { code.innerHTML = hl(d.code); code.classList.add('on'); }
      }
      ok('audit'); node('me', 'ask');
      q.innerHTML = `<small>${T(['The agent stopped to ask', 'O agente parou para perguntar'])}</small><b>${T(d.q)}</b>` + d.a.map((x, i) => `<button type="button" data-i="${i}">${T(x)}</button>`).join('');
      q.classList.add('on'); runB.disabled = false;
    }
    q.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = run, d = AI[comp];
      q.classList.remove('on');
      line('m1', T(['designer  ', 'designer  ']) + T(d.a[+b.dataset.i]));
      nodes.me.classList.remove('ask'); nodes.me.classList.add('ok');
      await sleep(500); if (id !== run) return;
      line('m3', T(['audit   pass · written to the decision log · published <span class="ok">✓</span>', 'audit   aprovado · registado nas decisões · publicado <span class="ok">✓</span>']));
    });
    $$('.seg button', root).forEach(b => b.addEventListener('click', () => { comp = b.dataset.c; press(b.parentElement, b); go(); }));
    runB.addEventListener('click', go);
    log.innerHTML = `<li class="dim" style="--m:#3a3d4a">${T(['Press Run, or pick a component.', 'Carregue em Correr ou escolha um componente.'])}</li>`;
    watch(root, go);
  });

  /* ================= 6 · QA compare ================= */
  $$('[data-sim="qa"]').forEach(root => {
    const v = $('.qa-view', root), r = $('input[type="range"]', v), cb = $('.qa-diff input', root);
    let touched = false;
    const set = x => v.style.setProperty('--x', x + '%');
    r.addEventListener('input', () => { touched = true; set(r.value); });
    cb.addEventListener('change', () => root.classList.toggle('diff', cb.checked));
    set(50);
    watch(root, () => {
      if (RM) return;
      const keys = [[0, 50], [900, 18], [1900, 82], [2800, 50]], t0 = performance.now();
      const tick = now => {
        if (touched) return;
        const t = now - t0; let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [ta, xa] = keys[i], [tb, xb] = keys[i + 1], q = Math.min(1, Math.max(0, (t - ta) / (tb - ta))), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        const x = xa + (xb - xa) * e; set(x); r.value = x;
        if (t < keys[keys.length - 1][0]) requestAnimationFrame(tick); else { cb.checked = true; root.classList.add('diff'); }
      };
      requestAnimationFrame(tick);
    });
  });

  /* ================= 7 · customisation playground ================= */
  const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgb2hex = a => '#' + a.map(x => x.toString(16).padStart(2, '0')).join('');
  const hsl2rgb = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0), f(8), f(4)].map(x => Math.round(x * 255)); };
  const rgb2hsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255; const max = Math.max(r, g, b), min = Math.min(r, g, b); let h = 0, s = 0; const l = (max + min) / 2;
    if (max !== min) { const d = max - min; s = l > .5 ? d / (2 - max - min) : d / (max + min); h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
  const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
  const rs = x => (Math.floor(x * 10) / 10).toFixed(1).replace('.', PT ? ',' : '.') + ':1';
  const swm = c => `<i class="swm" style="background:${c}"></i>`;
  const TR = { squared: ['Squared', 'Quadrado'], soft: ['Soft', 'Suave'], rounded: ['Rounded', 'Arredondado'] };
  const LOCK = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  $$('[data-sim="stu"]').forEach(root => {
    const pv = $('.ds-pv', root), checks = $('.stu-checks', root), strip = $('.stu-strip', root), rr = $('.stu-r', root), rv = $('.stu-rv', root);
    const kits = $$('[data-kit]', root), any = $('.stu-any', root), anyIn = $('input', any);
    const k0 = kits[0], st = { c: k0.dataset.c, r: +k0.dataset.r, f: k0.dataset.f, mode: 'dark', mat: 'opaque' };
    function apply() {
      const d = st.mode === 'dark', seed = hex2rgb(st.c), [h, s0, l0] = rgb2hsl(seed), s = Math.max(25, Math.min(s0, 90));
      const bgC = d ? hsl2rgb(h, 14, 7) : hsl2rgb(h, 24, 97);
      const r0 = ratio(seed, bgC); let L = l0;
      if (r0 < 4.5) { const dir = d ? 1 : -1; while (L > 1 && L < 99 && ratio(hsl2rgb(h, s0, L), bgC) < 4.5) L += dir; }
      const P = r0 >= 4.5 ? st.c : rgb2hex(hsl2rgb(h, s0, L)), Pc = hex2rgb(P), rP = ratio(Pc, bgC);
      const dark = hsl2rgb(h, 30, 4), onW = ratio([255, 255, 255], Pc), onD = ratio(dark, Pc), onP = onW >= onD ? '#ffffff' : rgb2hex(dark);
      const v = {
        '--x-p': P, '--x-onp': onP, '--x-p2': hsl((h + 42) % 360, s, d ? 64 : 52),
        '--x-pc': hsl(h, Math.min(s, 55), d ? 26 : 90), '--x-onpc': hsl(h, 60, d ? 90 : 18),
        '--x-bg': rgb2hex(bgC), '--x-s1': d ? hsl(h, 10, 12) : '#ffffff', '--x-s2': d ? hsl(h, 10, 19) : hsl(h, 18, 92),
        '--x-on': d ? hsl(h, 12, 94) : hsl(h, 16, 10), '--x-onv': d ? hsl(h, 8, 66) : hsl(h, 8, 40), '--x-ol': d ? hsl(h, 8, 30) : hsl(h, 10, 80), '--x-font': st.f
      };
      for (const k in v) pv.style.setProperty(k, v[k]);
      const tr = st.r <= 6 ? 'squared' : st.r <= 18 ? 'soft' : 'rounded';
      Object.assign(pv.dataset, { shape: tr, mat: st.mat });
      rv.textContent = st.r + ' px';
      const items = [];
      if (r0 >= 4.5) items.push(['ok', '✓', T(['Brand colour passes', 'A cor da marca passa']), `${swm(st.c)} ${rs(r0)} ${T(['on the background. Used as given.', 'sobre o fundo. Usada como veio.'])}`]);
      else items.push(['fix', '↻', T(['Contrast fixed', 'Contraste corrigido']), `${swm(st.c)} ${rs(r0)} → ${swm(P)} ${rs(rP)}. ${T(d ? ['Same hue, lighter tone.', 'O mesmo tom de cor, mais claro.'] : ['Same hue, darker tone.', 'O mesmo tom de cor, mais escuro.'])}`]);
      items.push(['ok', '✓', T(['Text on the brand colour', 'Texto sobre a cor da marca']), `${T(onP === '#ffffff' ? ['White', 'Branco'] : ['Dark', 'Escuro'])}, ${rs(Math.max(onW, onD))}. ${T(['Picked by contrast.', 'Escolhido pelo contraste.'])}`]);
      items.push(['fix', '↦', `${T(['Corners', 'Cantos'])}: ${st.r} px → ${T(TR[tr])}`, T(['Mapped to the nearest surface treatment. Its values are the same for every car maker.', 'Associado ao tratamento de superfície mais próximo. Os valores são iguais para todas as marcas.'])]);
      items.push(['ok', '✓', T(['Font: family and weights', 'Fonte: família e pesos']), T(['Applied. Type sizes stay with the responsive framework.', 'Aplicada. Os tamanhos de texto ficam com o responsive framework.'])]);
      items.push(['lock', LOCK, T(['Locked', 'Bloqueado']), T(['76 dp touch targets, focus ring, pressed and disabled states, driving rules.', 'Áreas de toque de 76 dp, anel de foco, estados pressionado e desativado, regras de condução.'])]);
      checks.innerHTML = items.map(([c, ic, b, sp]) => `<li><i class="${c}">${ic}</i><div><b>${b}</b><span>${sp}</span></div></li>`).join('');
      const Ls = [96, 90, 80, 70, 60, 50, 40, 30, 20, 12, 6], Pl = rgb2hsl(Pc)[2];
      let near = 0; Ls.forEach((x, i) => { if (Math.abs(x - Pl) < Math.abs(Ls[near] - Pl)) near = i; });
      strip.innerHTML = Ls.map((x, i) => `<i style="background:${hsl(h, s0, x)}"${i === near ? ' class="mk" title="primary"' : ''}></i>`).join('');
    }
    kits.forEach(b => b.addEventListener('click', () => {
      Object.assign(st, { c: b.dataset.c, r: +b.dataset.r, f: b.dataset.f }); rr.value = st.r;
      press(b.parentElement, b); any.classList.remove('on'); apply();
    }));
    anyIn.addEventListener('input', () => { st.c = anyIn.value; kits.forEach(x => x.setAttribute('aria-pressed', false)); any.classList.add('on'); apply(); });
    rr.addEventListener('input', () => { st.r = +rr.value; apply(); });
    $$('[data-g]', root).forEach(g => $$('button', g).forEach(b => b.addEventListener('click', () => { st[g.dataset.g] = b.dataset.v; press(g, b); apply(); })));
    apply();
  });


  /* ================= design system: presentation scenes ================= */
  $$('.pb').forEach(pb => {
    const vis = $('.pb-vis', pb), steps = $$('.pb-step', pb);
    let raf = 0;
    const upd = () => {
      raf = 0;
      const th = innerHeight * (innerWidth <= 760 ? .7 : .6);
      let cur = steps[0];
      steps.forEach(s => { if (s.getBoundingClientRect().top < th) cur = s; });
      steps.forEach(s => s.classList.toggle('on', s === cur));
      vis.dataset.st = cur.dataset.st;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(upd); };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); upd();
  });
  const loop = (root, n, ms, fn) => {
    let i = 0; fn(0); watch(root);
    if (RM) return;
    setInterval(() => { if (document.hidden || !seen(root)) return; i = (i + 1) % n; fn(i); }, ms);
  };
  const mark = (els, i) => els.forEach((e, k) => e.classList.toggle('on', k === i));
  $$('[data-loop="brand"]').forEach(root => {
    const th = root.dataset.themes.split('|').map(x => x.split('~')), cs = $('.cs', root), tag = $('.cs-tag', root), ind = $$('.pv-ind>span', root);
    loop(root, th.length, 2600, i => {
      const [, mode, c, on, r, f] = th[i];
      cs.dataset.mode = mode;
      cs.style.setProperty('--c', c); cs.style.setProperty('--on', on);
      cs.style.setProperty('--r', (r / 9).toFixed(2) + 'cqw'); cs.style.setProperty('--f', f);
      mark(ind, i);
    });
  });
  $$('[data-loop="bp"]').forEach(root => {
    const bps = root.dataset.bps.split('|').map(x => x.split(',')), cs = $('.cs', root), cards = $$('.cs-card', root), ind = $$('.pv-ind>span', root);
    const W = [34, 52, 70, 86, 100];
    loop(root, bps.length, 2000, i => {
      const [k, , cols] = bps[i];
      cs.dataset.bp = k; cs.style.setProperty('--w', W[i] + '%'); cs.style.setProperty('--cols', cols);
      cards.forEach((c, j) => c.hidden = j >= cols * 2);
      mark(ind, i);
    });
  });
  $$('[data-loop="mp"]').forEach(root => {
    const lays = root.dataset.lays.split('|').map(x => x.split(',')), cs = $('.cs', root), ind = $$('.pv-ind>span', root);
    loop(root, lays.length, 2400, i => {
      const k = lays[i][0];
      cs.dataset.lay = k === 'light' ? 'rail' : k; cs.dataset.mode = k === 'light' ? 'light' : 'dark';
      mark(ind, i);
    });
  });
  $$('[data-loop="pipe"]').forEach(root => {
    const st = $$('.xp-st', root);
    if (RM) { st.forEach(s => s.classList.add('done')); root.dataset.step = 4; return; }
    loop(root, 6, 1700, i => {
      root.dataset.step = i;
      st.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('done', k < i); });
    });
  });


  /* ================= design system v3 ================= */
  const applyTheme = (el, d) => {
    ['bg', 'sf', 'g', 'c', 'on', 'f', 'tt', 'ls'].forEach(k => el.style.setProperty('--' + k, d[k]));
    el.style.setProperty('--r', (d.r / 9).toFixed(2) + 'cqw'); el.style.setProperty('--rp', d.r + 'px');
  };
  // problem: scroll changes the scene; the counter runs 4 -> 12
  $$('.pq').forEach(pq => {
    const vis = $('.pq-vis', pq), steps = $$('.pq-step', pq), n = $('.pq-n', vis), nl = $('.pq-nl', vis), team = $('.pq-team .n', vis), tl = $('.pq-team .tl', vis), tw = $('.pq-team', vis);
    let st = '', raf = 0, cnt = 0;
    const count = (from, to) => {
      cancelAnimationFrame(cnt); const t0 = performance.now();
      const f = now => { const k = Math.min(1, (now - t0) / 900); n.textContent = Math.round(from + (to - from) * k); if (k < 1) cnt = requestAnimationFrame(f); };
      if (RM) n.textContent = to; else cnt = requestAnimationFrame(f);
    };
    const set = s => {
      if (s === st) return; st = s; vis.dataset.st = s;
      if (s === 'before') { count(+n.textContent || 4, 4); nl.textContent = n.dataset.l2; team.textContent = '4'; tl.textContent = tw.dataset.l4; }
      if (s === 'oem') { count(+n.textContent || 4, 12); nl.textContent = n.dataset.l2; team.textContent = '4'; tl.textContent = tw.dataset.l4; }
      if (s === 'after') { cancelAnimationFrame(cnt); n.textContent = '1'; nl.textContent = n.dataset.l1; team.textContent = '1'; tl.textContent = tw.dataset.l1; }
    };
    const upd = () => {
      raf = 0; const th = innerHeight * (innerWidth <= 760 ? .7 : .6); let cur = steps[0];
      steps.forEach(s => { if (s.getBoundingClientRect().top < th) cur = s; });
      steps.forEach(s => s.classList.toggle('on', s === cur)); set(cur.dataset.st);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  });
  // header: the component library cycles through car makers
  $$('[data-loop="hero"]').forEach(root => {
    const tabs = $$('.hx-tabs span', root);
    loop(root, tabs.length, 2800, i => { applyTheme(root, tabs[i].dataset); mark(tabs, i); });
  });
  // 01: autoplay, and the visitor can pick a car maker
  $$('[data-loop="brand4"]').forEach(root => {
    const tabs = $$('.pv-tabs button', root), bs = $('.bs', root), cards = $$('.bs-card', root);
    const N = { grid4: 8, grid3: 6, banner: 4 };
    let i = 0, hold = 0;
    const show = k => {
      i = k; const d = tabs[k].dataset;
      applyTheme(bs, d); bs.dataset.lay = d.lay; bs.dataset.glass = d.glass;
      cards.forEach((c, j) => c.hidden = j >= N[d.lay]);
      tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
    };
    tabs.forEach((b, k) => b.addEventListener('click', () => { show(k); hold = Date.now() + 9000; }));
    show(0); watch(root);
    if (!RM) setInterval(() => { if (document.hidden || !seen(root) || Date.now() < hold) return; show((i + 1) % tabs.length); }, 2800);
  });
  // language switch keeps the reading position
  const KEY = 'km-pos';
  $$('.lang a').forEach(a => a.addEventListener('click', () => {
    const marks = $$('[id], .pq-step');
    let best = null;
    marks.forEach(el => { const r = el.getBoundingClientRect(); if (r.top <= 90 && r.bottom > 90) best = el; });
    if (!best) { sessionStorage.setItem(KEY, JSON.stringify({ y: scrollY })); return; }
    const key = best.id ? '#' + best.id : 'step:' + $$('.pq-step').indexOf(best);
    sessionStorage.setItem(KEY, JSON.stringify({ key, d: best.getBoundingClientRect().top, y: scrollY }));
  }));
  try {
    const pos = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    sessionStorage.removeItem(KEY);
    if (pos) {
      const go = () => {
        let y = pos.y;
        if (pos.key) {
          const el = pos.key.startsWith('#') ? document.getElementById(pos.key.slice(1)) : $$('.pq-step')[+pos.key.split(':')[1]];
          if (el) y = el.getBoundingClientRect().top + scrollY - pos.d;
        }
        document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); document.documentElement.style.scrollBehavior = '';
      };
      go(); addEventListener('load', go);
    }
  } catch (e) {}


  /* ================= design system v4 ================= */
  const EZ = 'cubic-bezier(.2,.8,.2,1)';
  // smart-animate: move every element from its old box to its new one
  const flip = (els, change) => {
    const first = new Map(els.map(e => [e, e.getBoundingClientRect()]));
    change();
    els.forEach(e => {
      const b = e.getBoundingClientRect(); if (!b.width) return;
      const a = first.get(e);
      if (!a || !a.width) { e.animate([{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 160, easing: EZ, fill: 'backwards' }); return; }
      const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
      e.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 760, easing: EZ });
    });
  };
  // header: the system cycles through car makers
  $$('[data-loop="hero2"]').forEach(root => {
    const tabs = $$('.hx2-tabs span', root); let i = 0; watch(root);
    if (RM) return;
    setInterval(() => {
      if (document.hidden || !seen(root)) return;
      i = (i + 1) % tabs.length; root.classList.add('fade');
      setTimeout(() => { root.dataset.t = i + 1; mark(tabs, i); root.classList.remove('fade'); }, 170);
    }, 3200);
  });
  // problem: pinned; scroll position picks the scene
  $$('.ps').forEach(ps => {
    const pin = $('.ps-pin', ps), vis = $('.ps-vis', ps), txt = $$('.ps-txt p', ps), stats = $$('.st', vis);
    let cur = -1, raf = 0;
    const num = (el, to) => {
      const from = parseInt(el.textContent, 10), n = parseInt(to, 10);
      if (RM || isNaN(from) || isNaN(n) || String(n) !== to || n <= from) { el.textContent = to; return; }
      const t0 = performance.now();
      const f = now => { const k = Math.min(1, (now - t0) / 800); el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    const set = s => {
      if (s === cur) return; cur = s; vis.dataset.st = s;
      txt.forEach((p, k) => p.classList.toggle('on', k === s));
      stats.forEach(st => {
        const v = st.dataset.v.split('|')[s], l = st.dataset.l.split('|')[s];
        st.classList.toggle('off', !v && !l); st.classList.toggle('nonum', !v);
        num($('b', st), v); $('span', st).textContent = l;
      });
    };
    const upd = () => {
      raf = 0; const r = ps.getBoundingClientRect(), span = r.height - pin.offsetHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (64 - r.top) / span)) : 0;
      set(Math.min(txt.length - 1, Math.floor(p * txt.length)));
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  });
  // 01: autoplay, and the visitor can pick a car maker
  $$('[data-loop="brand5"]').forEach(root => {
    const tabs = $$('.pv-tabs button', root), b5 = $('.b5', root), cards = $$('.cdx', b5), tok = $('.pv-tok', root), vals = $$('.pv-tok .v', root);
    const LAY = ['grid4', 'grid3', 'banner'], N = { grid4: 8, grid3: 6, banner: 4 };
    let i = 0, hold = 0, busy = false;
    const apply = k => {
      b5.dataset.t = k + 1; b5.dataset.lay = LAY[k];
      cards.forEach((c, j) => c.hidden = j >= N[LAY[k]]);
      tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
      vals.forEach(v => v.textContent = v.dataset.v.split('|')[k]);
    };
    const show = k => {
      if (k === i || busy) return; i = k;
      if (RM) { apply(k); return; }
      busy = true; b5.classList.add('fade'); tok.classList.add('chg');
      setTimeout(() => {
        const els = [$('.b5-rail', b5), $('.b5-top', b5), $('.b5-chips', b5), $('.b5-ban', b5), ...cards];
        flip(els, () => apply(k));
        b5.classList.remove('fade'); tok.classList.remove('chg');
        setTimeout(() => busy = false, 400);
      }, 170);
    };
    tabs.forEach((b, k) => b.addEventListener('click', () => { hold = Date.now() + 10000; show(k); }));
    cards.forEach((c, j) => c.hidden = j >= N.grid4);
    watch(root);
    if (!RM) setInterval(() => { if (document.hidden || !seen(root) || Date.now() < hold) return; show((i + 1) % tabs.length); }, 3400);
  });
  // 03: skills run one by one, the designer approves between them
  $$('[data-loop="skills"]').forEach(root => {
    const items = $$('.sk-row > li', root), foot = $('.sk-foot', root);
    loop(root, items.length + 2, 1300, s => {
      items.forEach((it, k) => { it.classList.toggle('on', k === s); it.classList.toggle('done', k < s); });
      foot.classList.toggle('on', s >= items.length);
    });
  });


  /* ================= design system v5 ================= */
  // problem: pinned; scroll position picks the scene
  $$('.qs').forEach(qs => {
    const pin = $('.qs-pin', qs), vis = $('.qv', qs), txt = $$('.qs-txt p', qs), nb = $('.qv-n b', vis), nl = $('.qv-n span', vis);
    let cur = -1, raf = 0;
    let run = 0;
    const count = to => {
      const id = ++run, from = parseInt(nb.textContent, 10), n = parseInt(to, 10);
      if (RM || isNaN(from) || n <= from) { nb.textContent = to; return; }
      const t0 = performance.now();
      const f = now => { if (id !== run) return; const k = Math.min(1, (now - t0) / 700); nb.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    const set = s => {
      if (s === cur) return; cur = s; vis.dataset.st = s;
      txt.forEach((p, k) => p.classList.toggle('on', k === s));
      count(nb.dataset.v.split('|')[s]); nl.textContent = nl.dataset.l.split('|')[s];
    };
    const upd = () => {
      raf = 0; const r = qs.getBoundingClientRect(), span = r.height - pin.offsetHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (64 - r.top) / span)) : 0;
      set(p < .3 ? 0 : p < .68 ? 1 : 2);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  });
  // 01: solid, gradient, glass; autoplay and click
  $$('[data-loop="brand6"]').forEach(root => {
    const tabs = $$('.pv-tabs button', root), b6 = $('.b6', root), cards = $$('.cdx', b6);
    const TH = ['s', 'g', 'x'], LAY = ['grid4', 'grid3', 'banner'], N = { grid4: 4, grid3: 3, banner: 4 };
    let i = 0, hold = 0, busy = false;
    const apply = k => {
      b6.dataset.t = TH[k]; b6.dataset.lay = LAY[k];
      cards.forEach((c, j) => c.hidden = j >= N[LAY[k]]);
      tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
    };
    const show = k => {
      if (k === i || busy) return; i = k;
      if (RM) { apply(k); return; }
      busy = true; tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); b6.classList.add('swap');
      setTimeout(() => {
        apply(k);
        requestAnimationFrame(() => requestAnimationFrame(() => { b6.classList.remove('swap'); setTimeout(() => busy = false, 450); }));
      }, 260);
    };
    tabs.forEach((b, k) => b.addEventListener('click', () => { hold = Date.now() + 10000; show(k); }));
    apply(0); watch(root);
    if (!RM) setInterval(() => { if (document.hidden || !seen(root) || Date.now() < hold) return; show((i + 1) % tabs.length); }, 3600);
  });
  // 01: customization studio. A short demo runs until the visitor touches a control
  $$('[data-loop="studio"]').forEach(root => {
    const b6 = $('.b6', root), cards = $$('.cdx', b6);
    const FONTS = [["'Inter Tight',system-ui,sans-serif", 'none', '-.02em', 'Inter'], ["'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif", 'none', '0', 'Serif'], ["'Avenir Next',Futura,'Century Gothic',system-ui,sans-serif", 'uppercase', '.07em', 'Geometric']];
    const COLS = [['#4f7dff', '#4f7dff', '#ffffff'], ['#ffa26b', '#d4418e', '#ffffff'], ['#7cf0c8', '#5aa9ff', '#05121a'], ['#ffc24a', '#ff7a3d', '#1b0f00'], ['#ffe45c', '#ffe45c', '#1a1600', 1]];
    const RK = [2, 12, 26], LAY = ['grid4', 'grid3', 'banner'], N = { grid4: 4, grid3: 3, banner: 4 };
    const st = { f: 0, c: 0, g: false, r: 1, l: 0 };
    const dt = $('.stb-dt', root), opts = $$('.stb-ls button', root), sws = $$('.sw', root), sfs = $$('.sf', root), lys = $$('.ly', root), gl = $('.stb-sw', root);
    const toast = $('.stb-toast', root); let fixT = 0;
    const press = (list, k) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
    const paint = () => {
      const F = FONTS[st.f], C = COLS[st.c], S = b6.style;
      S.setProperty('--fh', F[0]); S.setProperty('--tt', F[1]); S.setProperty('--ls', F[2]);
      S.setProperty('--c1', C[0]); S.setProperty('--c2', C[1]); S.setProperty('--rk', RK[st.r]);
      clearTimeout(fixT); toast.classList.remove('on');
      if (C[3]) { S.setProperty('--onc', '#ffffff'); b6.classList.add('bad'); fixT = setTimeout(() => { S.setProperty('--onc', C[2]); b6.classList.remove('bad'); toast.classList.add('on'); fixT = setTimeout(() => toast.classList.remove('on'), 3800); }, 900); }
      else { S.setProperty('--onc', C[2]); b6.classList.remove('bad'); }
      b6.dataset.t = st.g ? 'x' : 's';
      const L = LAY[st.l]; b6.dataset.lay = L; cards.forEach((c, j) => c.hidden = j >= N[L]);
      $('b', dt).style.fontFamily = F[0]; $('span', dt).textContent = F[3];
      opts.forEach((o, j) => o.setAttribute('aria-selected', j === st.f));
      press(sws, st.c); press(sfs, st.r); press(lys, st.l); gl.setAttribute('aria-checked', st.g);
    };
    let busy = false;
    const set = (k, v) => {
      if (st[k] === v) return; st[k] = v;
      if (RM || (k !== 'l' && k !== 'f') || busy) { paint(); return; }
      busy = true; b6.classList.add('swap');
      setTimeout(() => { paint(); requestAnimationFrame(() => requestAnimationFrame(() => { b6.classList.remove('swap'); setTimeout(() => { busy = false; }, 400); })); }, 240);
    };
    let demo = !RM;
    const user = fn => e => { demo = false; fn(e); };
    const close = () => dt.setAttribute('aria-expanded', 'false');
    dt.addEventListener('click', user(() => dt.setAttribute('aria-expanded', dt.getAttribute('aria-expanded') !== 'true')));
    opts.forEach((o, j) => o.addEventListener('click', user(() => { set('f', j); close(); dt.focus(); })));
    document.addEventListener('click', e => { if (!dt.parentNode.contains(e.target)) close(); });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); dt.focus(); } });
    sws.forEach((b, j) => b.addEventListener('click', user(() => set('c', j))));
    sfs.forEach((b, j) => b.addEventListener('click', user(() => set('r', j))));
    lys.forEach((b, j) => b.addEventListener('click', user(() => set('l', j))));
    gl.addEventListener('click', user(() => set('g', !st.g)));
    paint(); watch(root);
    const SEQ = [['c', 1], ['r', 2], ['g', true], ['f', 2], ['l', 1], ['c', 2], ['l', 2], ['r', 0], ['g', false], ['f', 1], ['c', 4], ['c', 3], ['l', 0], ['r', 1], ['f', 0], ['c', 0]];
    let q = 0;
    if (!RM) setInterval(() => { if (!demo || document.hidden || !seen(root)) return; const [k, v] = SEQ[q]; q = (q + 1) % SEQ.length; set(k, v); }, 2200);
  });
  // media player: different screens, changing on their own
  $$('[data-loop="mpds"]').forEach(root => {
    const ST = [{ m: 'p', np: '0', cs: 'm', r: 'o' }, { m: 'd' }, { m: 'p', np: '1' }, { m: 'd' },
                { m: 'p', np: '0', r: 'c', cs: 's' }, { cs: 'l', r: 'o' }];
    let q = 0; watch(root);
    if (!RM) setInterval(() => { if (document.hidden || !seen(root)) return; q = (q + 1) % ST.length; Object.assign(root.dataset, ST[q], { q: String(q) }); }, 3600);
  });
  // foundations: the OEM drops colour, type and icons, the system turns each into tokens
  $$('[data-loop="ing"]').forEach(root => {
    const seq = root.dataset.seq.split('|').map(x => x.split(','));
    const files = $$('.ing-f', root), res = $$('.ing-r', root), sts = $$('.ing-st span', root), steps = $$('.ing-steps li', root);
    const order = ['c', 't', 'i', 'f'];
    const show = q => {
      const [k, p] = seq[q], ki = order.indexOf(k);
      Object.assign(root.dataset, { k, p, q: String(q) });
      files.forEach(f => { const j = order.indexOf(f.dataset.k); f.classList.toggle('on', ki >= 0 && j <= ki); f.classList.toggle('cur', f.dataset.k === k); });
      let vis = '';
      for (let j = q; j > 0; j--) if (seq[j][1] === 'res') { vis = seq[j][0]; break; }
      res.forEach(r => r.classList.toggle('on', r.dataset.k === vis));
      sts.forEach((s, j) => s.classList.toggle('on', j === q));
      steps.forEach(s => { const j = order.indexOf(s.dataset.k); s.classList.toggle('on', j === ki); s.classList.toggle('done', ki > j || (j === ki && p === 'res')); });
    };
    watch(root);
    if (RM) { show(seq.length - 1); return; }
    let q = 0; show(0);
    const tick = () => {
      if (document.hidden || !seen(root)) { setTimeout(tick, 700); return; }
      q = (q + 1) % seq.length; show(q); setTimeout(tick, +seq[q][2]);
    };
    setTimeout(tick, +seq[0][2]);
  });
  // voice assistant avatar: liquid and reflections inside the glass sphere
  $$(".az-orb").forEach(o => { if (!o.querySelector(".lq")) o.insertAdjacentHTML("beforeend", '<i class="lq"></i><i class="rf"></i>'); });

  // voice assistant avatar drawn on canvas: large translucent sheets with rounded corners fold across a glass sphere,
  // dark folds between them, cyan and violet light caught at the inner edge, a white rim with bloom,
  // and fine smoke ribbons around it; it reacts to the hero state (listen, think, speak)
  (() => {
    const orbs = $$(".az-orb");
    if (!orbs.length || !HTMLCanvasElement.prototype.getContext) return;
    const TAU = Math.PI * 2;
    // k: size, d: distance of the centre, sp: orbit speed, rs: spin, n: squareness, col: fill, op: composite
    const SHEETS = [
      { k: 1.05, d: .62, sp: .19, rs: .23, n: 3.2, ph: 0, col: ["rgba(6,10,58,.72)", "rgba(12,18,85,.4)"], op: "source-over" },
      { k: .92, d: .62, sp: -.16, rs: -.2, n: 2.8, ph: 1.9, col: ["rgba(25,205,255,.7)", "rgba(25,125,255,.35)"], op: "screen" },
      { k: .64, d: 1.02, sp: .13, rs: .17, n: 3.6, ph: 3.7, col: ["rgba(160,10,225,.85)", "rgba(110,15,210,.3)"], op: "source-over" },
      { k: .8, d: .5, sp: -.24, rs: .28, n: 2.6, ph: 5.1, col: ["rgba(50,120,255,.5)", "rgba(30,70,235,.25)"], op: "screen" },
      { k: .7, d: .72, sp: .27, rs: -.31, n: 3, ph: 2.6, col: ["rgba(8,12,60,.5)", "rgba(8,12,60,.15)"], op: "source-over" }
    ];
    const items = orbs.map(o => {
      const cv = document.createElement("canvas");
      cv.className = "az-orbcv"; cv.setAttribute("aria-hidden", "true");
      o.classList.add("cv"); o.appendChild(cv);
      return { o, cv, x: cv.getContext("2d"), hero: o.closest("[data-st]"), w: 0, seed: Math.random() * 50 };
    });
    const size = it => {
      const r = it.o.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      it.s = r.width; it.dpr = dpr; it.w = Math.max(2, Math.round(r.width * 3.6 * dpr));
      it.cv.width = it.cv.height = it.w;
    };
    // a soft-cornered sheet: a superellipse that breathes and bends
    const sheet = (x, cx, cy, R, rot, n, T, ph, amp) => {
      x.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = i / 64 * TAU, ca = Math.cos(a), sa = Math.sin(a);
        let r = R / Math.pow(Math.pow(Math.abs(ca), n) + Math.pow(Math.abs(sa), n), 1 / n);
        r *= 1 + amp * (.07 * Math.sin(a * 2 + T * 1.3 + ph) + .05 * Math.sin(a * 3 - T * .9 + ph * 1.7));
        const px = ca * r, py = sa * r * (1 + .12 * Math.sin(T * .7 + ph));
        const X = cx + px * Math.cos(rot) - py * Math.sin(rot), Y = cy + px * Math.sin(rot) + py * Math.cos(rot);
        i ? x.lineTo(X, Y) : x.moveTo(X, Y);
      }
      x.closePath();
    };
    const draw = (it, now) => {
      if (!it.w) size(it);
      const x = it.x, W = it.w, c = W / 2, R = it.s * it.dpr / 2;
      const st = it.hero ? it.hero.dataset.st : "idle";
      const t = now / 1000;
      let amp = 1, spin = 1, glow = 1, smoke = 1;
      if (st === "listen") { amp = 1.35; spin = 1.5; glow = 1.06 + .05 * Math.sin(t * 3); smoke = 1.3; }
      if (st === "think") { amp = 1.15; spin = 3; glow = 1 + .12 * Math.sin(t * 4.5); smoke = 1.15; }
      if (st === "speak") { const v = Math.abs(Math.sin(t * 7.1) * Math.sin(t * 2.7 + 1)); amp = 1.15 + .6 * v; spin = 1.35; glow = 1 + .2 * v; smoke = 1 + .4 * v; }
      // time runs faster or slower with the state, without jumps
      it.T = (it.T ?? it.seed) + Math.min(.05, t - (it.last ?? t)) * spin; it.last = t;
      const T = it.T;
      x.clearRect(0, 0, W, W);

      // smoke ribbons: groups of fine lines drifting around the sphere
      if (it.s >= 40) {
        x.save(); x.lineCap = "round"; x.filter = `blur(${Math.max(.4, R * .01)}px)`;
        for (let i = 0; i < 5; i++) {
          const rx0 = R * (1.06 + .1 * i + .08 * Math.sin(T * .37 + i * 2)), sq = .72 + .22 * Math.sin(T * .29 + i * 1.3);
          const rot = T * (.09 + .035 * i) * (i % 2 ? -1 : 1) + i * 1.25, a0 = T * .4 + i * 2.3, len = TAU * (.22 + .14 * Math.sin(T * .31 + i * .8));
          const ox = c + Math.sin(T * .45 + i) * R * .12, oy = c + Math.cos(T * .38 + i * 1.4) * R * .1;
          for (let k = 0; k < 9; k++) {
            const rx = rx0 + k * R * .022 * (1 + .6 * Math.sin(T * .8 + k * .7 + i));
            x.beginPath(); x.ellipse(ox, oy, rx, rx * (sq + k * .02), rot + k * .025, a0 + k * .06, a0 + len - k * .07);
            x.strokeStyle = `rgba(${i % 2 ? "170,180,255" : "195,170,255"},${Math.min(.3, (k ? .2 - k * .022 : .09) * smoke)})`;
            x.lineWidth = Math.max(.6, R * (k ? .008 : .09)); x.stroke();
          }
        }
        x.restore();
      }

      // the sphere
      x.save(); x.beginPath(); x.arc(c, c, R, 0, TAU); x.clip();
      let g = x.createRadialGradient(c - R * .15, c + R * .2, R * .05, c, c, R);
      g.addColorStop(0, "#2a4ee6"); g.addColorStop(.55, "#1c32bc"); g.addColorStop(1, "#0f1a80");
      x.fillStyle = g; x.fillRect(c - R, c - R, 2 * R, 2 * R);
      x.filter = `blur(${Math.max(.3, R * .005)}px)`;
      SHEETS.forEach(s => {
        const a = T * s.sp + s.ph, cx = c + Math.cos(a) * R * s.d, cy = c + Math.sin(a * 1.21 + .4) * R * s.d * .9;
        sheet(x, cx, cy, R * s.k, T * s.rs + s.ph, s.n, T, s.ph, amp);
        const lg = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        lg.addColorStop(0, s.col[0]); lg.addColorStop(1, s.col[1]);
        x.globalCompositeOperation = s.op; x.fillStyle = lg; x.fill();
        if (s.op === "screen") { x.globalCompositeOperation = "screen"; x.strokeStyle = "rgba(140,215,255,.4)"; x.lineWidth = R * .01; x.stroke(); }
      });
      x.globalCompositeOperation = "source-over";
      // light caught at the inner edge: cyan low on one side, violet on the other; it travels slowly
      const ca = T * .3;
      x.globalCompositeOperation = "screen"; x.lineCap = "round"; x.filter = `blur(${R * .05}px)`;
      x.lineWidth = R * .2;
      x.strokeStyle = "rgba(40,225,255,1)"; x.beginPath(); x.arc(c, c, R * .93, ca + 1.6, ca + 2.9); x.stroke();
      x.lineWidth = R * .08; x.strokeStyle = "rgba(200,250,255,.9)"; x.beginPath(); x.arc(c, c, R * .95, ca + 1.9, ca + 2.6); x.stroke(); x.lineWidth = R * .2;
      x.strokeStyle = "rgba(200,40,255,1)"; x.beginPath(); x.arc(c, c, R * .93, ca + 3.4, ca + 4.3); x.stroke();
      x.strokeStyle = "rgba(170,50,255,.75)"; x.beginPath(); x.arc(c, c, R * .93, ca + .15, ca + .7); x.stroke();
      x.filter = "none"; x.globalCompositeOperation = "source-over";
      // a band of light just inside the rim
      g = x.createRadialGradient(c, c, R * .72, c, c, R);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.78, "rgba(90,130,255,.06)"); g.addColorStop(.92, "rgba(130,170,255,.5)"); g.addColorStop(1, "rgba(200,215,255,.9)");
      x.fillStyle = g; x.fillRect(c - R, c - R, 2 * R, 2 * R);
      x.restore();

      // the rim: a wide blue bloom, then a white line of light, brighter on the side the light comes from
      x.save();
      x.filter = `blur(${R * .1}px)`; x.lineWidth = R * .22; x.strokeStyle = `rgba(110,120,255,${Math.min(1, .55 * glow)})`;
      x.beginPath(); x.arc(c, c, R * 1.02, 0, TAU); x.stroke();
      x.filter = `blur(${R * .035}px)`; x.lineWidth = R * .1; x.strokeStyle = `rgba(160,180,255,${Math.min(1, .8 * glow)})`;
      x.beginPath(); x.arc(c, c, R * .97, 0, TAU); x.stroke(); x.filter = "none";
      x.shadowColor = `rgba(175,195,255,${Math.min(1, glow)})`; x.shadowBlur = R * .32;
      x.lineWidth = R * .04; x.strokeStyle = `rgba(238,243,255,${Math.min(1, .95 * glow)})`;
      x.beginPath(); x.arc(c, c, R * .975, 0, TAU); x.stroke();
      const la = T * .25;
      x.shadowColor = "rgba(230,236,255,1)"; x.shadowBlur = R * .3; x.lineWidth = R * .05; x.strokeStyle = "rgba(255,255,255,.8)";
      x.beginPath(); x.arc(c, c, R * .975, la - 1.1, la + 1.3); x.stroke();
      x.beginPath(); x.arc(c, c, R * .975, la + 2.3, la + 3.1); x.stroke();
      x.restore();
    };
    let vis = new Set(items);
    if ("IntersectionObserver" in window) {
      vis = new Set();
      const io = new IntersectionObserver(es => es.forEach(e => {
        const it = items.find(i => i.o === e.target); e.isIntersecting ? vis.add(it) : vis.delete(it);
      }), { rootMargin: "80px" });
      items.forEach(it => io.observe(it.o));
    }
    if ("ResizeObserver" in window) { const ro = new ResizeObserver(es => es.forEach(e => { const it = items.find(i => i.o === e.target); if (it) it.w = 0; })); items.forEach(it => ro.observe(it.o)); }
    if (RM) { requestAnimationFrame(now => items.forEach(it => draw(it, now))); return; }
    const loop = now => { if (!document.hidden) vis.forEach(it => draw(it, now)); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  })();

  // 03: one skill at a time, then the designer's approval
  $$('[data-loop="skills2"]').forEach(root => {
    const steps = $$('.sk2-steps .s', root), gates = $$('.sk2-steps .g', root), panels = $$('.sk2-p', root), ok = $('.sk2-ok', root);
    let k = 0, ph = 0;
    const render = () => {
      steps.forEach((s, j) => { const b = $('button', s); if (b) b.setAttribute('aria-current', j === k ? 'step' : 'false'); s.classList.toggle('on', j === k); s.classList.toggle('done', j < k || (j === k && ph >= 3)); });
      gates.forEach((g, j) => g.classList.toggle('done', j < k));
      panels.forEach((p, j) => p.classList.toggle('on', j === k));
      ok.classList.toggle('on', ph >= 3);
    };
    let hold = 0;
    steps.forEach((s, j) => { const b = $('button', s); if (b) b.addEventListener('click', () => { k = j; ph = 0; hold = Date.now() + 5000; render(); }); });
    render(); watch(root);
    if (RM) return;
    setInterval(() => {
      if (document.hidden || !seen(root) || Date.now() < hold) return;
      ph++; if (ph > 4) { ph = 0; k = (k + 1) % panels.length; }
      render();
    }, 800);
  });

  // v6 hero: solid, gradient, glass; no fade class, the CSS crossfades
  $$('[data-loop="hero4"]').forEach(root => {
    const T = ['s', 'g', 'x']; let i = 0; watch(root);
    if (RM) return;
    setInterval(() => {
      if (document.hidden || !seen(root)) return;
      i = (i + 1) % T.length; root.dataset.t = T[i];
    }, 3400);
  });
  // v6 problem: pinned; scroll picks the scene; the title counts
  $$('.pbs').forEach(root => {
    const pin = $('.pbs-pin', root), ps = $$('.pb-ps>div', root), ls = $$('.pb-l span', root), ks = $$('.pb-k span', root), nb = $('.pb-n', root);
    const N = [4, 12, 1], vis = $('.pbv', root), tiles = $$('.pt-o', root);
    let cur = -1, raf = 0, run = 0, o = 0, oT = 0;
    const paint = () => { vis.dataset.o = o; tiles.forEach((t, k) => t.classList.toggle('on', cur === 2 && k === o)); };
    const count = to => {
      const id = ++run, from = parseInt(nb.textContent, 10);
      if (RM || isNaN(from) || to <= from) { nb.textContent = to; return; }
      const t0 = performance.now();
      const f = now => { if (id !== run) return; const k = Math.min(1, (now - t0) / 700); nb.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    const set = s => {
      if (s === cur) return; cur = s; root.dataset.st = s;
      ps.forEach((p, k) => p.classList.toggle('on', k === s));
      ls.forEach((p, k) => p.classList.toggle('on', k === s));
      ks.forEach((p, k) => p.classList.toggle('on', k === (s === 2 ? 1 : 0)));
      count(N[s]);
      clearInterval(oT); o = 0; paint();
      if (s === 2 && !RM) oT = setInterval(() => { if (document.hidden) return; o = (o + 1) % 3; paint(); }, 2400);
    };
    const upd = () => {
      raf = 0; const r = root.getBoundingClientRect(), span = r.height - pin.offsetHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (64 - r.top) / span)) : 0;
      set(p < .3 ? 0 : p < .66 ? 1 : 2);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  });
  /* ================= voice assistant v4 ================= */
  const azVis = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  // hero: listen to the request, think, then answer by voice while the card arrives
  $$('[data-loop="azhero"]').forEach(h => {
    if (RM) return;
    let s = 0, busy = false;
    const T = (ms, f) => setTimeout(f, ms);
    const cycle = () => {
      if (busy || document.hidden || !azVis(h)) return;
      busy = true; s = (s + 1) % 3;
      h.dataset.ph = 0; h.dataset.st = 'idle';
      const proactive = !h.querySelector('.rq[data-i="' + s + '"]');
      T(450, () => { h.dataset.s = s; h.dataset.st = proactive ? 'think' : 'listen'; });
      T(proactive ? 1100 : 2100, () => { h.dataset.st = 'think'; });
      T(proactive ? 1900 : 3100, () => { h.dataset.ph = 1; h.dataset.st = 'speak'; });
      T(proactive ? 6200 : 7400, () => { h.dataset.st = 'idle'; busy = false; });
    };
    setInterval(cycle, 8200);
  });
  $$('[data-loop="azmodes"]').forEach(r => {
    let held = false, i = 0;
    const seq = [['d', 'o'], ['p', 'o'], ['d', 's'], ['p', 's']];
    const btns = $$('button[data-k]', r);
    const sync = () => btns.forEach(b => {
      const k = b.dataset.k;
      b.setAttribute('aria-pressed', String(k === 'spec' ? r.dataset.spec === 'on' : r.dataset[k] === b.dataset.v));
    });
    btns.forEach(b => b.addEventListener('click', () => {
      held = true; const k = b.dataset.k;
      if (k === 'spec') r.dataset.spec = r.dataset.spec === 'on' ? 'off' : 'on'; else r.dataset[k] = b.dataset.v;
      sync();
    }));
    if (!RM) setInterval(() => {
      if (held || document.hidden || !azVis(r)) return;
      i = (i + 1) % seq.length; r.dataset.m = seq[i][0]; r.dataset.l = seq[i][1]; sync();
    }, 4200);
  });
  // about: personal photos fade one into the next
  $$('[data-loop="abph"]').forEach(r => {
    const im = $$('img', r); let i = 0;
    if (!RM && im.length > 1) setInterval(() => { if (document.hidden) return; im[i].classList.remove('on'); i = (i + 1) % im.length; im[i].classList.add('on'); }, 4200);
  });
  // control: three topics, one large screen
  $$('[data-loop="azctl"]').forEach(r => {
    const bs = $$('.az-ctl-l button', r); let i = 0, held = false;
    const set = v => { i = v; r.dataset.i = v; bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === v))); };
    bs.forEach((b, k) => b.addEventListener('click', () => { held = true; set(k); }));
    if (!RM) setInterval(() => { if (!held && !document.hidden && azVis(r)) set((i + 1) % bs.length); }, 4800);
  });
  // how a request becomes a screen: the steps play one after the other once the stage is in view
  $$('[data-loop="azhow"]').forEach(r => {
    const bs = $$('.az-hs button', r), dur = [2900, 3300, 3300, 4200, 3300, 4800];
    let i = 0, seen = false, t0 = 0;
    const set = v => {
      i = v; r.dataset.s = v; r.style.setProperty('--t', dur[v] + 'ms');
      bs.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === v)); b.classList.toggle('done', k < v); });
      t0 = performance.now();
    };
    bs.forEach((b, k) => b.addEventListener('click', () => { r.classList.add('held'); set(k); }));
    set(0);
    if (!RM) setInterval(() => {
      if (r.classList.contains('held') || document.hidden) return;
      if (!azVis(r)) { seen = false; return; }
      if (!seen) { seen = true; set(0); return; }
      if (performance.now() - t0 > dur[i]) set((i + 1) % bs.length);
    }, 120);
    else r.classList.add('held');
  });
  $$('[data-loop="azgen"]').forEach(r => {
    const bs = $$('.az-steps button', r); let i = 0, held = false;
    const set = v => { i = v; r.dataset.i = v; bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === v))); };
    bs.forEach((b, k) => b.addEventListener('click', () => { held = true; set(k); }));
    if (!RM) setInterval(() => { if (!held && !document.hidden && azVis(r)) set((i + 1) % bs.length); }, 3800);
  });
  /* ================= voice assistant v3 ================= */
  const ayVis = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  $$('[data-loop="ayhero"]').forEach(h => {
    if (RM) return;
    let s = 0;
    setInterval(() => {
      if (document.hidden || !ayVis(h)) return;
      s = (s + 1) % 3;
      h.dataset.ph = 0; h.dataset.s = s;
      setTimeout(() => { h.dataset.ph = 1; }, 1200);
    }, 6000);
  });
  const ayTabs = (root, key, attr, n, ms) => {
    const tabs = $$('[role="tab"]', root);
    let i = 0, held = false;
    const set = v => {
      i = v; root.dataset[key] = attr ? attr[v] : v;
      tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === v)));
    };
    tabs.forEach((b, k) => b.addEventListener('click', () => { held = true; set(k); }));
    if (!RM) setInterval(() => { if (!held && !document.hidden && ayVis(root)) set((i + 1) % n); }, ms);
  };
  $$('[data-loop="aymodes"]').forEach(r => ayTabs(r, 'm', ['d', 'p'], 2, 5000));
  $$('[data-loop="aydec"]').forEach(r => ayTabs(r, 'r', null, 3, 5500));

  /* ================= voice assistant v2 ================= */
  $$('[data-loop="vxhero"]').forEach(h => {
    if (RM) return;
    let c = 0;
    const step = () => {
      if (document.hidden) return;
      c = (c + 1) % 3;
      h.dataset.ph = 0; h.dataset.c = c;
      setTimeout(() => { h.dataset.ph = 1; }, 900);
      setTimeout(() => { h.dataset.ph = 2; }, 1800);
    };
    setInterval(step, 5200);
  });
  $$('[data-loop="vxpipe"]').forEach(root => {
    const tabs = $$('[role="tab"]', root), g = $('.vx-pg', root);
    let s = 0, held = false;
    const set = v => {
      s = v; root.dataset.s = v;
      tabs.forEach(b => b.setAttribute('aria-selected', String(+b.dataset.s === v)));
      g.classList.toggle('vx-run', false); void g.offsetWidth; g.classList.toggle('vx-run', true);
    };
    tabs.forEach(b => b.addEventListener('click', () => { held = true; set(+b.dataset.s); }));
    if (!RM) setInterval(() => {
      if (held || document.hidden) return;
      const r = root.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) set(1 - s);
    }, 6500);
  });

  /* ================= voice assistant ================= */
  const VA = {
    table: {
      ask: ['Find a table for two on my way', 'Encontra uma mesa para dois no caminho'], intent: ['book a table', 'reservar mesa'],
      src: ['places on the route', 'sítios na rota'], shapeD: ['one place card', 'um cartão de local'], shapeP: ['list with details', 'lista com detalhes'],
      say: ['Tasca do Largo is six minutes off your route. Book 20:30?', 'A Tasca do Largo fica a seis minutos da rota. Reservo às 20:30?'],
      eyebrow: ['On your route', 'Na sua rota'], title: ['Table for 2 at 20:30', 'Mesa para 2 às 20:30'], sub: ['Tasca do Largo · 6 min detour', 'Tasca do Largo · desvio de 6 min'],
      facts: [['Open on arrival', 'Aberto à chegada'], '4.6 ★', '€€'], cta: ['Book 20:30', 'Reservar 20:30'], money: false,
      list: [['Tasca do Largo', ['6 min · 4.6 ★', '6 min · 4,6 ★']], ['Casa Lima', ['9 min · 4.4 ★', '9 min · 4,4 ★']], ['O Pátio', ['12 min · 4.7 ★', '12 min · 4,7 ★']]],
      done: ['Table booked for 20:30', 'Mesa reservada para as 20:30'], doneSub: ['Added as a stop. The restaurant has your name.', 'Adicionada como paragem. O restaurante tem o seu nome.'],
      doneSay: ['Done. Booked for 20:30 and added as a stop.', 'Feito. Reservado para as 20:30 e adicionado como paragem.']
    },
    fuel: {
      ask: ['I need fuel', 'Preciso de combustível'], intent: ['find fuel', 'encontrar combustível'],
      src: ['fuel level and stations ahead', 'nível de combustível e bombas à frente'], shapeD: ['one station card', 'um cartão de bomba'], shapeP: ['list with prices', 'lista com preços'],
      say: ['You have 45 km left. The nearest station is 22 km ahead. Add a stop?', 'Tem 45 km de autonomia. A bomba mais próxima fica a 22 km. Adiciono a paragem?'],
      eyebrow: ['Low fuel · 45 km left', 'Pouco combustível · 45 km'], title: ['Nearest: 22 km', 'A mais próxima: 22 km'], sub: ['On your route · open 24h', 'Na rota · aberta 24h'],
      facts: ['1.79 €/L', ['No detour', 'Sem desvio'], ['Card or app', 'Cartão ou app']], cta: ['Add stop', 'Adicionar paragem'], money: false,
      list: [[['Station on route', 'Bomba na rota'], '22 km · 1.79 €/L'], [['Station by exit 4', 'Bomba na saída 4'], '27 km · 1.74 €/L'], [['City station', 'Bomba na cidade'], '31 km · 1.81 €/L']],
      done: ['Stop added', 'Paragem adicionada'], doneSub: ['22 km ahead. You arrive with about 20 km left.', 'A 22 km. Chega com cerca de 20 km de autonomia.'],
      doneSay: ['Added. It is 22 km ahead.', 'Adicionada. Fica a 22 km.']
    },
    hotel: {
      ask: ['Book a hotel for tonight', 'Reserva um hotel para hoje à noite'], intent: ['book a stay', 'reservar estadia'],
      src: ['hotels near the destination', 'hotéis perto do destino'], shapeD: ['one hotel card', 'um cartão de hotel'], shapeP: ['list with details', 'lista com detalhes'],
      say: ['Riverstone has a room tonight for 129 euros. Book and pay?', 'O Riverstone tem um quarto hoje por 129 euros. Reservo e pago?'],
      eyebrow: ['Near your destination', 'Perto do destino'], title: ['Riverstone · tonight', 'Riverstone · hoje'], sub: ['1 room · 2 guests · breakfast', '1 quarto · 2 pessoas · pequeno-almoço'],
      facts: ['129 €', ['Free cancel until 23:00', 'Cancelamento grátis até às 23:00'], '4.4 ★'], cta: ['Book and pay 129 €', 'Reservar e pagar 129 €'], money: true,
      list: [['Riverstone', '129 € · 4.4 ★'], ['Hotel Miradouro', '142 € · 4.6 ★'], ['Casa do Rio', '118 € · 4.1 ★']],
      done: ['Booked · Riverstone', 'Reservado · Riverstone'], doneSub: ['129 € paid · Visa •• 4411. Free to cancel until 23:00.', '129 € pagos · Visa •• 4411. Cancelamento grátis até às 23:00.'],
      doneSay: ['Booked and paid. The receipt is in your email.', 'Reservado e pago. O recibo está no seu email.']
    }
  };
  const S = {
    idle: ['Ask me anything', 'Pergunte o que quiser'], listening: ['Listening', 'A ouvir'], working: ['Working on it', 'A tratar disso'],
    waiting: ['Waiting for you', 'À sua espera'], close: ['Close', 'Fechar'], cancel: ['Cancel', 'Cancelar'],
    check: ['Check before paying', 'Confirme antes de pagar'], total: ['Total', 'Total'], pay: ['Pay with', 'Pagar com'], cancelT: ['Cancel', 'Cancelar'],
    free: ['Free until 23:00', 'Grátis até às 23:00'], bookPay: ['Book and pay', 'Reservar e pagar'],
    sayIt: ['Money moves, so say “Book and pay”.', 'Há pagamento, por isso diga “Reservar e pagar”.'], tapIt: ['Tap or say “Book and pay”.', 'Toque ou diga “Reservar e pagar”.'],
    hidden: ['Driving: the driver’s words stay off the screen', 'A conduzir: as palavras do condutor não aparecem no ecrã'],
    intent: ['Intent', 'Intenção'], shape: ['Answer shape', 'Formato da resposta'], data: ['Every value comes from real data', 'Cada valor vem de dados reais'],
    rules: ['Layout rules: 55 of 55 pass', 'Regras de layout: 55 de 55 passam'], speech: ['Spoken reply', 'Resposta falada'], words: ['words, limit', 'palavras, limite'],
    money: ['Money moves: the driver has to say the action itself', 'Há pagamento: o condutor tem de dizer a ação'],
    summary: ['Summary shown before paying (EU rule)', 'Resumo antes de pagar (regra da UE)'], confirmed: ['Said only after the partner confirmed', 'Só confirma depois de o parceiro confirmar'],
    driving: ['Driving', 'A conduzir'], parked: ['Parked', 'Estacionado']
  };
  const words = s => s.trim().split(/\s+/).length;

  $$('[data-sim="va"]').forEach(root => {
    const out = $('.va-out', root), stEl = $('.va-state', root), tx = $('.va-text', root), log = $('.va-log', root), tag = $('.va-tag', root);
    let mode = 'driving', run = 0, lastKey = null;
    const setSt = (st, label, text = '') => { root.dataset.st = st; stEl.textContent = label; tx.textContent = text; };
    const addLog = (t, info) => { const li = document.createElement('li'); if (info) li.className = 'i'; li.textContent = t; log.appendChild(li); };
    const idle = () => setSt('idle', T(S.idle));
    idle();

    const card = d => `<div class="g-card"><small>${T(d.eyebrow)}</small><b>${T(d.title)}</b><div class="g-sub">${T(d.sub)}</div><div class="g-facts">${d.facts.map(f => `<span>${T(f)}</span>`).join('')}</div><div class="g-acts"><button class="g-cta" data-act="go">${T(d.cta)}</button><button class="g-cta ghost" data-act="close">${T(S.close)}</button></div></div>`;
    const panel = d => `<div class="g-panel"><div class="g-list">${d.list.map((x, i) => `<button aria-pressed="${i === 0}"><b>${T(x[0])}</b><span>${T(x[1])}</span></button>`).join('')}</div>${card(d)}</div>`;

    async function done(d, id) {
      setSt('working', T(S.working));
      await sleep(700); if (id !== run) return;
      out.innerHTML = `<div class="g-card"><div class="g-ok"><i>✓</i><div><b>${T(d.done)}</b><div class="g-sub">${T(d.doneSub)}</div></div></div></div>`;
      setSt('responding', '', T(d.doneSay));
      addLog(T(S.confirmed));
      await sleep(2600); if (id === run) idle();
    }
    function confirm(d, id) {
      if (!d.money) return done(d, id);
      out.innerHTML = `<div class="g-card"><small>${T(S.check)}</small><b>${T(d.title)}</b><div class="g-lines"><div><span>${T(S.total)}</span><span>129 €</span></div><div><span>${T(S.pay)}</span><span>Visa •• 4411</span></div><div><span>${T(S.cancelT)}</span><span>${T(S.free)}</span></div></div><div class="g-acts"><button class="g-cta" data-act="pay">${T(S.bookPay)}</button><button class="g-cta ghost" data-act="close">${T(S.cancel)}</button></div></div>`;
      setSt('listening', T(S.waiting), mode === 'driving' ? T(S.sayIt) : T(S.tapIt));
      addLog(T(S.money), true); addLog(T(S.summary));
    }
    out.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.closest('.g-list')) { press(b.parentElement, b); return; }
      const d = VA[lastKey];
      if (b.dataset.act === 'go') confirm(d, run);
      if (b.dataset.act === 'pay') done(d, run);
      if (b.dataset.act === 'close') { run++; out.innerHTML = ''; idle(); }
    });

    async function go(key) {
      const id = ++run, d = VA[key]; lastKey = key;
      const alive = () => id === run;
      out.innerHTML = ''; log.innerHTML = '';
      setSt('listening', T(S.listening));
      if (mode === 'parked') {
        const a = T(d.ask);
        for (let i = 1; i <= a.length; i++) { if (!alive()) return; tx.textContent = '“' + a.slice(0, i); await sleep(24); }
        tx.textContent = '“' + a + '”'; await sleep(350);
      } else { addLog(T(S.hidden), true); await sleep(1100); }
      if (!alive()) return;
      setSt('working', T(S.working));
      const lim = mode === 'driving' ? 20 : 40;
      const steps = [`${T(S.intent)}: ${T(d.intent)}`, `${T(S.shape)}: ${T(mode === 'driving' ? d.shapeD : d.shapeP)}`, `${T(S.data)} (${T(d.src)})`, T(S.rules), `${T(S.speech)}: ${words(T(d.say))} ${T(S.words)} ${lim}`];
      for (const s of steps) { await sleep(430); if (!alive()) return; addLog(s); }
      await sleep(300); if (!alive()) return;
      out.innerHTML = mode === 'driving' ? card(d) : panel(d);
      setSt('responding', '', T(d.say));
      await sleep(3200); if (!alive()) return;
      if (d.money) setSt('idle', T(S.waiting), T(S.tapIt)); else idle();
    }

    $$('.va-ask', root).forEach(b => b.addEventListener('click', () => { press(b.parentElement, b); go(b.dataset.key); }));
    $$('[data-mode]', $('.va-ctrl', root)).forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode; root.dataset.mode = mode; tag.textContent = T(S[mode]); press(b.parentElement, b);
      run++; out.innerHTML = ''; log.innerHTML = ''; idle();
      $$('.va-ask', root).forEach(x => x.setAttribute('aria-pressed', false));
    }));
    $$('[data-acc]', root).forEach(b => b.addEventListener('click', () => { root.style.setProperty('--acc', b.dataset.acc); press(b.parentElement, b); }));
  });

  /* ================= media player ================= */
  const I = {
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zm6 0h4v14h-4z"/>',
    prev: '<path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/>', next: '<path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/>',
    shuffle: '<path d="M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.1-2 2.1H20v-5.5l-2 2z"/>',
    repeat: '<path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/>',
    back: '<path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="16" font-size="6.5" text-anchor="middle" font-family="Arial" font-weight="700">15</text>',
    fwd: '<path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16" font-size="6.5" text-anchor="middle" font-family="Arial" font-weight="700">30</text>',
    queue: '<path d="M3 6h13v2H3zm0 4h13v2H3zm0 4h9v2H3zm13 0v6l5-3z"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const MP = {
    music: { t: 'Evening Drive', s: ['Artist · Album', 'Artista · Álbum'], slots: ['shuffle', 'prev', 'P', 'next', 'repeat'], seek: 'full', hue: 0,
      note: ['<b>Music.</b> Five fixed control places, centred on the seek bar. Play never moves.', '<b>Música.</b> Cinco lugares fixos para controlos, centrados na barra. O play nunca muda de sítio.'] },
    podcast: { t: ['Ep. 42 · Designing for the road', 'Ep. 42 · Desenhar para a estrada'], s: ['Podcast name', 'Nome do podcast'], slots: ['1×', 'back', 'P', 'fwd', 'queue'], seek: 'full', hue: 120,
      note: ['<b>Podcast.</b> Back 15 and forward 30 replace previous and next. No shuffle.', '<b>Podcast.</b> Recuar 15 e avançar 30 substituem anterior e seguinte. Sem aleatório.'] },
    radio: { t: 'Radio 92.4', s: ['Morning show', 'Programa da manhã'], slots: ['', 'prev', 'P', 'next', ''], seek: 'live', hue: 200,
      note: ['<b>Live radio.</b> No seek bar and no queue. Previous and next change the station.', '<b>Rádio em direto.</b> Sem barra de progresso nem fila. Anterior e seguinte mudam de estação.'] },
    ad: { t: ['Advertisement', 'Publicidade'], s: ['Your show continues after this', 'O programa continua a seguir'], slots: ['', '', 'P', '', ''], seek: 'progress', hue: 40,
      note: ['<b>Advert.</b> Only play and pause. The bar shows progress and can’t be dragged.', '<b>Publicidade.</b> Só play e pausa. A barra mostra o progresso e não se arrasta.'] },
    noskip: { t: 'Live set', s: ['The source doesn’t allow skipping', 'A fonte não deixa saltar faixas'], slots: ['shuffle', 'prev-', 'P', 'next-', 'repeat'], seek: 'full', hue: 280,
      note: ['<b>No skip.</b> The skip buttons stay in place, disabled, so nothing shifts under the driver’s finger.', '<b>Sem saltar.</b> Os botões ficam no lugar, desativados, para nada mudar debaixo do dedo do condutor.'] },
    buffering: { t: 'Evening Drive', s: ['Artist · Album', 'Artista · Álbum'], slots: ['shuffle', 'prev', 'P', 'next', 'repeat'], seek: 'full', hue: 0, buf: true,
      note: ['<b>Buffering.</b> A ring turns around pause. A developer suggested it and I kept it.', '<b>A carregar.</b> Um anel gira à volta da pausa. Foi proposta de um developer e mantive-a.'] },
    error: { t: '', s: '', slots: ['', '', 'P', '', ''], seek: 'full', hue: 0, err: true,
      note: ['<b>Error.</b> The source app writes the message and the button. Serious errors take the full screen, small ones a snackbar.', '<b>Erro.</b> A app de origem escreve a mensagem e o botão. Erros graves ocupam o ecrã, os pequenos aparecem numa snackbar.'] }
  };
  $$('[data-sim="mp"]').forEach(root => {
    const art = $('.mp-art', root), ctrl = $('.mp-ctrl', root), note = $('.mp-note', root), row = $('.ctl-row', root);
    let state = 'music', playing = false;
    function render() {
      const d = MP[state];
      $('.mp-info b', root).textContent = T(d.t); $('.mp-info .sub', root).textContent = T(d.s);
      art.style.filter = `hue-rotate(${d.hue}deg)`;
      root.dataset.seek = d.seek; root.dataset.err = d.err ? 1 : 0;
      root.classList.toggle('playing', playing && !d.buf && !d.err);
      ctrl.innerHTML = d.slots.map(k => {
        if (k === 'P') return `<button class="slot play${d.buf ? ' buf' : ''}" aria-label="${playing ? 'Pause' : 'Play'}">${svg(playing || d.buf ? 'pause' : 'play')}</button>`;
        if (!k) return '<span class="slot empty"></span>';
        if (k === '1×') return '<button class="slot" aria-label="Speed">1×</button>';
        const dis = k.endsWith('-'), key = k.replace('-', '');
        return `<button class="slot${dis ? ' dis' : ''}" aria-label="${key}"${dis ? ' disabled' : ''}>${svg(key)}</button>`;
      }).join('');
      note.innerHTML = T(d.note);
    }
    ctrl.addEventListener('click', e => { if (e.target.closest('.play')) { playing = !playing; render(); } });
    $$('[data-st]', row).forEach(b => b.addEventListener('click', () => { state = b.dataset.st; press(b.parentElement, b); render(); }));
    $$('[data-size]', row).forEach(b => b.addEventListener('click', () => { root.dataset.size = b.dataset.size; press(b.parentElement, b); }));
    $('.mp-err button', root).addEventListener('click', () => { state = 'music'; const m = $('[data-st="music"]', row); press(m.parentElement, m); render(); });
    render();
  });
})();
