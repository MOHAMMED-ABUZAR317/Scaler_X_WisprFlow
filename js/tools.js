/* ============================================================
   BolBill — Tool modules
   Each tool is a small module with clearly defined functions and
   permissions:
     READ  : allowed automatically
     DRAFT : allowed automatically (nothing leaves the device)
     ACT   : allowed automatically (reversible, has undo info)
     SENSITIVE : orchestrator must pause for approval
   Every function returns {ok, data, undo[]} and never throws.
   ============================================================ */

/* ---------------------------- CASHIER ---------------------------- */
var Cashier = (function () {
  'use strict';
  var module = { name: 'Cashier', permissions: { read: true, draft: true, act: true } };

  /** Price lookup for cart items -> invoice lines (GST back-calculated). */
  module.priceItems = function (items) {
    var prices = [], total = 0;
    items.forEach(function (it) {
      var p = Stock.byId(it.pid) || Stock.byName(it.name);
      if (!p) { prices.push({ pid: it.pid, name: it.name, missing: true }); return; }
      var line = DB.lineOf(p, it.qty);
      prices.push(line);
      total += line.total;
    });
    total = U.round2(total);
    return { ok: true, data: { lines: prices, total: total } };
  };

  /** Create the invoice (draft or final) and store it. Auto-allowed. */
  module.createInvoice = function (opts) {
    var db = DB.get();
    var cust = opts.customerId ? Customer.byId(opts.customerId) : null;
    var lines = opts.lines;
    var no = DB.nextInvoiceNo();
    var inv = DB.buildInvoice({
      no: no,
      ts: new Date().toISOString(),
      customer: cust,
      walkInName: opts.walkInName || (cust ? null : 'Walk-in'),
      items: lines,
      payments: opts.payments || { cash: 0, upi: 0, credit: 0 },
      source: 'mission'
    });
    db.invoices.push(inv);
    DB.save(db);
    return { ok: true, data: inv, undo: [{ op: 'invoice', invoiceId: inv.id }] };
  };

  /** Record a payment against an existing invoice. */
  module.recordPayment = function (invoiceId, amount, method) {
    var db = DB.get();
    var inv = db.invoices.find(function (x) { return x.id === invoiceId; });
    if (!inv) return { ok: false, error: 'invoice-not-found' };
    var amt = U.round2(amount);
    if (method === 'cash') inv.payments.cash = U.round2(inv.payments.cash + amt);
    else if (method === 'upi') inv.payments.upi = U.round2(inv.payments.upi + amt);
    inv.paid = U.round2(inv.payments.cash + inv.payments.upi);
    inv.balance = U.round2(inv.total - inv.paid);
    inv.payments.credit = Math.max(0, inv.balance);
    inv.status = inv.balance <= 0.009 ? 'paid' : inv.paid > 0 ? 'partial' : 'credit';
    db.payments.push({ id: U.uid('pay'), invoiceId: inv.id, amount: amt, method: method, at: new Date().toISOString() });
    DB.save(db);
    return { ok: true, data: inv, undo: [{ op: 'payment', invoiceId: inv.id, amount: amt, method: method }] };
  };

  module.byId = function (id) { return DB.get().invoices.find(function (x) { return x.id === id; }) || null; };

  module.list = function () {
    return DB.get().invoices.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  };

  module.inRange = function (fromISO, toISO) {
    return module.list().filter(function (i) {
      var d = U.dISO(new Date(i.date));
      return (!fromISO || d >= fromISO) && (!toISO || d <= toISO);
    });
  };

  /** Plain-text receipt used for WhatsApp and for speech. */
  module.receiptText = function (inv) {
    var db = DB.get();
    var L = db.shop;
    var lines = inv.items.map(function (x) {
      return '• ' + x.name + ' ' + x.qty + ' ' + x.unit + ' × ' + U.inr(x.price) + ' = ' + U.inr(x.total);
    }).join('\n');
    var pay = [];
    if (inv.payments.cash > 0) pay.push('Cash ' + U.inr(inv.payments.cash));
    if (inv.payments.upi > 0) pay.push('UPI ' + U.inr(inv.payments.upi));
    if (inv.payments.credit > 0) pay.push('Credit ' + U.inr(inv.payments.credit));
    return [
      '*' + L.name + '*',
      L.address,
      'GSTIN: ' + L.gstin,
      '------------------------------',
      'Bill: ' + inv.no + '   ' + U.fmtDate(inv.date) + ' ' + U.fmtTime(inv.date),
      'Customer: ' + inv.customerName,
      '------------------------------',
      lines,
      '------------------------------',
      'Taxable: ' + U.inr(inv.taxable),
      'GST: ' + U.inr(inv.gst),
      '*Total: ' + U.inr(inv.total) + '*',
      'Paid: ' + (pay.length ? pay.join(' + ') : '₹0'),
      inv.balance > 0 ? '*Balance: ' + U.inr(inv.balance) + '*' : 'Fully paid. Thank you!',
      '------------------------------',
      'Thank you! Bol do, bill ho gaya.'
    ].join('\n');
  };

  return module;
})();

