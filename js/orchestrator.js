/* ============================================================
   BolBill — Orchestrator
   One command in, a step-by-step mission out.
   - builds a plan of small steps that call the tool modules
   - runs the safe steps automatically
   - pauses on sensitive steps for Approve / Edit / Reject
   - stores the mission in history with undo information
   Steps are data-driven (exec.kind + args) so a plan survives a
   page reload and every step can be tested in isolation.
   ============================================================ */

var Orchestrator = (function () {
  'use strict';

  var current = null;
  var listeners = [];
  var timers = [];

  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(function (f) { try { f(current); } catch (e) {} }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function T(k, v) { return I18N.t(k, v, (current && current.lang) || 'en'); }
  function step(id, title, exec, opts) {
    return Object.assign({ id: id, title: title, status: 'pending', detail: '', exec: exec || null }, opts || {});
  }

  /* ======================= PLAN BUILDERS ======================= */

  /** Mission A — customer transaction */
  function planSale(p, command, lang) {
    var cust = p.entities.customer;
    var items = p.entities.items.map(function (it) {
      return { pid: it.product.id, name: it.product.name, qty: it.qty, unit: it.product.unit };
    });
    var steps = [];
    steps.push(step('find', I18N.t('step.findCustomer', { name: cust ? cust.name : I18N.t('inv.walkin', {}, lang) }, lang),
      { kind: 'findCustomer' }));
    steps.push(step('price', I18N.t('step.lookupPrices', {}, lang), { kind: 'prices' }));
    steps.push(step('total', I18N.t('step.calcTotal', {}, lang), { kind: 'total' }));
    steps.push(step('invoice', I18N.t('step.makeInvoice', {}, lang), { kind: 'createInvoice' }));

    var m = {
      id: U.uid('mis'), command: command, lang: lang, intent: 'sale',
      title: I18N.t('brand.name', {}, lang) + ' · ' + (cust ? cust.name : I18N.t('inv.walkin', {}, lang)),
      steps: steps, status: 'running', createdAt: new Date().toISOString(),
      data: {
        customerId: cust ? cust.id : null,
        items: items,
        upi: p.entities.upi || 0,
        cash: p.entities.cash || 0,
        creditRest: p.entities.creditRest,
        sendReceipt: p.entities.sendReceipt,
        lines: null, total: 0, credit: 0
      },
      undo: [], approvals: [], result: null
    };
    return m;
  }

  /** Mission B — restock draft orders */
  function planRestock(command, lang) {
    return {
      id: U.uid('mis'), command: command, lang: lang, intent: 'restock',
      title: I18N.t('sup.po', {}, lang),
      steps: [
        step('scan', I18N.t('step.scanStock', {}, lang), { kind: 'scanStock' }),
        step('trend', I18N.t('step.trend', {}, lang), { kind: 'trend' }),
        step('group', I18N.t('step.groupSupplier', {}, lang), { kind: 'groupSupplier' }),
        step('qty', I18N.t('step.suggestQty', {}, lang), { kind: 'suggestQty' }),
        step('draft', I18N.t('step.draftPO', {}, lang), { kind: 'draftPO' }),
        step('send', I18N.t('step.sendOrders', {}, lang), { kind: 'sendOrders' },
          { sensitive: true, note: I18N.t('home.note', {}, lang) })
      ],
      status: 'running', createdAt: new Date().toISOString(),
      data: {}, undo: [], approvals: [], result: null
    };
  }

  /** Mission C — daily report */
  function planReport(command, lang, range) {
    var r = range || 'today';
    return {
      id: U.uid('mis'), command: command, lang: lang, intent: 'report', range: r,
      title: I18N.t('rep.title', {}, lang),
      steps: [
        step('sales', I18N.t('step.readSales', {}, lang), { kind: 'readSales' }),
        step('split', I18N.t('step.splitPayments', {}, lang), { kind: 'splitPayments' }),
        step('exp', I18N.t('step.expenses', {}, lang), { kind: 'expenses' }),
        step('profit', I18N.t('step.profit', {}, lang), { kind: 'profit' }),
        step('top', I18N.t('step.topItems', {}, lang), { kind: 'topItems' }),
        step('credit', I18N.t('step.pendingCredit', {}, lang), { kind: 'pendingCredit' }),
        step('low', I18N.t('step.lowStock', {}, lang), { kind: 'lowStock' }),
        step('actions', I18N.t('step.actionsDone', {}, lang), { kind: 'actionsDone' })
      ],
      status: 'running', createdAt: new Date().toISOString(),
      data: {}, undo: [], approvals: [], result: null
    };
  }

  /** Mission D — payment reminders */
  function planReminders(command, lang) {
    return {
      id: U.uid('mis'), command: command, lang: lang, intent: 'reminders',
      title: I18N.t('rep.pending', {}, lang),
      steps: [
        step('debtors', I18N.t('step.listDebtors', {}, lang), { kind: 'listDebtors' }),
        step('drafts', I18N.t('step.draftReminders', {}, lang), { kind: 'draftReminders' }),
        step('send', I18N.t('step.sendReminders', {}, lang), { kind: 'sendReminders' }, { sensitive: true })
      ],
      status: 'running', createdAt: new Date().toISOString(),
      data: {}, undo: [], approvals: [], result: null
    };
  }

  /** Quick single commands */
  function planQuick(p, command, lang) {
    var e = p.entities || {};
    var steps = [], title = '', data = Object.assign({}, e);
    if (p.intent === 'addStock') {
      title = I18N.t('step.addStock', { qty: e.qty, unit: e.unit || e.product.unit, name: e.product.name }, lang);
      steps.push(step('s1', title, { kind: 'addStock' }));
    } else if (p.intent === 'balance') {
      title = I18N.t('step.answerBalance', { name: e.customer.name }, lang);
      steps.push(step('s1', title, { kind: 'answerBalance' }));
    } else if (p.intent === 'customerPaid') {
      title = I18N.t('step.recordPaid', { amount: U.inr(e.amount || 0), name: e.customer.name }, lang);
      steps.push(step('s1', title, { kind: 'recordPaid' }));
    } else if (p.intent === 'stockLeft') {
      title = I18N.t('step.stockLeft', { name: e.product.name }, lang);
      steps.push(step('s1', title, { kind: 'stockLeft' }));
    } else if (p.intent === 'changePrice') {
      title = I18N.t('step.changePrice', { name: e.product.name, price: U.inr(e.price || 0) }, lang);
      steps.push(step('s1', title, { kind: 'changePrice' }, { sensitive: true }));
    } else if (p.intent === 'addExpense') {
      title = I18N.t('step.addExpense', { amount: U.inr(e.amount || 0), category: e.category }, lang);
      steps.push(step('s1', title, { kind: 'addExpense' }));
    }
    return {
      id: U.uid('mis'), command: command, lang: lang, intent: p.intent,
      title: title, steps: steps, status: 'running',
      createdAt: new Date().toISOString(),
      data: data, undo: [], approvals: [], result: null
    };
  }

  /* ========================= EXECUTORS ========================= */

  var EXEC = {
    /* ---- Mission A ---- */
    findCustomer: function (m, st) {
      var c = m.data.customerId ? Customer.byId(m.data.customerId) : null;
      st.detail = c ? c.name + ' · ' + c.phone + ' · ' + I18N.t('cust.credit', {}, m.lang) + ' ' + U.inr(c.credit)
                    : I18N.t('inv.walkin', {}, m.lang);
      return { ok: true };
    },
    prices: function (m, st) {
      var res = Cashier.priceItems(m.data.items.map(function (i) { return { pid: i.pid, qty: i.qty }; }));
      m.data.lines = res.data.lines;
      m.data.total = res.data.total;
      st.detail = res.data.lines.map(function (l) {
        return U.inr(l.price) + '/' + l.unit;
      }).join(' · ');
      return { ok: true };
    },
    total: function (m, st) {
      var parts = m.data.lines.map(function (l) {
        return l.qty + '×' + U.num(l.price);
      });
      m.data.total = U.round2(m.data.lines.reduce(function (a, l) { return a + l.total; }, 0));
      m.data.gst = U.round2(m.data.lines.reduce(function (a, l) { return a + l.gst; }, 0));
      st.detail = parts.join(' + ') + ' = ' + U.inr(m.data.total);
      return { ok: true };
    },
    createInvoice: function (m, st) {
      var total = m.data.total;
      var paid = U.round2((m.data.upi || 0) + (m.data.cash || 0));
      var credit = U.round2(Math.max(0, total - paid));
      m.data.credit = credit;
      var res = Cashier.createInvoice({
        customerId: m.data.customerId,
        lines: m.data.lines,
        payments: { cash: 0, upi: 0, credit: 0 }
      });
      if (!res.ok) return res;
      m.data.invoiceId = res.data.id;
      m.data.invoiceNo = res.data.no;
      m.undo = m.undo.concat(res.undo);
      st.detail = res.data.no + ' · ' + U.inr(res.data.total) + ' (draft saved)';
      return { ok: true };
    },
    recordUpi: function (m, st) {
      var amt = m.data.upi;
      var res = Cashier.recordPayment(m.data.invoiceId, amt, 'upi');
      if (!res.ok) return res;
      m.undo = m.undo.concat(res.undo);
      st.detail = I18N.t('rep.upi', {}, m.lang) + ' ' + U.inr(amt);
      m.data.paid = U.round2((m.data.paid || 0) + amt);
      return { ok: true };
    },
    recordCash: function (m, st) {
      var amt = m.data.cash;
      var res = Cashier.recordPayment(m.data.invoiceId, amt, 'cash');
      if (!res.ok) return res;
      m.undo = m.undo.concat(res.undo);
      st.detail = I18N.t('rep.cash', {}, m.lang) + ' ' + U.inr(amt);
      m.data.paid = U.round2((m.data.paid || 0) + amt);
      return { ok: true };
    },
    addCredit: function (m, st) {
      if (!m.data.customerId) { st.detail = I18N.t('inv.walkin', {}, m.lang); return { ok: true }; }
      var res = Customer.addCredit(m.data.customerId, m.data.credit);
      if (!res.ok) return res;
      m.undo = m.undo.concat(res.undo);
      st.detail = res.data.name + ' → ' + U.inr(res.data.credit);
      return { ok: true };
    },
    reduceStock: function (m, st) {
      var bits = [];
      for (var i = 0; i < m.data.items.length; i++) {
        var it = m.data.items[i];
        var r = Stock.adjust(it.pid, -it.qty);
        if (!r.ok) return r;
        m.undo = m.undo.concat(r.undo);
        bits.push(it.name + ' ' + r.data.after + ' ' + it.unit);
      }
      st.detail = bits.join(' · ');
      return { ok: true };
    },
    whatsappReceipt: function (m, st) {
      var inv = Cashier.byId(m.data.invoiceId);
      if (!inv) return { ok: false, error: 'no-invoice' };
      var text = m.data.receiptText || Cashier.receiptText(inv);
      var phone = inv.customerPhone;
      var link = U.waLink(phone, text);
      m.data.waLink = link;
      App.openLink(link);
      st.detail = I18N.t('res.receiptSent', {}, m.lang);
      return { ok: true, links: [{ label: I18N.t('btn.whatsapp', {}, m.lang), url: link }] };
    },

    /* ---- Mission B ---- */
    scanStock: function (m, st) {
      var low = Stock.low();
      m.data.lowCount = low.length;
      st.detail = I18N.t('stock.lowCount', { n: low.length }, m.lang);
      return { ok: true };
    },
    trend: function (m, st) {
      var low = Stock.low();
      var v = low.map(function (p) { return p.name + ' ' + Stock.velocity(p.id, 14).toFixed(1) + '/' + I18N.t('rep.qty', {}, m.lang).toLowerCase(); });
      st.detail = v.join(' · ');
      return { ok: true };
    },
    groupSupplier: function (m, st) {
      var orders = Supplier.draftOrders();
      m.data.orders = orders;
      st.detail = orders.length + ' ' + I18N.t('nav.suppliers', {}, m.lang).toLowerCase();
      return { ok: true };
    },
    suggestQty: function (m, st) {
      var n = (m.data.orders || []).reduce(function (a, o) { return a + o.items.length; }, 0);
      st.detail = n + ' ' + I18N.t('inv.items', {}, m.lang).toLowerCase();
      return { ok: true };
    },
    draftPO: function (m, st) {
      (m.data.orders || []).forEach(function (o) {
        o.total = U.round2(o.items.reduce(function (a, x) { return a + (x.qty || 0) * (x.lastPrice || 0); }, 0));
      });
      st.detail = (m.data.orders || []).map(function (o) {
        return o.supplierName.split(' ')[0] + ': ' + U.inr(o.total);
      }).join(' · ');
      return { ok: true };
    },
    sendOrders: function (m, st) {
      var links = [];
      (m.data.orders || []).forEach(function (o) {
        o.text = Supplier.poText(o);
        links.push({ label: I18N.t('btn.whatsapp', {}, m.lang) + ' → ' + o.supplierName.split(' ')[0], url: U.waLink(o.phone, o.text) });
        links.push({ label: I18N.t('btn.call', {}, m.lang) + ' ' + o.supplierName.split(' ')[0], url: U.telLink(o.phone) });
      });
      m.data.sentLinks = links;
      st.detail = I18N.t('res.ordersReady', {}, m.lang);
      return { ok: true, links: links };
    },

    /* ---- Mission C ---- */
    readSales: function (m, st) {
      var r = Finance.report(m.range === 'week' ? weekFrom() : U.todayISO(), U.todayISO());
      m.data.report = r;
      st.detail = r.count + ' ' + I18N.t('rep.bills', {}, m.lang).toLowerCase() + ' · ' + U.inr(r.sales);
      return { ok: true };
    },
    splitPayments: function (m, st) {
      var r = m.data.report;
      st.detail = I18N.t('rep.cash', {}, m.lang) + ' ' + U.inr(r.cash) + ' · UPI ' + U.inr(r.upi) + ' · ' + I18N.t('rep.credit', {}, m.lang) + ' ' + U.inr(r.credit);
      return { ok: true };
    },
    expenses: function (m, st) {
      var r = m.data.report;
      st.detail = U.inr(r.expenses) + ' (' + r.expenseList.length + ')';
      return { ok: true };
    },
    profit: function (m, st) {
      var r = m.data.report;
      st.detail = I18N.t('rep.profit', {}, m.lang) + ' ' + U.inr(r.profit);
      return { ok: true };
    },
    topItems: function (m, st) {
      var r = m.data.report;
      st.detail = r.top.map(function (x) { return x.name; }).join(' · ') || '—';
      return { ok: true };
    },
    pendingCredit: function (m, st) {
      var r = m.data.report;
      st.detail = U.inr(r.pendingCredit);
      return { ok: true };
    },
    lowStock: function (m, st) {
      var r = m.data.report;
      st.detail = r.lowStock.length ? r.lowStock.map(function (p) { return p.name; }).join(' · ') : I18N.t('st.ok', {}, m.lang);
      return { ok: true };
    },
    actionsDone: function (m, st) {
      var acts = Finance.todayActions();
      m.data.actions = acts;
      st.detail = acts.length + ' ' + I18N.t('nav.missions', {}, m.lang).toLowerCase();
      return { ok: true };
    },

    /* ---- Mission D ---- */
    listDebtors: function (m, st) {
      var d = Customer.debtors();
      m.data.debtors = d.map(function (c) { return { id: c.id, name: c.name, phone: c.phone, credit: c.credit, lang: c.lang }; });
      st.detail = d.length + ' · ' + U.inr(Customer.totalCredit());
      return { ok: true };
    },
    draftReminders: function (m, st) {
      m.data.drafts = (m.data.debtors || []).map(function (c) {
        var lang = c.lang || m.lang;
        var text = reminderText(c, lang);
        return { id: c.id, name: c.name, phone: c.phone, credit: c.credit, lang: lang, text: text, url: U.waLink(c.phone, text) };
      });
      st.detail = m.data.drafts.length + ' ' + I18N.t('cust.title', {}, m.lang).toLowerCase();
      return { ok: true };
    },
    sendReminders: function (m, st) {
      var links = (m.data.drafts || []).map(function (d) {
        return { label: I18N.t('btn.whatsapp', {}, m.lang) + ' → ' + d.name, url: d.url };
      });
      m.data.sentLinks = links;
      st.detail = I18N.t('res.remindersSent', {}, m.lang);
      return { ok: true, links: links };
    },

    /* ---- quick commands ---- */
    addStock: function (m, st) {
      var p = Stock.byId(m.data.pid || (m.data.product && m.data.product.id));
      if (!p) return { ok: false, error: 'product-not-found' };
      var r = Stock.adjust(p.id, m.data.qty);
      if (!r.ok) return r;
      m.undo = m.undo.concat(r.undo);
      m.data.after = r.data.after;
      st.detail = p.name + ': ' + p.stock + ' ' + p.unit;
      return { ok: true };
    },
    answerBalance: function (m, st) {
      var c = Customer.byId(m.data.customerId || (m.data.customer && m.data.customer.id));
      if (!c) return { ok: false, error: 'customer-not-found' };
      m.data.balance = c.credit;
      st.detail = c.name + ': ' + U.inr(c.credit);
      return { ok: true };
    },
    recordPaid: function (m, st) {
      var c = Customer.byId(m.data.customerId || (m.data.customer && m.data.customer.id));
      if (!c) return { ok: false, error: 'customer-not-found' };
      var amt = Math.min(m.data.amount, c.credit);
      var r = Customer.addCredit(c.id, -amt);
      if (!r.ok) return r;
      m.undo = m.undo.concat([{ op: 'credit', cid: c.id, amount: amt }]);
      m.data.paidAmount = amt;
      m.data.newBalance = r.data.credit;
      st.detail = U.inr(amt) + ' → ' + c.name + ' · ' + U.inr(r.data.credit);
      // record as a payment row for the ledger
      DB.update(function (db) {
        db.payments.push({ id: U.uid('pay'), invoiceId: null, customerId: c.id, amount: amt, method: m.data.method || 'cash', at: new Date().toISOString() });
      });
      return { ok: true };
    },
    stockLeft: function (m, st) {
      var p = Stock.byId(m.data.pid || (m.data.product && m.data.product.id));
      if (!p) return { ok: false, error: 'product-not-found' };
      m.data.stock = p.stock; m.data.reorder = p.reorder;
      st.detail = p.stock + ' ' + p.unit + ' (reorder ' + p.reorder + ')';
      return { ok: true };
    },
    changePrice: function (m, st) {
      var p = Stock.byId(m.data.pid || (m.data.product && m.data.product.id));
      if (!p) return { ok: false, error: 'product-not-found' };
      var r = Stock.setPrice(p.id, m.data.price);
      if (!r.ok) return r;
      m.undo = m.undo.concat(r.undo);
      m.data.old = r.data.old;
      st.detail = U.inr(r.data.old) + ' → ' + U.inr(r.data.now);
      return { ok: true };
    },
    addExpense: function (m, st) {
      var r = Finance.addExpense(m.data.amount, m.data.category, m.command);
      if (!r.ok) return r;
      m.undo = m.undo.concat(r.undo);
      st.detail = U.inr(m.data.amount) + ' · ' + m.data.category;
      return { ok: true };
    }
  };

  function weekFrom() {
    var d = new Date(); d.setDate(d.getDate() - 6);
    return U.dISO(d);
  }

  function reminderText(c, lang) {
    var shop = DB.get().shop;
    var amt = U.inr(c.credit);
    if (lang === 'hi') return 'नमस्ते ' + c.name + ' जी,\n\n' + shop.name + ' में आपका ' + amt + ' बकाया है। सुविधा हो तो भुगतान कर दें।\n\nधन्यवाद — ' + shop.owner + ', ' + shop.name;
    if (lang === 'te') return 'నమస్తే ' + c.name + ' గారు,\n\n' + shop.name + 'లో మీరు ' + amt + ' బాకీ ఉంది. వీలైతే చెల్లించండి.\n\nధన్యవాదాలు — ' + shop.owner + ', ' + shop.name;
    return 'Namaste ' + c.name + ',\n\nYour balance at ' + shop.name + ' is ' + amt + '. Please settle when convenient.\n\nThank you — ' + shop.owner + ', ' + shop.name;
  }

  /* ====================== PLAN ASSEMBLY ====================== */

  function build(parsed, command, lang) {
    var p = parsed;
    switch (p.intent) {
      case 'sale': return planSale(p, command, lang);
      case 'restock': return planRestock(command, lang);
      case 'report': return planReport(command, lang, p.range || 'today');
      case 'reminders': return planReminders(command, lang);
      case 'addStock':
      case 'balance':
      case 'customerPaid':
      case 'stockLeft':
      case 'changePrice':
      case 'addExpense': {
        var m = planQuick(p, command, lang);
        // normalise entity references into ids so the mission is serialisable
        var e = p.entities || {};
        if (e.product) { m.data.pid = e.product.id; m.data.productName = e.product.name; }
        if (e.customer) { m.data.customerId = e.customer.id; m.data.customerName = e.customer.name; }
        return m;
      }
      default: return null;
    }
  }

  /* ======================== RUNNER ======================== */

  function alreadyRan(kind, m) {
    return m.runKinds && m.runKinds.indexOf(kind) >= 0;
  }

  function addPaymentSteps(m) {
    // insert payment + credit + stock steps before the receipt step
    var idx = m.steps.findIndex(function (s) { return s.exec.kind === 'whatsappReceipt'; });
    var insert = [];
    if (m.data.upi > 0) {
      insert.push(step('upi', I18N.t('step.recordPayment', { amount: U.inr(m.data.upi), method: I18N.t('rep.upi', {}, m.lang) }, m.lang), { kind: 'recordUpi' }));
    }
    if (m.data.cash > 0) {
      insert.push(step('cash', I18N.t('step.recordPayment', { amount: U.inr(m.data.cash), method: I18N.t('rep.cash', {}, m.lang) }, m.lang), { kind: 'recordCash' }));
    }
    if (m.data.credit > 0 || m.data.creditRest) {
      insert.push(step('credit', I18N.t('step.addCredit', { amount: U.inr(m.data.credit || 0), name: m.data.customerName || '' }, m.lang), { kind: 'addCredit' }));
    }
    insert.push(step('stock', I18N.t('step.reduceStock', { count: m.data.items.length }, m.lang), { kind: 'reduceStock' }));
    // remove previously inserted (in case of re-run)
    m.steps = m.steps.filter(function (s) { return s.exec.kind !== 'recordUpi' && s.exec.kind !== 'recordCash' && s.exec.kind !== 'addCredit' && s.exec.kind !== 'reduceStock'; });
    idx = m.steps.findIndex(function (s) { return s.exec.kind === 'whatsappReceipt'; });
    if (idx >= 0) m.steps.splice.apply(m.steps, [idx, 0].concat(insert));
    else m.steps = m.steps.concat(insert);
  }

  /** Build the full step list for a mission (called once, before running). */
  function prepare(m) {
    m.runKinds = m.runKinds || [];
    if (m.intent === 'sale') {
      // receipt step needs the customer / invoice, added now so the plan is complete
      var cust = m.data.customerId ? Customer.byId(m.data.customerId) : null;
      var hasPhone = cust && cust.phone;
      if (hasPhone) {
        m.steps.push(step('receipt',
          I18N.t('step.sendReceipt', { name: cust.name }, m.lang),
          { kind: 'whatsappReceipt' }, { sensitive: true }));
      }
      addPaymentSteps(m);
      m.data.customerName = cust ? cust.name : I18N.t('inv.walkin', {}, m.lang);
    }
    if (m.intent === 'customerPaid' && (m.data.amount == null)) m.data.amount = 0;
    return m;
  }

  async function runSteps(m) {
    m.status = 'running';
    emit();
    for (var i = 0; i < m.steps.length; i++) {
      var st = m.steps[i];
      if (st.status === 'done' || st.status === 'rejected') continue;
      if (st.sensitive && st.status !== 'approved') {
        st.status = 'approval';
        m.status = 'awaiting-approval';
        emit();
        return m;
      }
      // sensitive step that was approved -> run it
      st.status = 'running';
      emit();
      await sleep(260);
      var res = null;
      try {
        res = EXEC[st.exec.kind](m, st);
      } catch (err) {
        st.status = 'failed';
        st.detail = String(err && err.message || err);
        m.status = 'failed';
        emit();
        return m;
      }
      if (!res || res.ok === false) {
        st.status = 'failed';
        st.detail = (res && res.error) || 'error';
        m.status = 'failed';
        emit();
        return m;
      }
      if (res.links) st.links = res.links;
      st.status = 'done';
      m.runKinds.push(st.exec.kind);
      // payment steps depend on the invoice total -> build once invoice exists
      if (st.exec.kind === 'createInvoice') {
        // refresh payment/credit step titles now that totals are known
        addPaymentSteps(m);
      }
      emit();
      await sleep(240);
    }
    finish(m);
    return m;
  }

  function finish(m) {
    m.status = 'done';
    m.completedAt = new Date().toISOString();
    m.result = summarise(m);
    // persist to history
    DB.update(function (db) {
      var copy = serialise(m);
      var i = db.missions.findIndex(function (x) { return x.id === m.id; });
      if (i >= 0) db.missions[i] = copy; else db.missions.unshift(copy);
      db.missions = db.missions.slice(0, 100);
      db.counter.mission = (db.counter.mission || 0) + 1;
    });
    emit();
  }

  /** Speech + card summary for a finished mission. */
  function summarise(m) {
    var L = m.lang;
    var s = { speech: '', lines: [], invoiceId: m.data.invoiceId || null, kind: m.intent };
    if (m.intent === 'sale') {
      var inv = m.data.invoiceId ? Cashier.byId(m.data.invoiceId) : null;
      if (inv) {
        s.speech = I18N.t('res.saleReady', {
          no: inv.no, total: U.inr(inv.total), upi: U.inr(inv.payments.upi),
          credit: U.inr(inv.balance), name: inv.customerName
        }, L);
        if (m.data.credit <= 0) {
          s.speech = I18N.t('res.saleReady', { no: inv.no, total: U.inr(inv.total), upi: U.inr(inv.payments.upi), credit: U.inr(0), name: inv.customerName }, L);
        }
        var last = m.steps[m.steps.length - 1];
        if (last && last.exec.kind === 'whatsappReceipt' && last.status === 'approval') {
          s.speech += ' ' + I18N.t('res.sendReceipt', {}, L);
        }
        s.lines = [
          { k: I18N.t('inv.no', {}, L), v: inv.no },
          { k: I18N.t('inv.total', {}, L), v: U.inr(inv.total) },
          { k: I18N.t('rep.upi', {}, L), v: U.inr(inv.payments.upi) },
          { k: I18N.t('rep.cash', {}, L), v: U.inr(inv.payments.cash) },
          { k: I18N.t('inv.balance', {}, L), v: U.inr(inv.balance) }
        ];
      }
    } else if (m.intent === 'restock') {
      s.speech = I18N.t('res.restock', { count: m.data.lowCount || 0, suppliers: (m.data.orders || []).length }, L);
      s.kind = 'restock';
    } else if (m.intent === 'report') {
      var r = m.data.report;
      if (r) {
        s.speech = I18N.t('res.report', { sales: U.inr(r.sales), bills: r.count, profit: U.inr(r.profit), credit: U.inr(r.pendingCredit) }, L);
        s.report = r;
      }
    } else if (m.intent === 'reminders') {
      s.speech = I18N.t('res.reminders', { count: (m.data.debtors || []).length }, L);
    } else if (m.intent === 'addStock') {
      s.speech = I18N.t('res.stockAdded', { name: m.data.productName, stock: m.data.after, unit: (Stock.byId(m.data.pid) || {}).unit || '' }, L);
    } else if (m.intent === 'balance') {
      s.speech = I18N.t('res.balance', { name: m.data.customerName, amount: U.inr(m.data.balance) }, L);
    } else if (m.intent === 'customerPaid') {
      s.speech = I18N.t('res.paid', { amount: U.inr(m.data.paidAmount || 0), name: m.data.customerName, balance: U.inr(m.data.newBalance || 0) }, L);
    } else if (m.intent === 'stockLeft') {
      s.speech = I18N.t('res.stockLeft', { name: m.data.productName, stock: m.data.stock, unit: (Stock.byId(m.data.pid) || {}).unit || '', reorder: m.data.reorder }, L);
    } else if (m.intent === 'changePrice') {
      s.speech = I18N.t('res.price', { name: m.data.productName, old: U.inr(m.data.old || 0), new: U.inr(m.data.price || 0) }, L);
    } else if (m.intent === 'addExpense') {
      s.speech = I18N.t('res.expense', { amount: U.inr(m.data.amount || 0), category: m.data.category }, L);
    }
    return s;
  }

  /** Strip functions so the mission can live in localStorage. */
  function serialise(m) {
    return {
      id: m.id, command: m.command, lang: m.lang, intent: m.intent, title: m.title,
      status: m.status, createdAt: m.createdAt, completedAt: m.completedAt,
      range: m.range,
      steps: m.steps.map(function (s) {
        return {
          id: s.id, title: s.title, status: s.status, detail: s.detail || '',
          sensitive: !!s.sensitive, exec: s.exec, links: s.links || null
        };
      }),
      data: sanitiseData(m.data),
      undo: m.undo || [],
      approvals: m.approvals || [],
      result: m.result || null
    };
  }
  function sanitiseData(d) {
    var out = {};
    Object.keys(d || {}).forEach(function (k) {
      var v = d[k];
      if (v == null) { out[k] = v; return; }
      if (typeof v === 'object') {
        try { out[k] = JSON.parse(JSON.stringify(v)); } catch (e) { out[k] = null; }
      } else out[k] = v;
    });
    return out;
  }

  /* ====================== PUBLIC API ====================== */

  async function start(command, lang, opts) {
    var db = DB.get();
    var parsed = opts && opts.parsed ? opts.parsed : Parser.parse(command, db);
    if (!parsed || parsed.intent === 'unknown') return { ok: false, reason: 'unknown', parsed: parsed };
    var m = build(parsed, command, lang);
    if (!m) return { ok: false, reason: 'unknown', parsed: parsed };
    prepare(m);
    current = m;
    emit();
    await runSteps(m);
    return { ok: true, mission: m };
  }

  function mission() { return current; }

  function approve(stepId, edits) {
    if (!current) return null;
    var st = current.steps.find(function (s) { return s.id === stepId; });
    if (!st) return null;
    if (edits) Object.assign(current.data, edits);
    st.status = 'approved';
    current.approvals.push({ stepId: stepId, at: new Date().toISOString() });
    runSteps(current);
    return current;
  }

  function reject(stepId) {
    if (!current) return null;
    var st = current.steps.find(function (s) { return s.id === stepId; });
    if (!st) return null;
    st.status = 'rejected';
    st.detail = I18N.t('res.rejected', {}, current.lang);
    current.approvals.push({ stepId: stepId, at: new Date().toISOString(), rejected: true });
    finish(current);
    return current;
  }

  /** Undo every reversible action of a stored mission. */
  function undoMission(missionId) {
    var db = DB.get();
    var m = db.missions.find(function (x) { return x.id === missionId; });
    if (!m) return { ok: false };
    var steps = (m.undo || []).slice().reverse();
    steps.forEach(function (op) { undoOp(op); });
    DB.update(function (d) {
      var mm = d.missions.find(function (x) { return x.id === missionId; });
      if (mm) { mm.undone = true; mm.undo = []; mm.status = 'cancelled'; }
    });
    return { ok: true };
  }

  function undoOp(op) {
    try {
      if (op.op === 'invoice') {
        DB.update(function (db) {
          db.invoices = db.invoices.filter(function (i) { return i.id !== op.invoiceId; });
        });
      } else if (op.op === 'payment') {
        DB.update(function (db) {
          var inv = db.invoices.find(function (i) { return i.id === op.invoiceId; });
          if (!inv) return;
          if (op.method === 'cash') inv.payments.cash = U.round2(Math.max(0, inv.payments.cash - op.amount));
          if (op.method === 'upi') inv.payments.upi = U.round2(Math.max(0, inv.payments.upi - op.amount));
          inv.paid = U.round2(inv.payments.cash + inv.payments.upi);
          inv.balance = U.round2(inv.total - inv.paid);
          inv.payments.credit = Math.max(0, inv.balance);
          inv.status = inv.balance <= 0.009 ? 'paid' : inv.paid > 0 ? 'partial' : 'credit';
        });
      } else if (op.op === 'credit') {
        DB.update(function (db) {
          var c = db.customers.find(function (x) { return x.id === op.cid; });
          if (c) c.credit = U.round2(c.credit + (op.amount || 0));
        });
      } else if (op.op === 'stock') {
        DB.update(function (db) {
          var p = db.products.find(function (x) { return x.id === op.pid; });
          if (p) p.stock = U.round2(Math.max(0, p.stock + (op.delta || 0)));
        });
      } else if (op.op === 'price') {
        DB.update(function (db) {
          var p = db.products.find(function (x) { return x.id === op.pid; });
          if (p) p.price = op.price;
        });
      } else if (op.op === 'expense') {
        DB.update(function (db) {
          db.expenses = db.expenses.filter(function (e) { return e.id !== op.expenseId; });
        });
      }
    } catch (e) { /* undo is best-effort, never blocks the UI */ }
  }

  return {
    onChange: onChange, mission: mission, start: start, build: build,
    approve: approve, reject: reject, undoMission: undoMission,
    undoOp: undoOp, serialise: serialise, reminderText: reminderText,
    weekFrom: weekFrom
  };
})();
