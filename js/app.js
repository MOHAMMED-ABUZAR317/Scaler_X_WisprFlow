/* ============================================================
   BolBill — app shell / UI
   One orchestrator (js/orchestrator.js) talks to five tool modules
   (js/tools.js). This file only renders and routes events.
   ============================================================ */

var App = (function () {
  'use strict';

  var S = {
    tab: 'home',
    lang: 'en',
    theme: 'light',
    cmd: '',
    listening: false,
    speechSupported: false,
    recog: null,
    modal: null,           // {type, id, ...}
    toastSeq: 0,
    search: { stock: '', cust: '', inv: '' },
    lowOnly: false,
    sort: { stock: { key: 'name', dir: 1 }, cust: { key: 'name', dir: 1 }, inv: { key: 'date', dir: -1 } },
    reportRange: 'today',
    installPrompt: null,
    focus: null,
    settleFor: null,
    lastSpoken: null
  };

  var EXAMPLES = {
    en: [
      'Ramesh bought 2 kg rice, 1 litre oil and 3 soaps. Make his bill, record 200 rupees UPI, put the rest on credit, update stock and send his receipt on WhatsApp',
      'Check what needs restocking and prepare orders for my suppliers',
      'How did my shop perform today?',
      'Remind customers with pending payments',
      'Add 20 kg rice to stock',
      "What is Ramesh's balance?",
      'How much sugar is left?',
      'Change oil price to 160',
      'Add expense 500 electricity'
    ],
    hi: [
      'रमेश ने 2 किलो चावल, 1 लीटर तेल और 3 साबुन खरीदे। बिल बनाओ, 200 रुपये UPI दर्ज करो, बाकी उधार लिखो और स्टॉक अपडेट करो',
      'देखो किसका स्टॉक खत्म हो रहा है और सप्लायर के लिए ऑर्डर तैयार करो',
      'आज दुकान का हिसाब बताओ',
      'जिन ग्राहकों का उधार बाकी है उन्हें रिमाइंडर भेजो',
      'स्टॉक में 20 किलो चावल जोड़ो',
      'रमेश का कितना बाकी है?',
      'चीनी कितनी बची है?',
      'तेल का दाम 160 कर दो',
      'खर्च 500 बिजली जोड़ो'
    ],
    te: [
      'రమేష్ 2 కిలో బియ్యం, 1 లీటర్ నూనె, 3 సబ్బులు కొన్నాడు. బిల్లు చేయండి, 200 రూపాయలు UPI నమోదు చేయండి, మిగిలినది అప్పు',
      'స్టాక్ తక్కువ ఉన్న వస్తువులు చూసి సరఫరాదారులకు ఆర్డర్లు సిద్ధం చేయండి',
      'ఈరోజు దుకాణం ఎలా జరిగింది?',
      'బాకీ ఉన్న కస్టమర్లకు రిమైండర్ పంపండి',
      'స్టాక్‌లో 20 కిలో బియ్యం జోడించండి',
      'రమేష్ బాకీ ఎంత?',
      'చక్కెర ఎంత మిగిలింది?',
      'నూనె ధర 160 చేయండి',
      'ఖర్చు 500 కరెంట్ జోడించండి'
    ]
  };

  function T(k, v) { return I18N.t(k, v, S.lang); }

  /** Swap a container's children safely (no innerHTML node-move errors). */
  function setHTML(el, html) {
    if (!el) return;
    try { if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    while (el.firstChild) el.removeChild(el.firstChild);
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    while (tmp.firstChild) el.appendChild(tmp.firstChild);
  }
  function db() { return DB.get(); }
  function esc(s) { return U.esc(s); }

  /* ------------------------------- boot ------------------------------- */
  function boot() {
    var d = DB.get();
    S.lang = d.shop.language || 'en';
    S.theme = d.shop.theme || 'light';
    applyTheme();
    setupVoice();
    Orchestrator.onChange(onMissionChange);
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      S.installPrompt = e;
      render();
    });
    window.addEventListener('appinstalled', function () { toast(T('btn.installed')); });
    render();
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.theme);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', S.theme === 'dark' ? '#0e1726' : '#14243d');
  }

  /* ------------------------------ voice ------------------------------ */
  function setupVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { S.speechSupported = false; return; }
    S.speechSupported = true;
    try {
      var r = new SR();
      r.lang = I18N.speechCode(S.lang);
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.continuous = false;
      r.onresult = function (ev) {
        var txt = ev.results[0][0].transcript;
        S.cmd = txt;
        S.listening = false;
        render();
        setTimeout(function () {
          var el = document.getElementById('cmdInput');
          if (el) el.focus();
        }, 40);
        toast(txt);
      };
      r.onerror = function (ev) {
        S.listening = false;
        render();
        toast(ev && ev.error === 'not-allowed' ? T('toast.micDenied') : T('toast.noMatch'), true);
      };
      r.onend = function () { S.listening = false; render(); };
      S.recog = r;
    } catch (e) { S.speechSupported = false; }
  }

  function startListening() {
    if (!S.speechSupported || !S.recog) {
      toast(T('toast.noSpeech'), true);
      var el = document.getElementById('cmdInput');
      if (el) el.focus();
      return;
    }
    try {
      S.recog.lang = I18N.speechCode(S.lang);
      S.recog.start();
      S.listening = true;
      render();
    } catch (e) {
      S.listening = false;
      toast(T('toast.noSpeech'), true);
      render();
    }
  }

  function speak(text) {
    if (!text) return;
    if (!('speechSynthesis' in window)) { toast(T('toast.noVoiceOut'), true); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = I18N.speechCode(S.lang);
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch (e) { toast(T('toast.noVoiceOut'), true); }
  }

  /* ------------------------------ toasts ------------------------------ */
  function toast(msg, bad) {
    var host = document.getElementById('toasts');
    if (!host) return;
    var id = 't' + (++S.toastSeq);
    var el = document.createElement('div');
    el.className = 'toast' + (bad ? ' bad' : '');
    el.id = id;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      var n = document.getElementById(id);
      if (n && n.parentNode) n.parentNode.removeChild(n);
    }, 3200);
  }

  function openLink(url) {
    try { window.open(url, '_blank', 'noopener'); } catch (e) { window.location.href = url; }
  }

  /* ------------------------------ helpers ------------------------------ */
  function badge(status) {
    var map = { done: 'ok', running: 'saffron', pending: '', approval: 'warn', rejected: 'bad', failed: 'bad', approved: 'ok' };
    var label = { done: 'st.done', running: 'st.running', pending: 'st.pending', approval: 'st.approval', rejected: 'st.rejected', failed: 'st.failed', approved: 'st.done' };
    return '<span class="badge ' + (map[status] || '') + '">' + T(label[status] || 'st.pending') + '</span>';
  }

  function todayKpis() {
    var today = U.todayISO();
    var r = Finance.report(today, today);
    return r;
  }

  function productName(pid) { var p = Stock.byId(pid); return p ? p.name : '—'; }

  /* ------------------------------- render ------------------------------- */
  function render() {
    var d = db();
    setHTML(document.getElementById('topbar'), topbarHTML());
    setHTML(document.getElementById('sidebar'), navHTML('side'));
    setHTML(document.getElementById('bottomnav'), navHTML('bottom'));
    var view = document.getElementById('view');
    var html = '';
    switch (S.tab) {
      case 'home': html = homeHTML(); break;
      case 'missions': html = missionsHTML(); break;
      case 'stock': html = stockHTML(); break;
      case 'customers': html = customersHTML(); break;
      case 'invoices': html = invoicesHTML(); break;
      case 'reports': html = reportsHTML(); break;
      case 'suppliers': html = suppliersHTML(); break;
      case 'settings': html = settingsHTML(); break;
      default: html = homeHTML();
    }
    setHTML(view, html);
    renderModal();
    var f = S.focus; S.focus = null;
    if (f) {
      var el = document.getElementById(f.id);
      if (el && el.focus) {
        el.focus();
        if (f.pos != null && el.setSelectionRange) { try { el.setSelectionRange(f.pos, f.pos); } catch (e) {} }
      }
    }
    void d;
  }

  function topbarHTML() {
    return '' +
      '<div class="brand">' +
        '<img class="brand-logo" src="./icons/icon-192.png" alt="" aria-hidden="true" width="48" height="48" />' +
        '<div style="min-width:0">' +
          '<div class="brand-name">BolBill</div>' +
          '<div class="brand-tag">' + esc(T('brand.tagline')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="topbar-spacer"></div>' +
      '<select class="langsel" data-act="lang" aria-label="' + esc(T('set.language')) + '">' +
        I18N.LANGS.map(function (l) {
          return '<option value="' + l.code + '"' + (l.code === S.lang ? ' selected' : '') + '>' + l.label + '</option>';
        }).join('') +
      '</select>' +
      '<button class="icon-btn" data-act="theme" title="' + esc(T('set.theme')) + '" aria-label="' + esc(T('set.theme')) + '">' +
        (S.theme === 'dark' ? '☀' : '☾') + '</button>' +
      '<button class="icon-btn" data-act="go" data-tab="settings" title="' + esc(T('set.title')) + '" aria-label="' + esc(T('set.title')) + '">⚙</button>';
  }

  function navHTML(kind) {
    var tabs = kind === 'bottom'
      ? [['home', '🏠', 'nav.home'], ['missions', '🗂', 'nav.missions'], ['stock', '📦', 'nav.stock'], ['customers', '👥', 'nav.customers'], ['reports', '📊', 'nav.reports']]
      : [['home', '🏠', 'nav.home'], ['missions', '🗂', 'nav.missions'], ['stock', '📦', 'nav.stock'], ['customers', '👥', 'nav.customers'], ['invoices', '🧾', 'nav.invoices'], ['reports', '📊', 'nav.reports'], ['suppliers', '🚚', 'nav.suppliers'], ['settings', '⚙', 'nav.settings']];
    return tabs.map(function (tb) {
      return '<button data-act="go" data-tab="' + tb[0] + '" class="' + (S.tab === tb[0] ? 'active' : '') + '">' +
        '<span class="ico">' + tb[1] + '</span><span>' + esc(T(tb[2])) + '</span></button>';
    }).join('');
  }

  /* -------------------------------- HOME -------------------------------- */
  function homeHTML() {
    var d = db();
    var r = todayKpis();
    var m = Orchestrator.mission();
    var latest = m || (d.missions[0] || null);
    var ctl = '<div class="card">' +
      '<div class="card-head"><h3>' + esc(T('home.command')) + '</h3></div>' +
      '<div class="cmdbar">' +
        '<input class="input" id="cmdInput" data-act="cmdinput" placeholder="' + esc(T('home.placeholder')) + '" value="' + esc(S.cmd) + '" autocomplete="off" />' +
        '<button class="btn btn-primary" data-act="run">' + esc(T('home.run')) + '</button>' +
      '</div>' +
      '<div class="small muted" style="margin-top:.45rem">' + esc(T('home.examples')) + '</div>' +
      '<div class="chips" style="margin-top:.35rem">' +
        EXAMPLES[S.lang].map(function (x, i) {
          return '<button class="chip" data-act="chip" data-i="' + i + '">' + esc(x.length > 46 ? x.slice(0, 44) + '…' : x) + '</button>';
        }).join('') +
      '</div>' +
    '</div>';

    var hero = '<div class="hero' + (S.listening ? ' is-listening' : '') + '">' +
      '<h1>' + esc(T('home.greet', { name: d.shop.owner })) + '</h1>' +
      '<p class="muted small" style="margin:.25rem 0 .5rem">' + esc(T('home.sub')) + '</p>' +
      '<div class="micwrap">' +
        '<div class="voice-stage">' +
          '<div class="voice-waves" aria-hidden="true">' +
            '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>' +
            '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>' +
          '</div>' +
          '<span class="voice-orbit" aria-hidden="true"></span>' +
          '<button class="mic' + (S.listening ? ' listening' : '') + '" data-act="mic" aria-label="' + esc(S.listening ? T('home.micStop') : T('home.mic')) + '">' +
            '<svg class="mic-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
              '<rect x="9" y="2" width="6" height="13" rx="3"></rect>' +
              '<path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"></path>' +
            '</svg>' +
          '</button>' +
        '</div>' +
        '<div class="mic-label">' + esc(S.listening ? T('home.listening') : T('home.mic')) + '</div>' +
      '</div>' +
      '<div class="row" style="justify-content:center;margin-top:.4rem">' +
        '<span class="hero-note">🔒 ' + esc(T('home.note')) + '</span>' +
        '<span class="hero-note">' + esc(S.speechSupported ? T('home.mic') : T('home.offline')) + '</span>' +
      '</div>' +
    '</div>';

    var kpis = '<div class="kpi-grid" style="margin-bottom:.8rem">' +
      kpi(T('rep.sales'), U.inr(r.sales), 'green big') +
      kpi(T('rep.bills'), String(r.count), '') +
      kpi(T('rep.pending'), U.inr(r.pendingCredit), 'saffron') +
      kpi(T('stock.title') + ' ⚠', String(r.lowStock.length), r.lowStock.length ? 'bad' : '') +
    '</div>';

    var quick = '<div class="card"><div class="row">' +
      '<button class="btn btn-sm" data-act="go" data-tab="invoices">🧾 ' + esc(T('nav.invoices')) + '</button>' +
      '<button class="btn btn-sm" data-act="go" data-tab="reports">📊 ' + esc(T('nav.reports')) + '</button>' +
      '<button class="btn btn-sm" data-act="go" data-tab="suppliers">🚚 ' + esc(T('nav.suppliers')) + '</button>' +
      '<button class="btn btn-sm" data-act="go" data-tab="settings">⚙ ' + esc(T('set.title')) + '</button>' +
    '</div></div>';

    var plan = '<div class="card" id="planPanel">' + planInner(latest) + '</div>';

    return '<div class="home-grid">' +
      '<div>' + hero + kpis + ctl + quick + '</div>' +
      '<div>' + plan + '</div>' +
    '</div>';
  }

  function kpi(k, v, cls) {
    return '<div class="kpi ' + (cls || '') + '"><div class="k">' + esc(k) + '</div><div class="v ' + (/big/.test(cls || '') ? 'big' : '') + '" title="' + esc(v) + '">' + esc(v) + '</div></div>';
  }

  /** The Mission Plan card body (shared by Home and Missions). */
  function planInner(m) {
    if (!m) {
      return '<div class="card-head"><h3>' + esc(T('home.plan')) + '</h3></div>' +
        '<p class="small muted">' + esc(T('home.planEmpty')) + '</p>';
    }
    var steps = (m.steps || []).map(function (s) { return stepHTML(m, s); }).join('');
    var head = '<div class="card-head">' +
      '<h3>' + esc(T('home.plan')) + '</h3>' +
      badge(m.status === 'awaiting-approval' ? 'approval' : (m.status === 'done' ? 'done' : 'running')) +
    '</div>' +
    '<div class="small muted" style="margin:-.3rem 0 .5rem;word-break:break-word">“' + esc(m.command) + '”</div>';

    // approval panel for the paused step
    var pending = (m.steps || []).filter(function (s) { return s.status === 'approval'; })[0];
    var approval = pending ? approvalHTML(m, pending) : '';

    // results
    var res = '';
    if (m.status === 'done' || m.status === 'cancelled') res = resultHTML(m);
    return head + steps + approval + res;
  }

  function stepHTML(m, s) {
    var cls = s.status === 'approved' ? 'done' : s.status;
    var icon = { pending: '○', running: '◐', done: '✓', approval: '!', rejected: '×', failed: '×', approved: '✓' }[s.status] || '○';
    var links = (s.links || []).map(function (l) {
      return '<a class="btn btn-sm" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
    }).join(' ');
    return '<div class="plan-step ' + cls + '">' +
      '<div class="step-dot">' + icon + '</div>' +
      '<div class="step-body">' +
        '<div class="step-title">' + esc(s.title) + (s.sensitive ? ' <span class="badge warn">' + esc(T('st.approval')) + '</span>' : '') + '</div>' +
        (s.detail ? '<div class="step-detail">' + esc(s.detail) + '</div>' : '') +
        (links ? '<div style="margin-top:.35rem" class="row tight">' + links + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  function approvalHTML(m, s) {
    var extra = '';
    // Mission B: editable purchase order quantities
    if (m.intent === 'restock' && (m.data.orders || []).length) {
      extra = (m.data.orders || []).map(function (o, oi) {
        return '<div style="margin-top:.5rem;border-top:1px dashed rgba(0,0,0,.15);padding-top:.4rem">' +
          '<div class="small" style="font-weight:700">' + esc(o.supplierName) + '</div>' +
          o.items.map(function (it, ii) {
            return '<div class="row tight" style="justify-content:space-between;margin:.2rem 0">' +
              '<span class="small" style="flex:1;min-width:0">' + esc(it.name) + ' <span class="muted tiny">(' + it.stock + ' ' + esc(it.unit) + ')</span></span>' +
              '<input class="input" style="width:78px;min-height:36px;padding:.2rem .4rem;text-align:right" type="number" min="0" step="1"' +
                ' data-act="poqty" data-i="' + oi + '" data-j="' + ii + '" value="' + it.qty + '" />' +
              '<span class="tiny muted" style="width:44px">' + esc(it.unit) + '</span>' +
            '</div>';
          }).join('') +
          '<div class="tiny muted" style="text-align:right">' + esc(T('sup.total')) + ': ' + U.inr(o.total) + '</div>' +
        '</div>';
      }).join('');
    }
    if (m.intent === 'reminders' && (m.data.drafts || []).length) {
      extra = m.data.drafts.map(function (x) {
        return '<div style="margin-top:.4rem;border-top:1px dashed rgba(0,0,0,.15);padding-top:.35rem">' +
          '<div class="small" style="font-weight:700">' + esc(x.name) + ' · ' + U.inr(x.credit) + '</div>' +
          '<div class="tiny" style="white-space:pre-wrap;color:var(--text)">' + esc(x.text) + '</div>' +
        '</div>';
      }).join('');
    }
    return '<div class="approve-box">' +
      '<div class="q">⚠ ' + esc(s.title) + '</div>' +
      '<div class="small" style="margin-bottom:.5rem">' + esc(T('home.note')) + '</div>' +
      extra +
      '<div class="row" style="margin-top:.55rem">' +
        '<button class="btn btn-green" data-act="approve" data-step="' + esc(s.id) + '">' + esc(T('btn.approve')) + '</button>' +
        '<button class="btn" data-act="editstep" data-step="' + esc(s.id) + '">' + esc(T('btn.edit')) + '</button>' +
        '<button class="btn btn-danger" data-act="reject" data-step="' + esc(s.id) + '">' + esc(T('btn.reject')) + '</button>' +
      '</div>' +
    '</div>';
  }

  function resultHTML(m) {
    var r = m.result || {};
    var out = '<div style="margin-top:.6rem;padding-top:.6rem;border-top:1px solid var(--line)">' +
      '<div class="small" style="font-weight:800;color:var(--ok)">' + esc(T('mis.result')) + '</div>' +
      '<div class="small" style="margin:.25rem 0 .5rem">' + esc(r.speech || '') + '</div>';
    if (r.invoiceId) {
      out += '<div class="row tight"><button class="btn btn-sm btn-navy" data-act="invoice" data-id="' + esc(r.invoiceId) + '">🧾 ' + esc(T('btn.receipt')) + '</button>';
      if (m.data && m.data.waLink) {
        out += '<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="' + esc(m.data.waLink) + '">💬 ' + esc(T('btn.whatsapp')) + '</a>';
      }
      out += '</div>';
    }
    if (m.intent === 'restock' && (m.data.orders || []).length) {
      out += '<div class="row tight" style="margin-top:.45rem">' +
        '<button class="btn btn-sm btn-navy" data-act="po" data-id="' + esc(m.id) + '">📄 ' + esc(T('sup.po')) + '</button>' +
        '</div>';
    }
    if (m.intent === 'reminders' && (m.data.sentLinks || []).length) {
      out += '<div class="row tight" style="margin-top:.45rem">' +
        m.data.sentLinks.map(function (l) { return '<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="' + esc(l.url) + '">' + esc(l.label) + '</a>'; }).join('') +
        '</div>';
    }
    if (r.report) out += reportBody(r.report);
    out += '<div class="row tight" style="margin-top:.5rem">' +
      '<button class="btn btn-sm" data-act="speak">🔊 ' + esc(T('btn.speak')) + '</button>' +
      (m.undo && m.undo.length && !m.undone ? '<button class="btn btn-sm btn-danger" data-act="undo" data-id="' + esc(m.id) + '">↩ ' + esc(T('btn.undo')) + '</button>' : '') +
      '</div>';
    out += '</div>';
    return out;
  }

  /* ------------------------------ MISSIONS ------------------------------ */
  function missionsHTML() {
    var d = db();
    var m = Orchestrator.mission();
    var hist = d.missions.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    return '<h1 style="margin-bottom:.6rem">' + esc(T('mis.title')) + '</h1>' +
      '<div class="card">' + planInner(m) + '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('mis.history')) + '</h3><span class="badge">' + hist.length + '</span></div>' +
        (hist.length ? hist.map(historyRow).join('') : '<p class="small muted">' + esc(T('mis.empty')) + '</p>') +
      '</div>';
  }

  function historyRow(m) {
    var doneCount = (m.steps || []).filter(function (s) { return s.status === 'done'; }).length;
    return '<div class="list-item" style="align-items:flex-start">' +
      '<div class="avatar">' + (m.undone ? '↩' : '✓') + '</div>' +
      '<div style="flex:1;min-width:0">' +
        '<div class="small" style="font-weight:700;word-break:break-word">' + esc(m.command) + '</div>' +
        '<div class="tiny muted">' + U.fmtDate(m.createdAt) + ' · ' + U.fmtTime(m.createdAt) + ' · ' + doneCount + '/' + (m.steps || []).length + ' ' + esc(T('mis.steps')) +
        (m.undone ? ' · <span class="badge bad">' + esc(T('btn.undone')) + '</span>' : '') + '</div>' +
        (m.result && m.result.speech ? '<div class="tiny" style="margin-top:.2rem">' + esc(m.result.speech) + '</div>' : '') +
      '</div>' +
      '<div class="row tight">' +
        (m.result && m.result.invoiceId ? '<button class="btn btn-sm" data-act="invoice" data-id="' + esc(m.result.invoiceId) + '">🧾</button>' : '') +
        (m.undo && m.undo.length && !m.undone ? '<button class="btn btn-sm btn-danger" data-act="undo" data-id="' + esc(m.id) + '">↩</button>' : '') +
      '</div>' +
    '</div>';
  }

  /* -------------------------------- STOCK -------------------------------- */
  function stockHTML() {
    var q = S.search.stock.toLowerCase();
    var rows = Stock.all().filter(function (p) {
      if (S.lowOnly && p.stock > p.reorder) return false;
      if (!q) return true;
      return p.name.toLowerCase().indexOf(q) >= 0 ||
        (p.aliases || []).join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var sk = S.sort.stock;
    rows.sort(function (a, b) {
      var x = a[sk.key], y = b[sk.key];
      if (typeof x === 'string') return x.localeCompare(y) * sk.dir;
      return (x - y) * sk.dir;
    });
    var low = Stock.low().length;

    return '<div class="row" style="justify-content:space-between;margin-bottom:.6rem">' +
        '<h1>' + esc(T('stock.title')) + '</h1>' +
        '<button class="btn btn-primary btn-sm" data-act="newitem">+ ' + esc(T('stock.addItem')) + '</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="search" style="margin-bottom:.5rem"><input class="input" id="stockSearch" data-act="search" data-scope="stock" placeholder="' + esc(T('stock.searchPh')) + '" value="' + esc(S.search.stock) + '" /></div>' +
        '<div class="row" style="margin-bottom:.5rem">' +
          '<label class="row" style="gap:.35rem;font-size:.85rem"><input type="checkbox" data-act="lowonly" ' + (S.lowOnly ? 'checked' : '') + ' style="width:20px;height:20px" /> ' + esc(T('stock.lowOnly')) + '</label>' +
          '<div class="spacer"></div>' +
          '<span class="badge ' + (low ? 'bad' : 'ok') + '">' + esc(T('stock.lowCount', { n: low })) + '</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr>' +
          th('stock.item', 'name', 'stock') + th('stock.qty', 'stock', 'stock') +
          th('stock.reorder', 'reorder', 'stock') + th('stock.price', 'price', 'stock') +
          th('stock.lastBuy', 'lastPurchase', 'stock') + '<th>' + esc(T('stock.supplier')) + '</th><th></th>' +
        '</tr></thead><tbody>' +
        (rows.length ? rows.map(function (p) {
          var sup = Supplier.byId(p.supplierId);
          return '<tr>' +
            '<td class="wrap"><strong>' + esc(p.name) + '</strong><div class="tiny muted">' + esc((p.aliases || []).slice(0, 3).join(', ')) + '</div></td>' +
            '<td class="num">' + U.num(p.stock) + ' ' + esc(p.unit) + ' ' + (p.stock <= p.reorder ? '<span class="badge bad">' + esc(T('st.low')) + '</span>' : '') + '</td>' +
            '<td class="num">' + U.num(p.reorder) + '</td>' +
            '<td class="num">' + U.inr(p.price) + '</td>' +
            '<td class="num">' + U.inr(p.lastPurchase) + '</td>' +
            '<td class="wrap">' + esc(sup ? sup.name : '—') + '</td>' +
            '<td><button class="btn btn-sm" data-act="edititem" data-id="' + esc(p.id) + '">' + esc(T('btn.edit')) + '</button></td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="tbl-empty">' + esc(T('stock.searchPh')) + '</td></tr>') +
        '</tbody></table></div>' +
        '<div class="tiny muted" style="margin-top:.4rem">' + esc(T('stock.value')) + ': <strong>' + U.inr(Stock.value()) + '</strong></div>' +
      '</div>';
  }

  function th(key, sortKey, scope) {
    var sk = S.sort[scope];
    var arrow = sk.key === sortKey ? (sk.dir === 1 ? ' ▲' : ' ▼') : '';
    return '<th data-act="sort" data-scope="' + scope + '" data-key="' + sortKey + '">' + esc(T(key)) + arrow + '</th>';
  }

  /* ------------------------------ CUSTOMERS ------------------------------ */
  function customersHTML() {
    var q = S.search.cust.toLowerCase();
    var list = Customer.all().filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) >= 0 || (c.phone || '').indexOf(q) >= 0;
    });
    var sk = S.sort.cust;
    list.sort(function (a, b) {
      var x = a[sk.key], y = b[sk.key];
      if (typeof x === 'string') return x.localeCompare(y) * sk.dir;
      return ((x || 0) - (y || 0)) * sk.dir;
    });
    return '<div class="row" style="justify-content:space-between;margin-bottom:.6rem">' +
        '<h1>' + esc(T('cust.title')) + '</h1>' +
        '<button class="btn btn-primary btn-sm" data-act="newcust">+ ' + esc(T('cust.add')) + '</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="row" style="justify-content:space-between;margin-bottom:.5rem">' +
          '<div class="search" style="flex:1"><input class="input" id="custSearch" data-act="search" data-scope="cust" placeholder="' + esc(T('cust.searchPh')) + '" value="' + esc(S.search.cust) + '" /></div>' +
        '</div>' +
        '<div class="kpi saffron" style="margin-bottom:.6rem"><div class="k">' + esc(T('cust.totalPending')) + '</div><div class="v">' + U.inr(Customer.totalCredit()) + '</div></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr>' +
          th('cust.name', 'name', 'cust') + '<th>' + esc(T('cust.phone')) + '</th>' +
          th('cust.credit', 'credit', 'cust') + '<th></th>' +
        '</tr></thead><tbody>' +
        list.map(function (c) {
          return '<tr>' +
            '<td class="wrap"><div class="row" style="gap:.45rem"><span class="avatar" style="width:30px;height:30px;flex:0 0 30px;font-size:.76rem">' + esc(c.name.slice(0, 1)) + '</span><strong>' + esc(c.name) + '</strong></div></td>' +
            '<td>' + esc(c.phone) + '</td>' +
            '<td class="num">' + (c.credit > 0 ? '<span style="color:var(--saffron-dark);font-weight:800">' + U.inr(c.credit) + '</span>' : U.inr(0)) + '</td>' +
            '<td class="row tight">' +
              '<button class="btn btn-sm" data-act="ledger" data-id="' + esc(c.id) + '">' + esc(T('cust.ledger')) + '</button>' +
              '<button class="btn btn-sm" data-act="settle" data-id="' + esc(c.id) + '">₹</button>' +
              '<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="' + esc(U.waLink(c.phone, Orchestrator.reminderText(c, c.lang || S.lang))) + '">💬</a>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</div>';
  }

  /* ------------------------------- INVOICES ------------------------------- */
  function invoicesHTML() {
    var q = S.search.inv.toLowerCase();
    var list = Cashier.list().filter(function (i) {
      return !q || i.no.toLowerCase().indexOf(q) >= 0 || (i.customerName || '').toLowerCase().indexOf(q) >= 0;
    });
    var sk = S.sort.inv;
    list.sort(function (a, b) {
      var x = sk.key === 'date' ? new Date(a.date).getTime() : a[sk.key];
      var y = sk.key === 'date' ? new Date(b.date).getTime() : b[sk.key];
      return (x - y) * sk.dir;
    });
    return '<h1 style="margin-bottom:.6rem">' + esc(T('inv.title')) + '</h1>' +
      '<div class="card">' +
        '<div class="search" style="margin-bottom:.5rem"><input class="input" id="invSearch" data-act="search" data-scope="inv" placeholder="' + esc(T('inv.searchPh')) + '" value="' + esc(S.search.inv) + '" /></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr>' +
          th('inv.no', 'no', 'inv') + th('inv.date', 'date', 'inv') + th('inv.customer', 'customerName', 'inv') +
          th('inv.total', 'total', 'inv') + th('inv.paid', 'paid', 'inv') + th('inv.balance', 'balance', 'inv') + '<th></th>' +
        '</tr></thead><tbody>' +
        list.slice(0, 60).map(function (i) {
          return '<tr>' +
            '<td><strong>' + esc(i.no) + '</strong></td>' +
            '<td>' + U.fmtDate(i.date) + '<div class="tiny muted">' + U.fmtTime(i.date) + '</div></td>' +
            '<td>' + esc(i.customerName) + '</td>' +
            '<td class="num">' + U.inr(i.total) + '</td>' +
            '<td class="num">' + U.inr(i.paid) + '</td>' +
            '<td class="num">' + (i.balance > 0 ? '<span style="color:var(--saffron-dark);font-weight:800">' + U.inr(i.balance) + '</span>' : '—') + '</td>' +
            '<td><button class="btn btn-sm" data-act="invoice" data-id="' + esc(i.id) + '">' + esc(T('btn.view')) + '</button></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</div>';
  }

  /* -------------------------------- REPORTS -------------------------------- */
  function reportsHTML() {
    var from = S.reportRange === 'week' ? Orchestrator.weekFrom() : U.todayISO();
    var r = Finance.report(from, U.todayISO());
    var acts = Finance.todayActions();
    return '<h1 style="margin-bottom:.6rem">' + esc(T('rep.title')) + '</h1>' +
      '<div class="row" style="margin-bottom:.6rem">' +
        '<button class="btn btn-sm ' + (S.reportRange === 'today' ? 'btn-primary' : '') + '" data-act="range" data-r="today">' + esc(T('rep.today')) + '</button>' +
        '<button class="btn btn-sm ' + (S.reportRange === 'week' ? 'btn-primary' : '') + '" data-act="range" data-r="week">' + esc(T('rep.week')) + '</button>' +
        '<div class="spacer"></div>' +
        '<button class="btn btn-sm" data-act="mission" data-intent="report">' + esc(T('btn.speak')) + '</button>' +
      '</div>' +
      reportBody(r) +
      '<div class="card"><div class="card-head"><h3>' + esc(T('rep.actions')) + '</h3><span class="badge">' + acts.length + '</span></div>' +
        (acts.length ? acts.map(function (m) {
          return '<div class="list-item"><div class="avatar">✓</div><div style="flex:1;min-width:0"><div class="small">' + esc(m.command) + '</div><div class="tiny muted">' + U.fmtTime(m.createdAt) + '</div></div></div>';
        }).join('') : '<p class="small muted">' + esc(T('mis.empty')) + '</p>') +
      '</div>';
  }

  function reportBody(r) {
    var days = Object.keys(r.byDay).sort();
    var max = Math.max.apply(null, days.map(function (d) { return r.byDay[d]; }).concat([1]));
    var chart = days.length ? '<div class="chart">' + days.map(function (d) {
      var h = Math.round((r.byDay[d] / max) * 100);
      return '<div class="col"><div class="bar" style="height:' + Math.max(3, h) + '%" title="' + U.inr(r.byDay[d]) + '"></div><div class="lbl">' + esc(U.shortDate(d)) + '</div></div>';
    }).join('') + '</div>' : '<p class="small muted">' + esc(T('rep.noData')) + '</p>';

    return '<div class="card">' +
      '<div class="kpi-grid" style="margin-bottom:.5rem">' +
        kpi(T('rep.sales'), U.inr(r.sales), 'green big') +
        kpi(T('rep.bills'), String(r.count), '') +
        kpi(T('rep.profit'), U.inr(r.profit), r.profit >= 0 ? 'green' : 'bad') +
        kpi(T('rep.expenses'), U.inr(r.expenses), 'bad') +
      '</div>' +
      '<div class="kpi-grid">' +
        kpi(T('rep.cash'), U.inr(r.cash), '') +
        kpi(T('rep.upi'), U.inr(r.upi), '') +
        kpi(T('rep.credit'), U.inr(r.credit), 'saffron') +
        kpi(T('rep.pending'), U.inr(r.pendingCredit), 'saffron') +
      '</div>' +
      '<div class="tiny muted" style="margin-top:.4rem">' + esc(T('rep.profitNote')) + '</div>' +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + esc(T('rep.chart')) + '</h3></div>' + chart + '</div>' +
    '<div class="card"><div class="card-head"><h3>' + esc(T('rep.top')) + '</h3></div>' +
      (r.top.length ? r.top.map(function (t, i) {
        var pct = Math.round((t.revenue / (r.top[0].revenue || 1)) * 100);
        return '<div class="bar-row" style="grid-template-columns:1fr auto;margin-bottom:.3rem">' +
            '<div style="min-width:0"><div class="small" style="font-weight:650">' + (i + 1) + '. ' + esc(t.name) + '</div>' +
            '<div class="bar-track" style="margin-top:.2rem"><div class="bar-fill green" style="width:' + pct + '%"></div></div></div>' +
            '<div class="small nowrap" style="text-align:right"><strong>' + U.inr(t.revenue) + '</strong><div class="tiny muted">' + U.num(t.qty) + ' ' + esc(t.unit) + '</div></div>' +
          '</div>';
      }).join('') : '<p class="small muted">' + esc(T('rep.noData')) + '</p>') +
    '</div>' +
    '<div class="card"><div class="card-head"><h3>' + esc(T('rep.lowStock')) + '</h3><span class="badge bad">' + r.lowStock.length + '</span></div>' +
      (r.lowStock.length ? r.lowStock.map(function (p) {
        return '<div class="list-item"><span class="avatar" style="background:var(--bad-bg);color:var(--bad)">!</span>' +
          '<div style="flex:1"><div class="small" style="font-weight:650">' + esc(p.name) + '</div>' +
          '<div class="tiny muted">' + U.num(p.stock) + ' ' + esc(p.unit) + ' · ' + esc(T('stock.reorder')) + ' ' + U.num(p.reorder) + '</div></div>' +
          '<button class="btn btn-sm" data-act="mission" data-intent="restock">' + esc(T('btn.order')) + '</button></div>';
      }).join('') : '<p class="small muted">' + esc(T('st.ok')) + '</p>') +
    '</div>';
  }

  /* ------------------------------- SUPPLIERS ------------------------------- */
  function suppliersHTML() {
    var sups = Supplier.all();
    var orders = Supplier.draftOrders();
    return '<h1 style="margin-bottom:.6rem">' + esc(T('sup.title')) + '</h1>' +
      (orders.length ? '<div class="card"><div class="card-head"><h3>' + esc(T('sup.poItems')) + '</h3>' +
        '<button class="btn btn-sm btn-primary" data-act="mission" data-intent="restock">' + esc(T('home.run')) + '</button></div>' +
        '<p class="small muted">' + esc(T('res.restock', { count: Stock.low().length, suppliers: orders.length })) + '</p></div>' : '') +
      sups.map(function (s) {
        var items = db().products.filter(function (p) { return p.supplierId === s.id; });
        var o = orders.filter(function (x) { return x.supplierId === s.id; })[0];
        return '<div class="card">' +
          '<div class="card-head"><h3>' + esc(s.name) + '</h3>' +
            '<a class="btn btn-sm" href="' + esc(U.telLink(s.phone)) + '">📞 ' + esc(T('btn.call')) + '</a></div>' +
          '<div class="small muted">' + esc(T('cust.phone')) + ': ' + esc(s.phone) + '</div>' +
          '<div class="small" style="margin-top:.35rem"><strong>' + esc(T('sup.products')) + ':</strong> ' + esc(items.map(function (p) { return p.name; }).join(', ')) + '</div>' +
          '<div class="table-wrap" style="margin-top:.4rem"><table class="tbl"><thead><tr><th>' + esc(T('stock.item')) + '</th><th class="num">' + esc(T('sup.rates')) + '</th><th class="num">' + esc(T('stock.qty')) + '</th></tr></thead><tbody>' +
            items.map(function (p) {
              return '<tr><td>' + esc(p.name) + '</td><td class="num">' + U.inr(p.lastPurchase) + '</td>' +
                '<td class="num">' + U.num(p.stock) + ' ' + (p.stock <= p.reorder ? '<span class="badge bad">' + esc(T('st.low')) + '</span>' : '') + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
          (o ? '<div class="row" style="margin-top:.45rem"><span class="badge warn">' + o.items.length + ' ' + esc(T('inv.items')) + '</span>' +
            '<span class="badge info">' + U.inr(o.total) + '</span></div>' : '') +
        '</div>';
      }).join('');
  }

  /* -------------------------------- SETTINGS -------------------------------- */
  function settingsHTML() {
    var d = db();
    return '<h1 style="margin-bottom:.6rem">' + esc(T('set.title')) + '</h1>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('set.shop')) + '</h3></div>' +
        '<label class="field"><span>' + esc(T('set.shopName')) + '</span><input class="input" id="setName" value="' + esc(d.shop.name) + '" /></label>' +
        '<label class="field"><span>' + esc(T('set.owner')) + '</span><input class="input" id="setOwner" value="' + esc(d.shop.owner) + '" /></label>' +
        '<label class="field"><span>' + esc(T('set.gstin')) + '</span><input class="input" id="setGstin" value="' + esc(d.shop.gstin) + '" /></label>' +
        '<label class="field"><span>' + esc(T('set.phone')) + '</span><input class="input" id="setPhone" value="' + esc(d.shop.phone) + '" /></label>' +
        '<label class="field"><span>' + esc(T('set.address')) + '</span><input class="input" id="setAddr" value="' + esc(d.shop.address) + '" /></label>' +
        '<button class="btn btn-primary btn-block" data-act="saveshop">' + esc(T('btn.save')) + '</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('set.language')) + '</h3></div>' +
        '<div class="row">' + I18N.LANGS.map(function (l) {
          return '<button class="btn btn-sm ' + (S.lang === l.code ? 'btn-primary' : '') + '" data-act="setlang" data-code="' + l.code + '">' + l.label + '</button>';
        }).join('') + '</div>' +
        '<div class="card-head" style="margin-top:.8rem"><h3>' + esc(T('set.theme')) + '</h3></div>' +
        '<div class="row">' +
          '<button class="btn btn-sm ' + (S.theme === 'light' ? 'btn-primary' : '') + '" data-act="settheme" data-theme="light">☀ ' + esc(T('set.light')) + '</button>' +
          '<button class="btn btn-sm ' + (S.theme === 'dark' ? 'btn-primary' : '') + '" data-act="settheme" data-theme="dark">☾ ' + esc(T('set.dark')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('set.install')) + '</h3></div>' +
        '<p class="small muted">' + esc(T('set.installHint')) + '</p>' +
        '<button class="btn btn-navy btn-block" data-act="install">' + esc(T('btn.install')) + '</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('set.about')) + '</h3></div>' +
        '<p class="small">' + esc(T('brand.pitch')) + '</p>' +
        '<p class="tiny muted">' + esc(T('set.dataLocal')) + '</p>' +
        '<div class="row" style="margin-top:.5rem">' +
          '<span class="badge">' + db().products.length + ' ' + esc(T('stock.item')) + '</span>' +
          '<span class="badge">' + db().invoices.length + ' ' + esc(T('inv.title')) + '</span>' +
          '<span class="badge">' + db().missions.length + ' ' + esc(T('nav.missions')) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><h3>' + esc(T('btn.reset')) + '</h3></div>' +
        '<p class="small muted">' + esc(T('set.resetHint')) + '</p>' +
        '<button class="btn btn-danger btn-block" data-act="reset">' + esc(T('btn.reset')) + '</button>' +
      '</div>';
  }

  /* -------------------------------- MODALS -------------------------------- */
  function renderModal() {
    var root = document.getElementById('modalRoot');
    if (!S.modal) { while (root.firstChild) root.removeChild(root.firstChild); return; }
    var inner = '';
    if (S.modal.type === 'invoice') inner = invoiceModal(S.modal.id);
    else if (S.modal.type === 'ledger') inner = ledgerModal(S.modal.id);
    else if (S.modal.type === 'item') inner = itemModal(S.modal.id);
    else if (S.modal.type === 'cust') inner = custModal(S.modal.id);
    else if (S.modal.type === 'settle') inner = settleModal(S.modal.id);
    else if (S.modal.type === 'po') inner = poModal(S.modal.id);
    else if (S.modal.type === 'reset') inner = confirmModal();
    setHTML(root, '<div class="modal-back" data-act="closebg"><div class="modal" data-stop="1">' + inner + '</div></div>');
  }

  function modalHead(title) {
    return '<div class="modal-head"><h3>' + esc(title) + '</h3>' +
      '<button class="icon-btn" data-act="close" aria-label="' + esc(T('btn.close')) + '">✕</button></div>';
  }

  function invoiceModal(id) {
    var inv = Cashier.byId(id);
    if (!inv) return modalHead(T('inv.title')) + '<p class="small">—</p>';
    var d = db();
    return modalHead(T('inv.title') + ' ' + inv.no) +
      '<div id="printArea">' + invoiceSheet(inv, d) + '</div>' +
      '<div class="row" style="margin-top:.6rem">' +
        '<button class="btn btn-primary" data-act="print">🖨 ' + esc(T('btn.print')) + '</button>' +
        (inv.customerPhone ? '<a class="btn btn-green" target="_blank" rel="noopener" href="' + esc(U.waLink(inv.customerPhone, Cashier.receiptText(inv))) + '">💬 ' + esc(T('inv.share')) + '</a>' : '') +
        '<button class="btn" data-act="close">' + esc(T('btn.close')) + '</button>' +
      '</div>';
  }

  function invoiceSheet(inv, d) {
    return '<div class="invoice-sheet">' +
      '<div class="is-head">' +
        '<div class="is-shop">' + esc(d.shop.name) + '</div>' +
        '<div class="tiny">' + esc(d.shop.address) + '</div>' +
        '<div class="tiny">' + esc(T('inv.gstin')) + ': ' + esc(d.shop.gstin) + ' · ' + esc(d.shop.phone) + '</div>' +
        '<div style="margin-top:.3rem;font-weight:800;letter-spacing:.06em">GST INVOICE</div>' +
      '</div>' +
      '<div class="row" style="justify-content:space-between;font-size:.78rem">' +
        '<div><strong>' + esc(inv.no) + '</strong><div class="tiny">' + U.fmtDate(inv.date) + ' ' + U.fmtTime(inv.date) + '</div></div>' +
        '<div style="text-align:right"><strong>' + esc(inv.customerName) + '</strong><div class="tiny">' + esc(inv.customerPhone || '') + '</div></div>' +
      '</div>' +
      '<table style="margin-top:.4rem"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">GST</th><th class="num">Amount</th></tr></thead><tbody>' +
      inv.items.map(function (x) {
        return '<tr><td>' + esc(x.name) + '</td><td class="num">' + U.num(x.qty) + ' ' + esc(x.unit) + '</td>' +
          '<td class="num">' + U.inr(x.price) + '</td><td class="num">' + x.gstRate + '%<div class="tiny">' + U.inr(x.gst) + '</div></td>' +
          '<td class="num">' + U.inr(x.total) + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<table style="margin-top:.3rem">' +
        '<tr><td>' + esc(T('inv.subtotal')) + '</td><td class="num">' + U.inr(inv.taxable) + '</td></tr>' +
        inv.gstRates.map(function (g) {
          return '<tr><td class="tiny">GST ' + g.rate + '% (CGST ' + (g.rate / 2) + '% + SGST ' + (g.rate / 2) + '%)</td><td class="num">' + U.inr(g.gst) + '</td></tr>';
        }).join('') +
        '<tr><td class="is-total">' + esc(T('inv.total')) + '</td><td class="num is-total">' + U.inr(inv.total) + '</td></tr>' +
        '<tr><td>' + esc(T('rep.cash')) + '</td><td class="num">' + U.inr(inv.payments.cash) + '</td></tr>' +
        '<tr><td>' + esc(T('rep.upi')) + '</td><td class="num">' + U.inr(inv.payments.upi) + '</td></tr>' +
        (inv.payments.credit > 0 ? '<tr><td>' + esc(T('rep.credit')) + '</td><td class="num">' + U.inr(inv.payments.credit) + '</td></tr>' : '') +
        '<tr><td><strong>' + esc(T('inv.balance')) + '</strong></td><td class="num"><strong>' + U.inr(inv.balance) + '</strong></td></tr>' +
      '</table>' +
      '<div class="tiny center" style="margin-top:.5rem;color:#666">Thank you! Bol do, bill ho gaya.</div>' +
    '</div>';
  }

  function ledgerModal(id) {
    var c = Customer.byId(id);
    if (!c) return modalHead(T('cust.ledger')) + '<p>—</p>';
    var rows = Customer.ledger(id);
    var invs = Cashier.list().filter(function (i) { return i.customerId === id; });
    return modalHead(T('cust.ledger') + ' · ' + c.name) +
      '<div class="kpi saffron" style="margin-bottom:.5rem"><div class="k">' + esc(T('cust.credit')) + '</div><div class="v">' + U.inr(c.credit) + '</div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>' + esc(T('inv.date')) + '</th><th>' + esc(T('inv.title')) + '</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        return '<tr><td>' + U.fmtDate(r.date) + '</td><td>' + esc(r.type) + '</td>' +
          '<td class="num">' + (r.debit ? U.inr(r.debit) : '') + '</td><td class="num">' + (r.credit ? U.inr(r.credit) : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="4" class="tbl-empty">' + esc(T('cust.noCredit')) + '</td></tr>') +
      '</tbody></table></div>' +
      '<div class="row" style="margin-top:.5rem">' +
        '<button class="btn btn-sm" data-act="settle" data-id="' + esc(c.id) + '">₹ ' + esc(T('cust.settle')) + '</button>' +
        '<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="' + esc(U.waLink(c.phone, Orchestrator.reminderText(c, c.lang || S.lang))) + '">💬 ' + esc(T('cust.remind')) + '</a>' +
        '<button class="btn btn-sm" data-act="close">' + esc(T('btn.close')) + '</button>' +
      '</div>' +
      '<div class="tiny muted" style="margin-top:.4rem">' + invs.length + ' ' + esc(T('inv.title')) + '</div>';
  }

  function itemModal(id) {
    var p = id ? Stock.byId(id) : null;
    return modalHead(p ? T('stock.editItem') : T('stock.addItem')) +
      '<label class="field"><span>' + esc(T('stock.name')) + '</span><input class="input" id="fName" value="' + esc(p ? p.name : '') + '" /></label>' +
      '<label class="field"><span>' + esc(T('stock.aliases')) + '</span><input class="input" id="fAlias" value="' + esc(p ? (p.aliases || []).join(', ') : '') + '" /></label>' +
      '<div class="row">' +
        '<label class="field" style="flex:1"><span>' + esc(T('stock.unit')) + '</span><input class="input" id="fUnit" value="' + esc(p ? p.unit : 'piece') + '" /></label>' +
        '<label class="field" style="flex:1"><span>' + esc(T('stock.price')) + '</span><input class="input" id="fPrice" type="number" step="0.5" value="' + (p ? p.price : 0) + '" /></label>' +
      '</div>' +
      '<div class="row">' +
        '<label class="field" style="flex:1"><span>' + esc(T('stock.qty')) + '</span><input class="input" id="fStock" type="number" step="0.5" value="' + (p ? p.stock : 0) + '" /></label>' +
        '<label class="field" style="flex:1"><span>' + esc(T('stock.reorder')) + '</span><input class="input" id="fReorder" type="number" step="1" value="' + (p ? p.reorder : 5) + '" /></label>' +
      '</div>' +
      '<div class="row">' +
        '<label class="field" style="flex:1"><span>' + esc(T('stock.lastBuy')) + '</span><input class="input" id="fCost" type="number" step="0.5" value="' + (p ? p.lastPurchase : 0) + '" /></label>' +
        '<label class="field" style="flex:1"><span>GST %</span><input class="input" id="fGst" type="number" step="1" value="' + (p ? p.gstRate : 5) + '" /></label>' +
      '</div>' +
      '<label class="field"><span>' + esc(T('stock.supplier')) + '</span><select class="input" id="fSup">' +
        Supplier.all().map(function (s) {
          return '<option value="' + esc(s.id) + '"' + (p && p.supplierId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('') + '</select></label>' +
      '<div class="row"><button class="btn btn-primary" data-act="saveitem" data-id="' + esc(p ? p.id : '') + '">' + esc(T('btn.save')) + '</button>' +
      '<button class="btn" data-act="close">' + esc(T('btn.cancel')) + '</button></div>';
  }

  function custModal() {
    return modalHead(T('cust.add')) +
      '<label class="field"><span>' + esc(T('cust.name')) + '</span><input class="input" id="cName" /></label>' +
      '<label class="field"><span>' + esc(T('cust.phone')) + '</span><input class="input" id="cPhone" inputmode="numeric" /></label>' +
      '<label class="field"><span>' + esc(T('cust.credit')) + '</span><input class="input" id="cCredit" type="number" value="0" /></label>' +
      '<div class="row"><button class="btn btn-primary" data-act="savecust">' + esc(T('btn.save')) + '</button>' +
      '<button class="btn" data-act="close">' + esc(T('btn.cancel')) + '</button></div>';
  }

  function settleModal(id) {
    var c = Customer.byId(id);
    return modalHead(T('cust.settle') + ' · ' + (c ? c.name : '')) +
      '<p class="small muted">' + esc(T('cust.credit')) + ': <strong>' + U.inr(c ? c.credit : 0) + '</strong></p>' +
      '<label class="field"><span>₹</span><input class="input" id="sAmt" type="number" value="' + (c ? c.credit : 0) + '" /></label>' +
      '<label class="field"><span>' + esc(T('inv.paid')) + '</span><select class="input" id="sMethod"><option value="cash">' + esc(T('rep.cash')) + '</option><option value="upi">UPI</option></select></label>' +
      '<div class="row"><button class="btn btn-primary" data-act="dosettle" data-id="' + esc(id) + '">' + esc(T('btn.save')) + '</button>' +
      '<button class="btn" data-act="close">' + esc(T('btn.cancel')) + '</button></div>';
  }

  function poModal(missionId) {
    var m = db().missions.filter(function (x) { return x.id === missionId; })[0];
    var orders = (m && m.data && m.data.orders) || [];
    return modalHead(T('sup.po')) +
      orders.map(function (o) {
        return '<div class="card" style="box-shadow:none"><div class="card-head"><h3>' + esc(o.supplierName) + '</h3></div>' +
          '<div class="table-wrap"><table class="tbl"><thead><tr><th>' + esc(T('stock.item')) + '</th><th class="num">' + esc(T('rep.qty')) + '</th><th class="num">Rate</th><th class="num">' + esc(T('sup.total')) + '</th></tr></thead><tbody>' +
          o.items.map(function (x) {
            return '<tr><td>' + esc(x.name) + '</td><td class="num">' + U.num(x.qty) + ' ' + esc(x.unit) + '</td><td class="num">' + U.inr(x.lastPrice) + '</td><td class="num">' + U.inr(x.qty * x.lastPrice) + '</td></tr>';
          }).join('') +
          '</tbody></table></div>' +
          '<div class="row" style="margin-top:.4rem"><strong class="small">' + esc(T('sup.total')) + ': ' + U.inr(o.total) + '</strong><div class="spacer"></div>' +
          '<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="' + esc(U.waLink(o.phone, Supplier.poText(o))) + '">💬 ' + esc(T('btn.whatsapp')) + '</a>' +
          '<a class="btn btn-sm" href="' + esc(U.telLink(o.phone)) + '">📞 ' + esc(T('btn.call')) + '</a></div></div>';
      }).join('') +
      '<button class="btn btn-block" data-act="close">' + esc(T('btn.close')) + '</button>';
  }

  function confirmModal() {
    return modalHead(T('btn.reset')) +
      '<p class="small">' + esc(T('set.resetHint')) + '</p>' +
      '<div class="row"><button class="btn btn-danger" data-act="doreset">' + esc(T('btn.reset')) + '</button>' +
      '<button class="btn" data-act="close">' + esc(T('btn.cancel')) + '</button></div>';
  }

  /* -------------------------------- events -------------------------------- */
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'closebg') {
      if (e.target === el) S.modal = null, render();
      return;
    }
    if (act === 'cmdinput') return; // handled by input event

    switch (act) {
      case 'tab': S.tab = el.getAttribute('data-tab'); render(); break;
      case 'go': S.tab = el.getAttribute('data-tab'); S.modal = null; render(); break;
      case 'lang': break; // change event
      case 'setlang': setLang(el.getAttribute('data-code')); break;
      case 'theme': S.theme = S.theme === 'dark' ? 'light' : 'dark'; persistShop({ theme: S.theme }); applyTheme(); render(); break;
      case 'settheme': S.theme = el.getAttribute('data-theme'); persistShop({ theme: S.theme }); applyTheme(); render(); break;
      case 'mic': if (S.listening) { try { S.recog.stop(); } catch (err) {} S.listening = false; render(); } else startListening(); break;
      case 'chip': S.cmd = EXAMPLES[S.lang][Number(el.getAttribute('data-i'))]; render(); break;
      case 'run': runCommand(); break;
      case 'approve': Orchestrator.approve(el.getAttribute('data-step')); render(); break;
      case 'reject': Orchestrator.reject(el.getAttribute('data-step')); render(); break;
      case 'editstep': {
        var st = (Orchestrator.mission() || { steps: [] }).steps.filter(function (s) { return s.id === el.getAttribute('data-step'); })[0];
        if (st && /whatsappReceipt/.test(st.exec.kind)) {
          S.modal = { type: 'invoice', id: Orchestrator.mission().data.invoiceId };
          render();
        } else {
          toast(T('mis.editQty'));
        }
        break;
      }
      case 'invoice': S.modal = { type: 'invoice', id: el.getAttribute('data-id') }; render(); break;
      case 'ledger': S.modal = { type: 'ledger', id: el.getAttribute('data-id') }; render(); break;
      case 'settle': S.modal = { type: 'settle', id: el.getAttribute('data-id') }; render(); break;
      case 'newitem': S.modal = { type: 'item', id: null }; render(); break;
      case 'edititem': S.modal = { type: 'item', id: el.getAttribute('data-id') }; render(); break;
      case 'newcust': S.modal = { type: 'cust' }; render(); break;
      case 'po': S.modal = { type: 'po', id: el.getAttribute('data-id') }; render(); break;
      case 'close': S.modal = null; render(); break;
      case 'print': window.print(); break;
      case 'speak': {
        var m = Orchestrator.mission();
        var txt = m && m.result && m.result.speech;
        if (!txt) {
          var rr = todayKpis();
          txt = I18N.t('res.report', { sales: U.inr(rr.sales), bills: rr.count, profit: U.inr(rr.profit), credit: U.inr(rr.pendingCredit) }, S.lang);
        }
        speak(txt);
        break;
      }
      case 'undo': {
        var id = el.getAttribute('data-id');
        Orchestrator.undoMission(id);
        if (Orchestrator.mission() && Orchestrator.mission().id === id) {
          Orchestrator.mission().undone = true;
          Orchestrator.mission().undo = [];
        }
        toast(T('btn.undone'));
        render();
        break;
      }
      case 'reset': S.modal = { type: 'reset' }; render(); break;
      case 'doreset': {
        DB.reset();
        var d = DB.get();
        S.lang = d.shop.language; S.theme = d.shop.theme;
        S.modal = null;
        applyTheme();
        toast(T('set.resetDone'));
        render();
        break;
      }
      case 'install': doInstall(); break;
      case 'saveshop': saveShop(); break;
      case 'saveitem': saveItem(el.getAttribute('data-id')); break;
      case 'savecust': saveCust(); break;
      case 'dosettle': doSettle(el.getAttribute('data-id')); break;
      case 'sort': {
        var scope = el.getAttribute('data-scope'), key = el.getAttribute('data-key');
        var sk = S.sort[scope];
        if (sk.key === key) sk.dir = -sk.dir; else { sk.key = key; sk.dir = 1; }
        render();
        break;
      }
      case 'range': S.reportRange = el.getAttribute('data-r'); render(); break;
      case 'mission': runQuick(el.getAttribute('data-intent')); break;
      default: break;
    }
  }

  function onInput(e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'cmdinput') { S.cmd = el.value; return; }
    if (act === 'search') {
      var scope = el.getAttribute('data-scope');
      S.search[scope] = el.value;
      S.focus = { id: el.id, pos: el.selectionStart };
      render();
      return;
    }
  }

  function onChange(e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'lang') { setLang(el.value); return; }
    if (act === 'lowonly') { S.lowOnly = el.checked; render(); return; }
    if (act === 'poqty') {
      var m = Orchestrator.mission();
      if (!m || !m.data.orders) return;
      var oi = Number(el.getAttribute('data-i')), ii = Number(el.getAttribute('data-j'));
      var val = Math.max(0, Number(el.value) || 0);
      m.data.orders[oi].items[ii].qty = val;
      m.data.orders[oi].total = U.round2(m.data.orders[oi].items.reduce(function (a, x) { return a + x.qty * x.lastPrice; }, 0));
      render();
      return;
    }
  }

  function onKey(e) {
    if (e.key !== 'Enter') return;
    var el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.getAttribute('data-act') === 'cmdinput') { e.preventDefault(); runCommand(); }
  }

  /* ------------------------------- actions ------------------------------- */
  function setLang(code) {
    S.lang = code;
    persistShop({ language: code });
    if (S.recog) S.recog.lang = I18N.speechCode(code);
    render();
  }

  function persistShop(patch) {
    DB.update(function (d) { Object.assign(d.shop, patch); });
  }

  function saveShop() {
    var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    persistShop({
      name: v('setName') || 'My Store',
      owner: v('setOwner'),
      gstin: v('setGstin'),
      phone: v('setPhone'),
      address: v('setAddr')
    });
    toast(T('toast.saved'));
    render();
  }

  function saveItem(id) {
    var v = function (x) { var el = document.getElementById(x); return el ? el.value : ''; };
    var rec = {
      name: v('fName').trim(),
      aliases: v('fAlias').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      unit: v('fUnit').trim() || 'piece',
      price: Number(v('fPrice')) || 0,
      stock: Number(v('fStock')) || 0,
      reorder: Number(v('fReorder')) || 0,
      lastPurchase: Number(v('fCost')) || 0,
      cost: Number(v('fCost')) || 0,
      gstRate: Number(v('fGst')) || 0,
      supplierId: v('fSup')
    };
    if (!rec.name) { toast(T('toast.error'), true); return; }
    if (id) rec.id = id;
    Stock.upsert(rec);
    S.modal = null;
    toast(T('toast.saved'));
    render();
  }

  function saveCust() {
    var v = function (x) { var el = document.getElementById(x); return el ? el.value : ''; };
    var name = v('cName').trim();
    if (!name) { toast(T('toast.error'), true); return; }
    Customer.upsert({ name: name, phone: v('cPhone').trim(), credit: Number(v('cCredit')) || 0, lang: S.lang });
    S.modal = null;
    toast(T('toast.saved'));
    render();
  }

  function doSettle(id) {
    var c = Customer.byId(id);
    var amt = Number(document.getElementById('sAmt').value) || 0;
    var method = document.getElementById('sMethod').value;
    if (!c || amt <= 0) { toast(T('toast.error'), true); return; }
    var applied = Math.min(amt, c.credit);
    Customer.addCredit(id, -applied);
    DB.update(function (d) {
      d.payments.push({ id: U.uid('pay'), invoiceId: null, customerId: id, amount: applied, method: method, at: new Date().toISOString() });
    });
    S.modal = null;
    toast(I18N.t('res.paid', { amount: U.inr(applied), name: c.name, balance: U.inr(Math.max(0, c.credit - applied)) }, S.lang));
    render();
  }

  function doInstall() {
    if (S.installPrompt) {
      S.installPrompt.prompt();
      S.installPrompt = null;
    } else {
      toast(T('set.installHint'));
    }
  }

  /* ------------------------------ run command ------------------------------ */
  async function runCommand() {
    var text = (S.cmd || '').trim();
    if (!text) { toast(T('cl.didNotGet'), true); return; }
    await execute(text);
  }

  async function runQuick(intent) {
    var map = {
      report: { en: 'How did my shop perform today?', hi: 'आज दुकान का हिसाब बताओ', te: 'ఈరోజు దుకాణం ఎలా జరిగింది?' },
      restock: { en: 'Check what needs restocking and prepare orders for my suppliers', hi: 'देखो किसका स्टॉक खत्म हो रहा है और सप्लायर के लिए ऑर्डर तैयार करो', te: 'స్టాక్ తక్కువ ఉన్న వస్తువులు చూసి సరఫరాదారులకు ఆర్డర్లు సిద్ధం చేయండి' },
      reminders: { en: 'Remind customers with pending payments', hi: 'जिन ग्राहकों का उधार बाकी है उन्हें रिमाइंडर भेजो', te: 'బాకీ ఉన్న కస్టమర్లకు రిమైండర్ పంపండి' }
    };
    var t = (map[intent] || map.report)[S.lang] || (map[intent] || map.report).en;
    S.cmd = t;
    await execute(t);
  }

  /** Parse -> clarify once -> build plan -> run. */
  async function execute(text) {
    var parsed = Parser.parse(text, DB.get());
    if (parsed.clarify) {
      var q = clarifyText(parsed);
      S.cmd = text;
      render();
      toast(q);
      speak(q);
      return;
    }
    if (!parsed.intent || parsed.intent === 'unknown') {
      toast(T('cl.didNotGet'), true);
      speak(T('cl.didNotGet'));
      return;
    }
    var res = await Orchestrator.start(text, S.lang, { parsed: parsed });
    if (!res.ok) { toast(T('cl.didNotGet'), true); return; }
    var m = res.mission;
    if (m.result && m.result.speech) speak(m.result.speech);
    render();
  }

  function clarifyText(p) {
    var c = p.clarify || {};
    if (c.type === 'customer') return T('cl.whichCustomer');
    if (c.type === 'product') return T('cl.whichProduct', { options: (c.options || []).join(' / ') });
    if (c.type === 'qty') return T('cl.howMuch', { name: c.product ? c.product.name : '' });
    if (c.type === 'amount') return T('cl.howMuch', { name: T('inv.total') });
    if (c.type === 'items') return T('cl.didNotGet');
    return T('cl.didNotGet');
  }

  /** Only re-render the plan panel on mission ticks (keeps typing smooth). */
  function onMissionChange() {
    var panel = document.getElementById('planPanel');
    if (panel && S.tab === 'home') {
      setHTML(panel, planInner(Orchestrator.mission()));
      return;
    }
    if (S.tab === 'missions') render();
  }

  return {
    boot: boot, render: render, openLink: openLink, speak: speak,
    execute: execute, toast: toast, state: S
  };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { App.boot(); });
} else {
  App.boot();
}