/* ----------------------------- STOCK ----------------------------- */
var Stock = (function () {
  'use strict';
  var module = { name: 'Stock', permissions: { read: true, act: true, price: false /* sensitive */ } };

  module.all = function () {
    return DB.get().products.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
  };
  module.byId = function (id) { return DB.get().products.find(function (p) { return p.id === id; }) || null; };
  module.byName = function (name) {
    var n = String(name || '').toLowerCase();
    return DB.get().products.find(function (p) {
      return p.name.toLowerCase() === n || (p.aliases || []).indexOf(n) >= 0;
    }) || null;
  };
  module.low = function () {
    return DB.get().products.filter(function (p) { return p.stock <= p.reorder; });
  };
  module.value = function () {
    return DB.get().products.reduce(function (a, p) { return a + p.stock * p.cost; }, 0);
  };

  /** delta can be negative (sale) or positive (goods received). */
  module.adjust = function (pid, delta) {
    var db = DB.get();
    var p = db.products.find(function (x) { return x.id === pid; });
    if (!p) return { ok: false, error: 'product-not-found' };
    var before = p.stock;
    p.stock = U.round2(Math.max(0, p.stock + delta));
    DB.save(db);
    return { ok: true, data: { product: p, before: before, after: p.stock }, undo: [{ op: 'stock', pid: pid, delta: -delta }] };
  };

  /** Price change is sensitive — the orchestrator asks first, then calls this. */
  module.setPrice = function (pid, price) {
    var db = DB.get();
    var p = db.products.find(function (x) { return x.id === pid; });
    if (!p) return { ok: false, error: 'product-not-found' };
    var old = p.price;
    p.price = U.round2(price);
    DB.save(db);
    return { ok: true, data: { product: p, old: old, now: p.price }, undo: [{ op: 'price', pid: pid, price: old }] };
  };

  module.upsert = function (rec) {
    var db = DB.get();
    if (rec.id) {
      var i = db.products.findIndex(function (x) { return x.id === rec.id; });
      if (i >= 0) { db.products[i] = Object.assign(db.products[i], rec); DB.save(db); return { ok: true, data: db.products[i] }; }
    }
    var p = Object.assign({
      id: U.uid('p'), name: '', aliases: [], unit: 'piece', price: 0, cost: 0,
      stock: 0, reorder: 5, gstRate: 5, supplierId: (db.suppliers[0] || {}).id, lastPurchase: 0
    }, rec);
    p.aliases = Array.isArray(p.aliases) ? p.aliases : String(p.aliases || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    db.products.push(p);
    DB.save(db);
    return { ok: true, data: p };
  };

  /** Sales velocity per day over the last 14 days (for restock quantities). */
  module.velocity = function (pid, days) {
    var d = days || 14;
    var from = new Date(); from.setDate(from.getDate() - d);
    var qty = 0;
    DB.get().invoices.forEach(function (inv) {
      if (new Date(inv.date) < from) return;
      inv.items.forEach(function (it) { if (it.pid === pid) qty += it.qty; });
    });
    return U.round2(qty / d);
  };

  return module;
})();

/* --------------------------- CUSTOMERS --------------------------- */
var Customer = (function () {
  'use strict';
  var module = { name: 'Customer', permissions: { read: true, act: true } };

  module.all = function () { return DB.get().customers.slice(); };
  module.byId = function (id) { return DB.get().customers.find(function (c) { return c.id === id; }) || null; };
  module.byName = function (name) {
    var n = String(name || '').toLowerCase().trim();
    return DB.get().customers.find(function (c) {
      return c.name.toLowerCase() === n || c.name.toLowerCase().split(' ')[0] === n ||
        (c.phone || '').slice(-10) === n.replace(/[^0-9]/g, '');
    }) || null;
  };
  module.debtors = function () {
    return DB.get().customers.filter(function (c) { return c.credit > 0.009; })
      .sort(function (a, b) { return b.credit - a.credit; });
  };
  module.totalCredit = function () {
    return U.round2(DB.get().customers.reduce(function (a, c) { return a + c.credit; }, 0));
  };

  module.addCredit = function (cid, amount) {
    var db = DB.get();
    var c = db.customers.find(function (x) { return x.id === cid; });
    if (!c) return { ok: false, error: 'customer-not-found' };
    c.credit = U.round2(c.credit + amount);
    DB.save(db);
    return { ok: true, data: c, undo: [{ op: 'credit', cid: cid, amount: -amount }] };
  };

  module.upsert = function (rec) {
    var db = DB.get();
    if (rec.id) {
      var i = db.customers.findIndex(function (x) { return x.id === rec.id; });
      if (i >= 0) { db.customers[i] = Object.assign(db.customers[i], rec); DB.save(db); return { ok: true, data: db.customers[i] }; }
    }
    var c = Object.assign({ id: U.uid('c'), name: '', phone: '', credit: 0, lang: db.shop.language || 'en', note: '' }, rec);
    db.customers.push(c);
    DB.save(db);
    return { ok: true, data: c };
  };

  /** Customer ledger: invoices + payments touching this customer. */
  module.ledger = function (cid) {
    var db = DB.get();
    var rows = [];
    db.invoices.forEach(function (inv) {
      if (inv.customerId !== cid) return;
      rows.push({ date: inv.date, type: 'Bill ' + inv.no, debit: inv.total, credit: 0, ref: inv.id });
      var paid = inv.paid || 0;
      if (paid > 0) rows.push({ date: inv.date, type: 'Payment', debit: 0, credit: paid, ref: inv.id });
    });
    db.payments.forEach(function (p) {
      var inv = db.invoices.find(function (x) { return x.id === p.invoiceId; });
      if (!inv || inv.customerId !== cid) return;
      if (!inv.paid) return;
    });
    return rows.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  };

  return module;
})();

/* --------------------------- SUPPLIERS --------------------------- */
var Supplier = (function () {
  'use strict';
  var module = { name: 'Supplier', permissions: { read: true, draft: true, act: false /* orders are sensitive */ } };

  module.all = function () { return DB.get().suppliers.slice(); };
  module.byId = function (id) { return DB.get().suppliers.find(function (s) { return s.id === id; }) || null; };

  /** Suggested order quantity: cover 14 days of sales, at least to 2x reorder. */
  module.suggestQty = function (p) {
    var v = Stock.velocity(p.id, 14);
    var cover = Math.ceil(v * 14);
    var minTop = p.reorder * 2;
    var need = Math.max(cover, minTop) - p.stock;
    need = Math.max(need, p.reorder);
    // round to a friendly pack size
    if (p.unit === 'kg' || p.unit === 'litre') need = Math.ceil(need / 5) * 5;
    else need = Math.ceil(need / 6) * 6;
    return Math.max(need, 1);
  };

  /** Group low-stock items by supplier and draft one PO per supplier. */
  module.draftOrders = function () {
    var low = Stock.low();
    var groups = {};
    low.forEach(function (p) {
      var sid = p.supplierId || 'sup_1';
      groups[sid] = groups[sid] || [];
      groups[sid].push({
        pid: p.id, name: p.name, unit: p.unit, stock: p.stock, reorder: p.reorder,
        lastPrice: p.lastPurchase, suggestedQty: module.suggestQty(p), qty: module.suggestQty(p),
        velocity: Stock.velocity(p.id, 14)
      });
    });
    return DB.get().suppliers.filter(function (s) { return groups[s.id]; }).map(function (s) {
      var items = groups[s.id];
      return {
        supplierId: s.id, supplierName: s.name, phone: s.phone,
        items: items,
        total: U.round2(items.reduce(function (a, x) { return a + x.qty * x.lastPrice; }, 0))
      };
    });
  };

  module.poText = function (order) {
    var db = DB.get();
    var lines = order.items.map(function (x, i) {
      return (i + 1) + '. ' + x.name + ' — ' + x.qty + ' ' + x.unit + ' (current stock ' + x.stock + ')';
    }).join('\n');
    return [
      'Namaste ' + order.supplierName + ',',
      '',
      'Please send the following stock to ' + db.shop.name + ':',
      lines,
      '',
      'Estimated value: ' + U.inr(order.total) + ' (at last purchase rates)',
      'Delivery: shop address, ' + db.shop.address,
      '',
      'Thank you — ' + db.shop.owner + ', ' + db.shop.name
    ].join('\n');
  };

  return module;
})();

/* ---------------------------- FINANCE ---------------------------- */
var Finance = (function () {
  'use strict';
  var module = { name: 'Finance', permissions: { read: true, act: true } };

  module.addExpense = function (amount, category, note) {
    var db = DB.get();
    var e = { id: U.uid('exp'), date: new Date().toISOString(), category: category || 'Other', amount: U.round2(amount), note: note || '' };
    db.expenses.push(e);
    DB.save(db);
    return { ok: true, data: e, undo: [{ op: 'expense', expenseId: e.id }] };
  };

  module.expensesInRange = function (fromISO, toISO) {
    return DB.get().expenses.filter(function (e) {
      var d = U.dISO(new Date(e.date));
      return (!fromISO || d >= fromISO) && (!toISO || d <= toISO);
    });
  };

  /** Gross margin on goods sold = sum(qty * (price - lastPurchasePrice)). */
  module.grossMargin = function (invoices) {
    var m = 0;
    invoices.forEach(function (inv) {
      inv.items.forEach(function (it) {
        var p = Stock.byId(it.pid);
        var cost = p ? (p.lastPurchase || p.cost || 0) : it.price * 0.8;
        m += it.qty * (it.price - cost);
      });
    });
    return U.round2(m);
  };

  module.report = function (fromISO, toISO) {
    var invs = Cashier.inRange(fromISO, toISO);
    var sales = U.round2(invs.reduce(function (a, i) { return a + i.total; }, 0));
    var cash = U.round2(invs.reduce(function (a, i) { return a + i.payments.cash; }, 0));
    var upi = U.round2(invs.reduce(function (a, i) { return a + i.payments.upi; }, 0));
    var credit = U.round2(invs.reduce(function (a, i) { return a + (i.payments.credit || 0); }, 0));
    var exps = module.expensesInRange(fromISO, toISO);
    var expenseTotal = U.round2(exps.reduce(function (a, e) { return a + e.amount; }, 0));
    var margin = module.grossMargin(invs);
    var profit = U.round2(margin - expenseTotal);

    var itemMap = {};
    invs.forEach(function (inv) {
      inv.items.forEach(function (it) {
        var k = it.name;
        itemMap[k] = itemMap[k] || { name: k, qty: 0, revenue: 0, unit: it.unit };
        itemMap[k].qty = U.round2(itemMap[k].qty + it.qty);
        itemMap[k].revenue = U.round2(itemMap[k].revenue + it.total);
      });
    });
    var top = Object.keys(itemMap).map(function (k) { return itemMap[k]; })
      .sort(function (a, b) { return b.revenue - a.revenue; }).slice(0, 5);

    // daily series for the chart
    var byDay = {};
    invs.forEach(function (inv) {
      var d = U.dISO(new Date(inv.date));
      byDay[d] = U.round2((byDay[d] || 0) + inv.total);
    });

    return {
      from: fromISO, to: toISO, count: invs.length,
      sales: sales, cash: cash, upi: upi, credit: credit,
      expenses: expenseTotal, expenseList: exps,
      margin: margin, profit: profit,
      top: top, byDay: byDay,
      pendingCredit: Customer.totalCredit(),
      lowStock: Stock.low(),
      invoices: invs
    };
  };

  module.todayActions = function () {
    var today = U.todayISO();
    return DB.get().missions.filter(function (m) {
      return U.dISO(new Date(m.createdAt)) === today && m.status !== 'cancelled';
    });
  };

  return module;
})();

/* ------------------------- permission table ---------------------- */
var Permissions = {
  auto: ['read', 'calculate', 'draft-invoice', 'draft-order', 'add-stock', 'record-payment', 'add-expense'],
  needsApproval: ['send-message', 'place-order', 'change-price', 'write-off-credit', 'delete-record'],
  isSensitive: function (kind) { return this.needsApproval.indexOf(kind) >= 0; }
};

window.Tools = { Cashier: Cashier, Stock: Stock, Customer: Customer, Supplier: Supplier, Finance: Finance, Permissions: Permissions };
