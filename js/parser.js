/* ============================================================
   BolBill — rule based intent parser
   Understands English, Hindi, Telugu and Hinglish, digits and
   number words, and asks ONE clarifying question when unsure.
   No external AI, no network. Pure functions, easy to test.
   ============================================================ */

var Parser = (function () {
  'use strict';

  /* ---------- number words (en / hi / te) ---------- */
  var NUM_WORDS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
    ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chah: 6, chhe: 6,
    che: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20,
    pachees: 25, tees: 30, chalees: 40, pachas: 50, pachaas: 50, sattar: 70,
    assi: 80, nabbe: 90, sau: 100, hazar: 1000, dedh: 1.5, adha: 0.5, aadha: 0.5,
    okati: 1, oka: 1, rendu: 2, moodu: 3, mudu: 3, moodhu: 3, naalugu: 4, nalugu: 4,
    aidu: 5, aaru: 6, edu: 7, enimidi: 8, tommidi: 9, padi: 10,
    padihenu: 15, iruvai: 20, muppai: 30, nalabhai: 40, yabhai: 50, aravai: 60,
    debbhai: 70, enabhai: 80, tombhai: 90, vanda: 100, velu: 1000,
    // Devanagari words
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'सात': 7,
    'आठ': 8, 'नौ': 9, 'दस': 10, 'बीस': 20, 'पचास': 50, 'सौ': 100,
    'డెభై': 70, 'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'ఎనభై': 80
  };

  /* ---------- units ---------- */
  var UNITS = {
    kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg',
    'किलो': 'kg', 'కిలో': 'kg', 'కిలోలు': 'kg', 'కేజీ': 'kg',
    litre: 'litre', litres: 'litre', liter: 'litre', liters: 'litre', ltr: 'litre',
    'लीटर': 'litre', 'లీటర్': 'litre', 'లీటర్లు': 'litre',
    g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
    piece: 'piece', pieces: 'piece', pcs: 'piece', pc: 'piece', nag: 'piece', nos: 'piece',
    packet: 'packet', packets: 'packet', pack: 'packet', pkt: 'packet',
    'पैकेट': 'packet', 'ప్యాకెట్': 'packet', 'ప్యాకెట్లు': 'packet'
  };

  /* ---------- native script synonyms ---------- */
  var SYNONYMS = {
    'चावल': 'rice', 'బియ్యం': 'rice', 'अन्न': 'rice', 'బియ్యము': 'rice',
    'तेल': 'oil', 'నూనె': 'oil', 'साबुन': 'soap', 'సబ్బు': 'soap', 'సబ్బులు': 'soap',
    'चीनी': 'sugar', 'చక్కెర': 'sugar', 'पनीर': 'sugar',
    'आटा': 'wheat flour', 'గోధుమ పిండి': 'wheat flour',
    'दाल': 'toor dal', 'కంది పప్పు': 'toor dal', 'పప్పు': 'toor dal',
    'चाय': 'tea', 'టీ': 'tea', 'नमक': 'salt', 'ఉప్పు': 'salt',
    'बिस्किट': 'biscuits', 'బిస్కెట్': 'biscuits', 'బిస్కెట్లు': 'biscuits',
    'दूध': 'milk', 'పాలు': 'milk', 'हल्दी': 'turmeric', 'పసుపు': 'turmeric',
    'सर्फ': 'detergent', 'టూత్‌పేస్ట్': 'toothpaste',
    'पोहा': 'poha', 'పోహా': 'poha', 'रवा': 'rava', 'రవ్వ': 'rava',
    'मिर्च': 'chilli powder', 'మిర్చి': 'chilli powder',
    'कॉफी': 'coffee', 'కాఫీ': 'coffee', 'जीरा': 'cumin seeds', 'జీలకర్ర': 'cumin seeds',
    'माचिस': 'matchbox', 'అగ్గిపెట్టె': 'matchbox', 'अंडा': 'eggs', 'గుడ్డు': 'eggs',
    'గుడ్లు': 'eggs', 'अंडे': 'eggs'
  };

  /* ---------- native script customer names ---------- */
  var NAME_MAP = {
    'रमेश': 'ramesh', 'सुनीता': 'sunita', 'अब्दुल': 'abdul', 'लक्ष्मी': 'lakshmi', 'वेंकट': 'venkat',
    'రమేష్': 'ramesh', 'సునీత': 'sunita', 'అబ్దుల్': 'abdul', 'లక్ష్మి': 'lakshmi', 'వెంకట్': 'venkat',
    'रामेश': 'ramesh', 'వెంకట': 'venkat'
  };

  var DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
                 '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4', '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9' };

  function norm(s) {
    var out = String(s || '');
    out = out.replace(/[०१२३४५६७८९౦౧౨౩౪౫౬౭౮౯]/g, function (d) { return DIGITS[d] || d; });
    out = out.toLowerCase()
      .replace(/[₹]/g, ' rs ')
      .replace(/[.,;:!?"'’“”()\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return out;
  }

  /** Swap native-script names for their Latin form so matching is simple. */
  function translit(text) {
    var out = text;
    Object.keys(NAME_MAP).forEach(function (k) { out = out.split(k).join(' ' + NAME_MAP[k] + ' '); });
    return out.replace(/\s+/g, ' ').trim();
  }

  function isNumTok(tok) {
    if (/^\d+(\.\d+)?$/.test(tok)) return parseFloat(tok);
    if (NUM_WORDS[tok] !== undefined) return NUM_WORDS[tok];
    var m = tok.match(/^(\d+(?:\.\d+)?)(kg|kgs|kilo|kilos|litre|liter|ltr|pcs|pc|g|gm|packet|pkt)$/);
    if (m) return parseFloat(m[1]);
    return null;
  }
  function unitOf(tok) {
    if (UNITS[tok]) return UNITS[tok];
    var m = tok.match(/^(\d+(?:\.\d+)?)(kg|kgs|kilo|kilos|litre|liter|ltr|pcs|pc|g|gm|packet|pkt)$/);
    return m ? UNITS[m[2]] : null;
  }

  function has(text, words) {
    for (var i = 0; i < words.length; i++) if (text.indexOf(words[i]) >= 0) return true;
    return false;
  }

  /** All product mentions (longest alias wins), with their text index. */
  function findProducts(text, db) {
    return db.products.map(function (p) {
      function bump(x, by) { return Math.round(x * 100 + by) / 100; }
      var names = (p.aliases || []).concat([p.name.toLowerCase()]);
      var keys = names.map(function (x) { return String(x).toLowerCase(); });
      Object.keys(SYNONYMS).forEach(function (k) {
        if (keys.indexOf(String(SYNONYMS[k]).toLowerCase()) >= 0) names.push(k);
      });
      var best = null;
      names.forEach(function (n) {
        var needle = String(n).toLowerCase().trim();
        if (!needle) return;
        // word-boundary match; optional plural "s"
        var re = new RegExp('(^|[^\\p{L}\\p{N}])(' + needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?)(?=[^\\p{L}\\p{N}]|$)', 'iu');
        var m = text.match(re);
        if (m) {
          var idx = m.index + m[1].length;
          if (!best || needle.length > best.len) best = { index: idx, len: needle.length, word: m[2] };
        }
      });
      if (!best) return null;
      var res = { product: p, index: best.index, word: best.word };
      res.end = best.index + best.word.length;
      return res;
    }).filter(function (x) { return x !== null; })
      .sort(function (a, b) { return a.index - b.index; });
  }

  /** Read a quantity + unit out of a text span (last number wins). */
  function readQty(span) {
    var toks = String(span || '').split(/\s+/).filter(Boolean);
    var qty = null, unit = null;
    for (var i = toks.length - 1; i >= 0; i--) {
      var tk = toks[i].replace(/[^\p{L}\p{N}.]/gu, '');
      if (!tk) continue;
      var u = unitOf(tk);
      if (u && !unit) { unit = u; continue; }
      var n = isNumTok(tk);
      if (n !== null && qty === null) { qty = n; break; }
    }
    return { qty: qty, unit: unit };
  }

  /**
   * Segment-based item extraction: each product owns the text between the
   * previous product and itself, so "3 soaps" never steals "1 litre" from oil.
   */
  function extractItems(text, db) {
    var hits = findProducts(text, db);
    var items = [], prevEnd = 0, seen = {};
    hits.forEach(function (h, i) {
      if (seen[h.product.id]) { prevEnd = Math.max(prevEnd, h.end); return; }
      var next = (i + 1 < hits.length) ? hits[i + 1].index : text.length;
      var beforeSpan = text.slice(prevEnd, h.index);
      var afterSpan = text.slice(h.end, Math.max(h.end, next));
      var q = readQty(beforeSpan);
      if (q.qty === null) { var q2 = readQty(afterSpan); q.qty = q2.qty; q.unit = q.unit || q2.unit; }
      items.push({ product: h.product, qty: q.qty, unit: q.unit || h.product.unit });
      seen[h.product.id] = true;
      prevEnd = h.end;
    });
    return items;
  }

  function findCustomer(text, db) {
    var found = [];
    db.customers.forEach(function (c) {
      var first = c.name.toLowerCase().split(' ')[0];
      var re = new RegExp('(^|[^\\p{L}\\p{N}])' + first + '(?=[^\\p{L}\\p{N}]|$)', 'iu');
      if (re.test(text)) found.push(c);
    });
    return found;
  }

  function moneyIn(text) {
    var m = text.match(/(?:rs|rupees|rupee|rupaye|rupay|रुपये|रुपए|రూపాయలు|రూపాయి)\s*(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]);
    m = text.match(/(\d+(?:\.\d+)?)\s*(?:rs|rupees|rupee|rupaye|rupay|रुपये|रुपए|రూపాయలు)/);
    if (m) return parseFloat(m[1]);
    return null;
  }

  function methodOf(text) {
    if (has(text, ['upi', 'gpay', 'g pay', 'google pay', 'phonepe', 'phone pe', 'paytm', 'online', 'యూపీఐ'])) return 'upi';
    if (has(text, ['cash', 'nagad', 'नगद', 'నగదు', 'rokda', 'नकद'])) return 'cash';
    return null;
  }

  /* ------------------------------ parse ------------------------------ */
  function parse(raw, db) {
    var base = norm(raw);
    if (!base) return { intent: 'unknown', confidence: 0 };
    var text = translit(base);

    var custs = findCustomer(text, db);
    var items = extractItems(text, db);
    var prods = items.map(function (i) { return i.product; });
    var amount = moneyIn(text) !== null ? moneyIn(text) : null;
    var method = methodOf(text);

    // A sale verb anywhere means the command is a billing mission, not a
    // read-only question ("update stock and send his receipt" is not a stock query).
    var saleVerbs = ['bought', 'buy', 'kharida', 'kharide', 'kharid', 'kharido', 'liya', 'liye', 'ले', 'लिया', 'खरीद',
                     'konnadu', 'konnanu', 'koni', 'కొన్న', 'bill', 'बिल', 'బిల్లు', 'invoice', 'receipt',
                     'udhaar', 'udhar', 'उधार', 'అప్పు', 'becha', 'bech', 'credit me', 'credit mein'];
    var saleVerb = has(text, saleVerbs) || has(text, ['credit']);

    /* ---- Mission B: restock ---- */
    var orderAsk = has(text, ['order', 'ऑर्डर', 'ఆర్డర్', 'buy', 'kharid', 'खरीद', 'ఖరీదు']);
    if (has(text, ['restock', 'reorder', 're-stock', 'kam stock', 'khatam', 'khatm', 'खत्म', 'स्टॉक खत्म',
                   'stock check', 'stock dekho', 'stock చూడు', 'स्टॉक देख', 'स्टాక్ చూడ']) ||
        (has(text, ['supplier', 'suppliers', 'सप्लायर', 'సరఫరాదారు', 'వ్యాపారి']) && orderAsk)) {
      if (!has(text, ['add', 'जोड़', 'జోడించ'])) return { intent: 'restock', confidence: 0.95, entities: {} };
    }

    /* ---- Mission D: payment reminders ---- */
    if (has(text, ['remind', 'reminder', 'रिमाइंड', 'याद दिला', 'రిమైండర్', 'గుర్తు చేయ', 'yaad dila'])) {
      return { intent: 'reminders', confidence: 0.92, entities: {} };
    }
    if (has(text, ['pending', 'baki', 'बाकी', 'బాకీ', 'udhaar wale', 'उधार वाले']) &&
        has(text, ['customer', 'customers', 'ग्राहक', 'కస్టమర్', 'payment', 'paisa', 'पैसा', 'డబ్బు']) &&
        !items.length) {
      return { intent: 'reminders', confidence: 0.85, entities: {} };
    }

    /* ---- Mission C: daily report ---- */
    if (has(text, ['how did', 'how is my shop', 'perform', 'performance', 'report', 'summary',
                   'sales today', 'aaj ki bikri', 'aaj ka', 'आज की बिक्री', 'रिपोर्ट', 'రిపోర్ట్',
                   'నివేదిక', 'ఈరోజు అమ్మకాలు', 'day close', 'how much did i sell', 'kitni bikri'])) {
      if (!has(text, ['balance', 'बाकी', 'బాకీ', 'left', 'bacha', 'बचा']) && !items.length) {
        var range = has(text, ['week', 'weekly', 'hafta', 'हफ्ते', 'వారం', '7 days', 'seven days']) ? 'week' : 'today';
        return { intent: 'report', confidence: 0.92, entities: {}, range: range };
      }
    }

    /* ---- price change (sensitive) ---- */
    if (has(text, ['price', 'rate', 'दाम', 'कीमत', 'ధర', 'రేట్']) && (has(text, ['change', 'set', 'make', 'badal', 'बदल', 'మార్చ', 'to ']) || /\bto\s+\d/.test(text))) {
      if (!items.length) return { intent: 'changePrice', confidence: 0.4, entities: {}, clarify: { type: 'product' } };
      if (items.length > 1) return { intent: 'changePrice', confidence: 0.4, entities: {}, clarify: { type: 'product', options: prods.map(function (p) { return p.name; }) } };
      var pm = text.match(/(?:to|₹|rs|रुपये)\s*(\d+(?:\.\d+)?)/);
      var np = pm ? parseFloat(pm[1]) : amount;
      return {
        intent: 'changePrice', confidence: 0.9,
        entities: { product: prods[0], price: np },
        clarify: np === null ? { type: 'amount' } : null
      };
    }

    /* ---- add expense ---- */
    if (has(text, ['expense', 'kharch', 'kharcha', 'खर्च', 'ఖర్చు'])) {
      var cat = 'Other';
      if (has(text, ['electricity', 'बिजली', 'కరెంట్', 'current bill'])) cat = 'Electricity';
      else if (has(text, ['transport', 'tempo', 'गाड़ी', 'రవాణా', 'delivery'])) cat = 'Transport';
      else if (has(text, ['staff', 'salary', 'wage', 'मजदूरी', 'జీతం'])) cat = 'Staff';
      else if (has(text, ['rent', 'किराया', 'అద్దె'])) cat = 'Rent';
      var am = text.match(/(\d+(?:\.\d+)?)/);
      var amt = am ? parseFloat(am[1]) : null;
      return { intent: 'addExpense', confidence: amt ? 0.9 : 0.4, entities: { amount: amt, category: cat }, clarify: amt === null ? { type: 'amount' } : null };
    }

    /* ---- add stock ---- */
    if (has(text, ['stock', 'स्टॉक', 'స్టాక్', 'స్టాక్‌లో']) &&
        (has(text, ['add', 'jod', 'जोड़', 'जोड़ो', 'జోడించ', 'increase', 'badha', 'बढ़ा', 'aaya', 'aa gaya', 'received', 'mil gaya', 'आया', 'वచ్చింది']) || /\+/.test(text))) {
      if (!items.length) return { intent: 'addStock', confidence: 0.5, clarify: { type: 'product' } };
      if (items.length > 1) return { intent: 'addStock', confidence: 0.5, clarify: { type: 'product', options: prods.map(function (p) { return p.name; }) } };
      if (items[0].qty === null) return { intent: 'addStock', confidence: 0.5, entities: { product: prods[0] }, clarify: { type: 'qty', product: prods[0] } };
      return { intent: 'addStock', confidence: 0.95, entities: { product: prods[0], qty: items[0].qty, unit: items[0].unit } };
    }

    /* ---- customer paid ---- */
    if (custs.length && has(text, ['paid', 'pay ', 'diya', 'de diya', 'jama', 'चुका', 'दिया', 'जमा', 'చెల్లించ', 'జమ', 'settle', 'clear', 'de diye'])) {
      if (custs.length > 1) return { intent: 'customerPaid', confidence: 0.5, clarify: { type: 'customer' } };
      return {
        intent: 'customerPaid', confidence: 0.9,
        entities: { customer: custs[0], amount: amount !== null ? amount : 0, method: method || 'cash' },
        clarify: amount === null ? { type: 'amount' } : null
      };
    }

    /* ---- balance question ---- */
    if (!saleVerb && custs.length && (has(text, ['balance', 'baki', 'बाकी', 'బాకీ', 'owe', 'khata', 'खाता', 'how much', 'kitna', 'कितना', 'ఎంత']) || /\?/.test(raw))) {
      if (custs.length > 1) return { intent: 'balance', confidence: 0.5, clarify: { type: 'customer' } };
      return { intent: 'balance', confidence: 0.92, entities: { customer: custs[0] } };
    }

    /* ---- stock left question ---- */
    if (!saleVerb && items.length && has(text, ['how much', 'kitna', 'kitni', 'left', 'bacha', 'बचा', 'कितना', 'ఎంత', 'మిగిల', 'in stock', 'stock left', 'stock mein', 'स्टॉक में', 'స్టాక్‌లో'])) {
      if (items.length > 1) return { intent: 'stockLeft', confidence: 0.5, clarify: { type: 'product', options: prods.map(function (p) { return p.name; }) } };
      return { intent: 'stockLeft', confidence: 0.9, entities: { product: prods[0] } };
    }

    /* ---- Mission A: sale / billing ---- */
    var isSale = saleVerb;

    if (isSale || (items.length && custs.length && items.some(function (i) { return i.qty; }))) {
      var known = items.filter(function (i) { return i.qty !== null && i.qty > 0; });
      var missingQty = items.filter(function (i) { return !i.qty; });
      if (!known.length) {
        if (missingQty.length) return { intent: 'sale', confidence: 0.5, entities: { customer: custs[0] || null }, clarify: { type: 'qty', product: missingQty[0].product } };
        return { intent: 'sale', confidence: 0.5, entities: { customer: custs[0] || null }, clarify: { type: 'items' } };
      }
      if (missingQty.length) {
        return {
          intent: 'sale', confidence: 0.45,
          entities: { customer: custs[0] || null, items: known.map(function (i) { return { product: i.product, qty: i.qty, unit: i.unit }; }) },
          clarify: { type: 'qty', product: missingQty[0].product }
        };
      }
      var walkIn = has(text, ['walk in', 'walkin', 'cash customer', 'no customer', 'without customer', 'ग्राहक नहीं']);
      if (!custs.length && !walkIn) {
        return { intent: 'sale', confidence: 0.5, entities: { items: known.map(function (i) { return { product: i.product, qty: i.qty, unit: i.unit }; }) }, clarify: { type: 'customer' } };
      }
      if (custs.length > 1) return { intent: 'sale', confidence: 0.4, clarify: { type: 'customer' } };

      var saleItems = known.map(function (i) { return { product: i.product, qty: i.qty, unit: i.unit }; });

      // "record 200 rupees UPI" / "cash 100 liya"
      var upi = null, cash = null;
      var payRe = /(\d+(?:\.\d+)?)\s*(?:rupees|rupee|rs|rupaye|rupay|रुपये|रुपए|రూపాయలు)?\s*(?:by|via|se|through|ka|का)?\s*(upi|gpay|g pay|google pay|phonepe|phone pe|paytm|online|cash|nagad|नगद|నగదు|नकद)/;
      var pm2 = text.match(payRe);
      if (pm2) {
        var val = parseFloat(pm2[1]);
        if (/cash|nagad|नगद|నగదు|नकद/.test(pm2[2])) cash = val; else upi = val;
      }
      var creditRest = /(rest|remaining|baki|baaki|बाकी|మిగిలిన|balance|baaki).*(credit|udhaar|udhar|khata|उधार|అప్పు)/.test(text) ||
                       /(credit|udhaar|udhar|khata|उधार|అప్పు)\s*(mein|me|में|లో|pe|par)/.test(text);

      return {
        intent: 'sale', confidence: 0.95,
        entities: {
          customer: custs[0] || null,
          items: saleItems,
          upi: upi, cash: cash,
          creditRest: creditRest,
          sendReceipt: has(text, ['whatsapp', 'whats app', 'व्हाट्सएप', 'వాట్సాప్', 'send', 'bhej', 'भेज', 'పంప', 'receipt bhejo']),
          method: method
        }
      };
    }

    /* ---- product + qty but no verb: assume a sale, ask who ---- */
    if (items.length && items.some(function (i) { return i.qty; }) && !custs.length) {
      return {
        intent: 'sale', confidence: 0.4,
        entities: { items: items.filter(function (i) { return i.qty; }).map(function (i) { return { product: i.product, qty: i.qty, unit: i.unit }; }) },
        clarify: { type: 'customer' }
      };
    }

    return { intent: 'unknown', confidence: 0 };
  }

  return {
    parse: parse, norm: norm, translit: translit, extractItems: extractItems,
    findProducts: findProducts, findCustomer: findCustomer, readQty: readQty,
    NUM_WORDS: NUM_WORDS, UNITS: UNITS, SYNONYMS: SYNONYMS
  };
})();
