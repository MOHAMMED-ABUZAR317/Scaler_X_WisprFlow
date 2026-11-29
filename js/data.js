/* ============================================================
   BolBill — data layer (localStorage, seeded demo shop)
   Every read/write is wrapped in try/catch. If storage is
   unavailable the app keeps running in memory for the session.
   ============================================================ */

var DB = (function () {
  'use strict';
  var KEY = 'bolbill.v1';
  var memory = null; // session fallback when localStorage is blocked

  /* ---------- deterministic RNG so the demo looks the same ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- seed ---------- */
  function seed() {
    var rnd = mulberry32(20261129);
    var now = new Date();

    var suppliers = [
      { id: 'sup_1', name: 'Sri Balaji Wholesale Traders', phone: '9880011122',
        supplies: ['Rice', 'Sugar', 'Wheat flour', 'Toor dal', 'Salt', 'Turmeric', 'Poha', 'Rava', 'Chilli powder', 'Cumin seeds'] },
      { id: 'sup_2', name: 'Nandi Dairy & Oils', phone: '9945567890',
        supplies: ['Cooking oil', 'Milk', 'Eggs'] },
      { id: 'sup_3', name: 'Sree Traders (FMCG)', phone: '9633344556',
        supplies: ['Soap', 'Tea', 'Biscuits', 'Detergent', 'Toothpaste', 'Coffee', 'Matchbox'] }
    ];

    // 20 grocery items. price = GST-inclusive selling price.
    var P = [
      ['Rice', ['rice', 'chawal', 'chaval', 'biyyam', 'anna', 'raw rice'], 'kg', 60, 52, 40, 15, 5, 'sup_1'],
      ['Cooking oil', ['oil', 'tel', 'nune', 'cooking oil', 'sunflower oil'], 'litre', 150, 132, 8, 10, 5, 'sup_2'],
      ['Soap', ['soap', 'sabun', 'sabbu', 'soaps'], 'piece', 40, 32, 25, 10, 18, 'sup_3'],
      ['Sugar', ['sugar', 'cheeni', 'chini', 'panchadara'], 'kg', 45, 40, 30, 12, 5, 'sup_1'],
      ['Wheat flour', ['wheat flour', 'atta', 'aata', 'godhuma pindi'], 'kg', 42, 36, 6, 15, 5, 'sup_1'],
      ['Toor dal', ['toor dal', 'tur dal', 'arhar dal', 'dal', 'kandi pappu'], 'kg', 130, 115, 22, 8, 5, 'sup_1'],
      ['Tea', ['tea', 'chai', 'chaha', 'tea powder'], 'packet', 210, 185, 14, 6, 5, 'sup_3'],
      ['Salt', ['salt', 'namak', 'uppu'], 'kg', 22, 18, 35, 10, 5, 'sup_1'],
      ['Biscuits', ['biscuits', 'biscuit', 'parle', 'biskut'], 'packet', 30, 25, 48, 20, 18, 'sup_3'],
      ['Milk', ['milk', 'doodh', 'dudh', 'paalu', 'pal'], 'litre', 56, 50, 5, 20, 5, 'sup_2'],
      ['Turmeric', ['turmeric', 'haldi', 'pasupu'], 'packet', 28, 23, 18, 8, 5, 'sup_1'],
      ['Detergent', ['detergent', 'surf', 'washing powder'], 'packet', 120, 100, 3, 8, 18, 'sup_3'],
      ['Toothpaste', ['toothpaste', 'colgate', 'pepsodent'], 'piece', 95, 80, 12, 6, 18, 'sup_3'],
      ['Poha', ['poha', 'aval', 'atukulu', 'flattened rice'], 'kg', 55, 46, 16, 8, 5, 'sup_1'],
      ['Rava', ['rava', 'suji', 'sooji', 'upma rava'], 'kg', 48, 41, 20, 8, 5, 'sup_1'],
      ['Chilli powder', ['chilli powder', 'chili powder', 'mirch', 'karam', 'red chilli'], 'packet', 65, 55, 14, 6, 5, 'sup_1'],
      ['Coffee', ['coffee', 'filter coffee'], 'packet', 260, 230, 7, 5, 5, 'sup_3'],
      ['Cumin seeds', ['cumin', 'jeera', 'jeelakarra'], 'packet', 45, 38, 15, 6, 5, 'sup_1'],
      ['Matchbox', ['matchbox', 'match box', 'match', 'agarbatti'], 'piece', 5, 3.5, 60, 20, 18, 'sup_3'],
      ['Eggs', ['eggs', 'egg', 'ande', 'guddu', 'kodi guddu'], 'piece', 8, 6.5, 90, 30, 5, 'sup_2']
    ];

    var products = P.map(function (r, i) {
      return {
        id: 'p_' + (i + 1),
        name: r[0], aliases: r[1], unit: r[2],
        price: r[3], cost: r[4], stock: r[5], reorder: r[6],
        gstRate: r[7], supplierId: r[8],
        lastPurchase: r[4]
      };
    });

    var customers = [
      { id: 'c_1', name: 'Ramesh', phone: '9876543210', credit: 0, lang: 'te', note: 'Buys rice every week' },
      { id: 'c_2', name: 'Sunita', phone: '9822011122', credit: 0, lang: 'hi', note: 'Monthly grocery' },
      { id: 'c_3', name: 'Abdul', phone: '9900112233', credit: 0, lang: 'en', note: 'Tea shop owner' },
      { id: 'c_4', name: 'Lakshmi', phone: '9701122334', credit: 0, lang: 'te', note: 'Pays by UPI' },
      { id: 'c_5', name: 'Venkat', phone: '9848012345', credit: 0, lang: 'te', note: 'Neighbourhood regular' }
    ];

    /* ---- 30 past invoices over the last 14 days ---- */
    var invoices = [];
    var counter = 0;
    // 30 invoices over the last 14 days, with 3 of them TODAY so the
    // "How did my shop perform today?" mission always has real numbers.
    var orders = [];
    for (var k0 = 0; k0 < 3; k0++) orders.push({ day: 0, slot: k0 });
    for (var d = 1; d <= 13; d++) {
      var perDay = 2 + (d === 7 ? 1 : 0); // 2 per day, one busier day
      for (var k1 = 0; k1 < perDay; k1++) orders.push({ day: d, slot: k1 });
    }
    orders = orders.slice(0, 30);

    orders.forEach(function (o) {
      var ts = new Date(now.getTime());
      ts.setDate(ts.getDate() - o.day);
      ts.setHours(9 + o.slot * 5 + Math.floor(rnd() * 3), Math.floor(rnd() * 59), 0, 0);
      if (ts > now) {
        // keep it "today" even when the demo is opened early in the morning
        var fallback = new Date(now.getTime() - (o.slot + 1) * 7 * 60000);
        var dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 5, 0, 0);
        ts = fallback > dayStart ? fallback : dayStart;
      }

      var nItems = 1 + Math.floor(rnd() * 4);
      var picked = [];
      for (var i = 0; i < nItems; i++) {
        var p = products[Math.floor(rnd() * products.length)];
        if (picked.indexOf(p) >= 0) continue;
        picked.push(p);
      }
      var items = picked.map(function (p) {
        var q = p.unit === 'piece' ? 1 + Math.floor(rnd() * 6)
              : p.unit === 'packet' ? 1 + Math.floor(rnd() * 2)
              : 0.5 + Math.floor(rnd() * 4) / 2;
        return lineOf(p, q);
      });

      var tot = items.reduce(function (a, x) { return a + x.total; }, 0);
      var cust = rnd() < 0.42 ? customers[Math.floor(rnd() * customers.length)] : null;
      var method = rnd() < 0.35 ? 'cash' : rnd() < 0.75 ? 'upi' : 'credit';
      var paid = method === 'credit' ? 0 : Math.round(tot);
      if (cust) paid = Math.round(tot);            // identified customers pay fully in demo history
      var balance = Math.round((tot - paid) * 100) / 100;

      counter++;
      var inv = buildInvoice({
        no: 'BB-' + String(counter).padStart(4, '0'),
        ts: ts.toISOString(),
        customer: cust,
        walkInName: cust ? null : 'Walk-in',
        items: items,
        payments: { cash: method === 'cash' ? paid : 0, upi: method === 'upi' ? paid : 0, credit: balance },
        total: tot
      });
      invoices.push(inv);
      if (cust && balance > 0) cust.credit = Math.round((cust.credit + balance) * 100) / 100;
    });

    var customersFinal = customers.map(function (c) {
      // Give the demo customers a realistic spread of pending credit.
      if (c.id === 'c_2') c.credit = Math.max(c.credit, 450);
      if (c.id === 'c_3') c.credit = Math.max(c.credit, 260);
      if (c.id === 'c_5') c.credit = Math.max(c.credit, 120);
      return c;
    });

    function mkExpense(day, category, amount, note) {
      var e = new Date(now.getTime()); e.setDate(e.getDate() - day); e.setHours(18, 0, 0, 0);
      return { id: 'exp_' + day + '_' + category.slice(0, 3), date: e.toISOString(), category: category, amount: amount, note: note || '' };
    }
    var expenses = [
      mkExpense(0, 'Transport', 350, 'Tempo charges for stock delivery'),
      mkExpense(1, 'Electricity', 1200, 'Shop electricity bill'),
      mkExpense(3, 'Staff', 800, 'Daily wage - Kumar'),
      mkExpense(6, 'Staff', 800, 'Daily wage - Kumar'),
      mkExpense(9, 'Rent', 6000, 'Shop rent for the month')
    ];

    return {
      version: 1,
      shop: {
        name: 'Lakshmi General Store',
        owner: 'Lakshmi Devi',
        gstin: '36ABCDE1234F1Z5',
        phone: '9848012345',
        address: '12-3-45, Market Road, Kukatpally, Hyderabad 500072',
        language: 'en',
        theme: 'light'
      },
      products: products,
      customers: customersFinal,
      suppliers: suppliers,
      invoices: invoices,
      expenses: expenses,
      missions: [],
      payments: [],
      counter: { invoice: counter, mission: 0 },
      createdAt: now.toISOString()
    };
  }

  /** Build one invoice line with GST back-calculated from the inclusive price. */
  function lineOf(p, qty) {
    var total = Math.round(qty * p.price * 100) / 100;
    var rate = (p.gstRate || 0) / 100;
    var taxable = Math.round((total / (1 + rate)) * 100) / 100;
    var gst = Math.round((total - taxable) * 100) / 100;
    return {
      pid: p.id, name: p.name, qty: qty, unit: p.unit,
      price: p.price, gstRate: p.gstRate || 0,
      taxable: taxable, gst: gst, total: total
    };
  }

  /** Assemble invoice totals from lines + payments. */
  function buildInvoice(o) {
    var items = o.items.map(function (x) { return Object.assign({}, x); });
    var total = Math.round(items.reduce(function (a, x) { return a + x.total; }, 0) * 100) / 100;
    var taxable = Math.round(items.reduce(function (a, x) { return a + x.taxable; }, 0) * 100) / 100;
    var gst = Math.round((total - taxable) * 100) / 100;
    // Split GST per rate for the "GST breakdown" section.
    var byRate = {};
    items.forEach(function (x) {
      var k = String(x.gstRate);
      byRate[k] = byRate[k] || { rate: x.gstRate, taxable: 0, gst: 0 };
      byRate[k].taxable = Math.round((byRate[k].taxable + x.taxable) * 100) / 100;
      byRate[k].gst = Math.round((byRate[k].gst + x.gst) * 100) / 100;
    });
    var pay = o.payments || { cash: 0, upi: 0, credit: 0 };
    var paid = Math.round(((pay.cash || 0) + (pay.upi || 0)) * 100) / 100;
    var balance = Math.round((total - paid) * 100) / 100;
    return {
      id: o.id || U.uid('inv'),
      no: o.no,
      date: o.ts || new Date().toISOString(),
      customerId: o.customer ? o.customer.id : null,
      customerName: o.customer ? o.customer.name : (o.walkInName || 'Walk-in'),
      customerPhone: o.customer ? o.customer.phone : '',
      items: items,
      taxable: taxable,
      gst: gst,
      gstRates: Object.keys(byRate).map(function (k) { return byRate[k]; }),
      total: total,
      payments: { cash: Math.round((pay.cash || 0) * 100) / 100, upi: Math.round((pay.upi || 0) * 100) / 100, credit: Math.round(balance * 100) / 100 },
      paid: paid,
      balance: balance,
      status: balance <= 0 ? 'paid' : paid > 0 ? 'partial' : 'credit',
      source: o.source || 'demo'
    };
  }

  /* ---------- persistence ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var db = JSON.parse(raw);
        if (db && db.products && db.products.length) return db;
      }
    } catch (e) { /* storage blocked or corrupt — fall through to seed */ }
    var fresh = seed();
    save(fresh);
    return fresh;
  }

  function save(db) {
    memory = db;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      return false; // keep working from memory
    }
  }

  function reset() {
    memory = null;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    var fresh = seed();
    save(fresh);
    return fresh;
  }

  /* ---------- accessors ---------- */
  var state = null;
  function get() { if (!state) state = load(); return state; }
  function set(next) { state = next; save(next); return next; }
  /** Mutate the live state and persist. `fn` receives the state. */
  function update(fn) {
    var db = get();
    var r = fn(db);
    save(db);
    return r === undefined ? db : r;
  }
  function nextInvoiceNo() {
    var db = get();
    db.counter.invoice = (db.counter.invoice || 0) + 1;
    return 'BB-' + String(db.counter.invoice).padStart(4, '0');
  }

  return {
    KEY: KEY, seed: seed, load: load, save: save, reset: reset,
    get: get, set: set, update: update, nextInvoiceNo: nextInvoiceNo,
    buildInvoice: buildInvoice, lineOf: lineOf, clone: clone
  };
})();
