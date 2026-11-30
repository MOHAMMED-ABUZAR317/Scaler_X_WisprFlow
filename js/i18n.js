/* ============================================================
   BolBill — i18n. Every UI label + spoken reply lives here.
   Format: key: [English, Hindi, Telugu]
   ============================================================ */

const LANGS = [
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'hi', label: 'हिंदी', speech: 'hi-IN' },
  { code: 'te', label: 'తెలుగు', speech: 'te-IN' },
];

const K = {
  // ---- brand / nav ----
  'brand.name': ['BolBill', 'बोलबिल', 'బోల్‌బిల్'],
  'brand.tagline': ['Speak, and the bill is done.', 'बोलो, और बिल हो गया।', 'చెప్పండి, బిల్లు అయిపోయింది.'],
  'brand.pitch': [
    'A voice-first AI shop manager for Indian small businesses. The shopkeeper manages the shop. BolBill manages the work.',
    'भारतीय छोटे कारोबार के लिए आवाज़ से चलने वाला AI शॉप मैनेजर। दुकानदार दुकान संभाले। BolBill काम संभाले।',
    'భారతీయ చిన్న వ్యాపారాల కోసం వాయిస్‌తో నడిచే AI షాప్ మేనేజర్. దుకాణదారుడు దుకాణం చూసుకుంటాడు. BolBill పని చూసుకుంటుంది.',
  ],
  'nav.home': ['Home', 'होम', 'హోమ్'],
  'nav.missions': ['Missions', 'मिशन', 'మిషన్లు'],
  'nav.stock': ['Stock', 'स्टॉक', 'స్టాక్'],
  'nav.customers': ['Customers', 'ग्राहक', 'కస్టమర్లు'],
  'nav.reports': ['Reports', 'रिपोर्ट', 'రిపోర్ట్లు'],
  'nav.invoices': ['Invoices', 'बिल', 'బిల్లులు'],
  'nav.suppliers': ['Suppliers', 'सप्लायर', 'సరఫరాదారులు'],
  'nav.settings': ['Settings', 'सेटिंग', 'సెట్టింగ్‌లు'],
  'nav.more': ['More', 'और', 'మరిన్ని'],

  // ---- home ----
  'home.greet': ['Hi, Technova team!', 'नमस्ते, {name}', 'నమస్తే, {name}'],
  'home.sub': [
    'Say what you need. I will plan it, do the safe parts, and ask before anything sensitive.',
    'जो चाहिए बोलिए। मैं योजना बनाऊँगा, सुरक्षित काम करूँगा, और संवेदनशील काम से पहले पूछूँगा।',
    'మీకు ఏం కావాలో చెప్పండి. నేను ప్లాన్ చేసి, సురక్షితమైన పనులు చేసి, సున్నితమైన వాటికి ముందు అడుగుతాను.',
  ],
  'home.mic': ['Tap and speak', 'दबाइए और बोलिए', 'నొక్కి మాట్లాడండి'],
  'home.listening': ['Listening…', 'सुन रहा हूँ…', 'వింటున్నాను…'],
  'home.micStop': ['Stop listening', 'सुनना बंद करें', 'వినడం ఆపండి'],
  'home.command': ['Your command', 'आपका आदेश', 'మీ ఆదేశం'],
  'home.placeholder': [
    'e.g. Ramesh bought 2 kg rice, 1 litre oil and 3 soaps',
    'जैसे: रमेश ने 2 किलो चावल, 1 लीटर तेल और 3 साबुन खरीदे',
    'ఉదా: రమేష్ 2 కిలో బియ్యం, 1 లీటర్ నూనె, 3 సబ్బులు కొన్నాడు',
  ],
  'home.run': ['Run', 'चलाएँ', 'నడపండి'],
  'home.examples': ['Try a command', 'एक आदेश आज़माएँ', 'ఒక ఆదేశం ప్రయత్నించండి'],
  'home.plan': ['Mission Plan', 'मिशन प्लान', 'మిషన్ ప్లాన్'],
  'home.planEmpty': [
    'No mission running. Your step-by-step plan will appear here.',
    'कोई मिशन नहीं चल रहा। आपका स्टेप-बाय-स्टेप प्लान यहाँ दिखेगा।',
    'మిషన్ అమలులో లేదు. మీ స్టెప్-బై-స్టెప్ ప్లాన్ ఇక్కడ కనిపిస్తుంది.',
  ],
  'home.latest': ['Latest mission', 'पिछला मिशन', 'చివరి మిషన్'],
  'home.note': [
    'AI actions are always confirmed by you.',
    'AI के हर काम की पुष्टि आप करते हैं।',
    'AI పనులను ఎప్పుడూ మీరే నిర్ధారిస్తారు.',
  ],
  'home.offline': ['Offline shell ready', 'ऑफ़लाइन शेल तैयार', 'ఆఫ్‌లైన్ షెల్ సిద్ధం'],

  // ---- buttons / common ----
  'btn.approve': ['Approve', 'मंज़ूर करें', 'ఆమోదించండి'],
  'btn.edit': ['Edit', 'बदलें', 'మార్చండి'],
  'btn.reject': ['Reject', 'रद्द करें', 'తిరస్కరించండి'],
  'btn.undo': ['Undo', 'वापस लें', 'వెనక్కి'],
  'btn.undone': ['Undone', 'वापस लिया', 'వెనక్కి తీసుకున్నారు'],
  'btn.print': ['Print / Save PDF', 'प्रिंट / PDF सेव', 'ప్రింట్ / PDF సేవ్'],
  'btn.whatsapp': ['Send on WhatsApp', 'व्हाट्सएप पर भेजें', 'వాట్సాప్‌లో పంపండి'],
  'btn.call': ['Call', 'कॉल करें', 'కాల్ చేయండి'],
  'btn.save': ['Save', 'सेव करें', 'సేవ్ చేయండి'],
  'btn.cancel': ['Cancel', 'रद्द', 'రద్దు'],
  'btn.add': ['Add', 'जोड़ें', 'జోడించండి'],
  'btn.search': ['Search', 'खोजें', 'వెతకండి'],
  'btn.reset': ['Reset demo data', 'डेमो डेटा रीसेट', 'డెమో డేటా రీసెట్'],
  'btn.install': ['Install app', 'ऐप इंस्टॉल करें', 'యాప్ ఇన్‌స్టాల్'],
  'btn.installed': ['App installed', 'ऐप इंस्टॉल है', 'యాప్ ఇన్‌స్టాల్ అయింది'],
  'btn.close': ['Close', 'बंद करें', 'మూసివేయండి'],
  'btn.back': ['Back', 'वापस', 'వెనక్కి'],
  'btn.speak': ['Speak summary', 'सारांश बोलें', 'సారాంశం చెప్పండి'],
  'btn.receipt': ['Receipt', 'रसीद', 'రసీదు'],
  'btn.view': ['View', 'देखें', 'చూడండి'],
  'btn.new': ['New', 'नया', 'కొత్తది'],
  'btn.order': ['Draft order', 'ड्राफ्ट ऑर्डर', 'డ్రాఫ్ట్ ఆర్డర్'],

  // ---- status ----
  'st.pending': ['Pending', 'बाकी', 'పెండింగ్'],
  'st.running': ['Running', 'चल रहा', 'జరుగుతోంది'],
  'st.done': ['Done', 'पूरा', 'పూర్తయింది'],
  'st.approval': ['Needs approval', 'मंज़ूरी चाहिए', 'ఆమోదం కావాలి'],
  'st.rejected': ['Rejected', 'रद्द', 'తిరస్కరించారు'],
  'st.failed': ['Failed', 'नहीं हुआ', 'విఫలమైంది'],
  'st.cancelled': ['Cancelled', 'रद्द', 'రద్దు'],
  'st.paid': ['Paid', 'चुका', 'చెల్లించారు'],
  'st.credit': ['Credit', 'उधार', 'క్రೆడिट్'],
  'st.low': ['Low', 'कम', 'తక్కువ'],
  'st.ok': ['OK', 'ठीक', 'బాగుంది'],

  // ---- mission plan step titles ----
  'step.findCustomer': ['Find customer {name}', 'ग्राहक {name} खोजें', 'కస్టమర్ {name} కనుగొనండి'],
  'step.lookupPrices': ['Look up product prices', 'प्रोडक्ट के दाम देखें', 'ఉత్పత్తి ధరలు చూడండి'],
  'step.calcTotal': ['Calculate total', 'कुल जोड़ निकालें', 'మొత్తం లెక్కించండి'],
  'step.makeInvoice': ['Generate GST invoice', 'GST बिल बनाएँ', 'GST బిల్లు తయారు చేయండి'],
  'step.recordPayment': ['Record {amount} by {method}', '{amount} {method} दर्ज करें', '{amount} {method} నమోదు చేయండి'],
  'step.addCredit': ['Add remaining {amount} to {name}\'s credit', 'बाकी {amount} {name} के उधार में जोड़ें', 'మిగిలిన {amount} {name} క్రెడిట్‌కు జోడించండి'],
  'step.reduceStock': ['Reduce stock for {count} items', '{count} आइटम का स्टॉक घटाएँ', '{count} వస్తువుల స్టాక్ తగ్గించండి'],
  'step.sendReceipt': ['Prepare WhatsApp receipt for {name}', '{name} के लिए व्हाट्सएप रसीद तैयार करें', '{name} కోసం వాట్సాప్ రసీదు సిద్ధం చేయండి'],
  'step.scanStock': ['Scan stock against reorder level', 'रीऑर्डर लेवल से स्टॉक मिलाएँ', 'రీఆర్డర్ స్థాయితో స్టాక్ చూడండి'],
  'step.trend': ['Compare with sales trend and last purchase price', 'बिक्री ट्रेंड और पिछले खरीद दाम से तुलना', 'అమ్మకాల ట్రెండ్, చివరి కొనుగోలు ధరతో పోల్చండి'],
  'step.groupSupplier': ['Group needed items by supplier', 'ज़रूरी आइटम सप्लायर के हिसाब से बाँटें', 'అవసరమైన వస్తువులను సరఫరాదారుల వారీగా కలపండి'],
  'step.suggestQty': ['Suggest quantities', 'मात्रा सुझाएँ', 'పరిమాణాలు సూచించండి'],
  'step.draftPO': ['Draft purchase order per supplier', 'हर सप्लायर के लिए ड्राफ्ट ऑर्डर', 'ప్రతి సరఫరాదారుకు డ్రాఫ్ట్ ఆర్డర్'],
  'step.sendOrders': ['Send orders to suppliers', 'सप्लायर को ऑर्डर भेजें', 'సరఫరాదారులకు ఆర్డర్లు పంపండి'],
  'step.readSales': ['Read today\'s invoices', 'आज के बिल पढ़ें', 'నేటి బిల్లులు చదవండి'],
  'step.splitPayments': ['Split cash, UPI and credit', 'कैश, UPI और उधार बाँटें', 'నగదు, UPI, క్రెడిట్ విభజించండి'],
  'step.expenses': ['Add expenses', 'खर्च जोड़ें', 'ఖర్చులు కలపండి'],
  'step.profit': ['Estimate profit', 'मुनाफ़ा अनुमान', 'లాభం అంచనా'],
  'step.topItems': ['Find top 5 items', 'टॉप 5 आइटम', 'టాప్ 5 వస్తువులు'],
  'step.pendingCredit': ['List pending customer credit', 'बाकी ग्राहक उधार', 'మిగిలిన కస్టమర్ క్రెడిట్'],
  'step.lowStock': ['Low-stock warnings', 'कम स्टॉक चेतावनी', 'తక్కువ స్టాక్ హెచ్చరికలు'],
  'step.actionsDone': ['List actions completed today', 'आज के पूरे काम', 'నేటి పూర్తయిన పనులు'],
  'step.listDebtors': ['List customers with credit', 'उधार वाले ग्राहक', 'క్రెడిట్ ఉన్న కస్టమర్లు'],
  'step.draftReminders': ['Draft a polite reminder each', 'हर ग्राहक के लिए विनम्र संदेश', 'ప్రతి ఒక్కరికి మర్యాదగా రిమైండర్'],
  'step.sendReminders': ['Send reminders', 'रिमाइंडर भेजें', 'రిమైండర్లు పంపండి'],
  'step.addStock': ['Add {qty} {unit} {name} to stock', 'स्टॉक में {qty} {unit} {name} जोड़ें', 'స్టాక్‌కు {qty} {unit} {name} జోడించండి'],
  'step.answerBalance': ['Read {name}\'s balance', '{name} का बकाया पढ़ें', '{name} బాకీ చదవండి'],
  'step.recordPaid': ['Record {amount} payment from {name}', '{name} से {amount} जमा करें', '{name} నుండి {amount} నమోదు చేయండి'],
  'step.stockLeft': ['Check {name} stock', '{name} का स्टॉक देखें', '{name} స్టాక్ చూడండి'],
  'step.changePrice': ['Change {name} price to {price}', '{name} का दाम {price} करें', '{name} ధర {price} చేయండి'],
  'step.addExpense': ['Add expense {amount} ({category})', 'खर्च {amount} जोड़ें ({category})', 'ఖర్చు {amount} జోడించండి ({category})'],

  // ---- mission results / speech ----
  'res.saleReady': [
    'Bill {no} ready for {total}. {upi} received by UPI. Remaining {credit} added to {name}\'s credit. Stock updated.',
    'बिल {no} तैयार, कुल {total}। {upi} UPI से मिले। बाकी {credit} {name} के उधार में जोड़ दिए। स्टॉक अपडेट हो गया।',
    'బిల్లు {no} సిద్ధం, మొత్తం {total}. {upi} UPI ద్వారా వచ్చింది. మిగిలిన {credit} {name} క్రెడిట్‌కు జోడించారు. స్టాక్ అప్‌డేట్ అయింది.',
  ],
  'res.sendReceipt': [
    'Shall I send the receipt on WhatsApp?',
    'क्या रसीद व्हाट्सएप पर भेजूँ?',
    'రసీదును వాట్సాప్‌లో పంపాలా?',
  ],
  'res.receiptSent': ['WhatsApp opened with the receipt.', 'व्हाट्सएप रसीद के साथ खुल गया।', 'రసీదుతో వాట్సాప్ తెరిచింది.'],
  'res.restock': [
    '{count} items need restocking across {suppliers} suppliers. Draft orders are ready. Nothing has been sent.',
    '{count} आइटম कम हैं, {suppliers} सप्लायर के लिए ड्राफ्ट ऑर्डर तैयार है। कुछ नहीं भेजा गया।',
    '{count} వస్తువులు తక్కువగా ఉన్నాయి, {suppliers} సరఫరాదారులకు డ్రాఫ్ట్ ఆర్డర్లు సిద్ధం. ఏమీ పంపలేదు.',
  ],
  'res.ordersReady': ['Orders opened in WhatsApp. Review and press send there.', 'ऑर्डर व्हाट्सएप में खुले। वहाँ जाँच कर भेजें।', 'ఆర్డర్లు వాట్సాప్‌లో తెరిచాయి. అక్కడ చూసి పంపండి.'],
  'res.report': [
    'Today: {sales} from {bills} bills. Estimated profit {profit}. {credit} is pending from customers.',
    'आज: {bills} बिलों से {sales}। अनुमानित मुनाफ़ा {profit}। ग्राहकों से {credit} बाकी।',
    'ఈరోజు: {bills} బిల్లుల నుండి {sales}. అంచనా లాభం {profit}. కస్టమర్ల నుండి {credit} బాకీ.',
  ],
  'res.reminders': ['{count} customers have pending credit. Reminder drafts are ready.', '{count} ग्राहकों का उधार बाकी है। रिमाइंडर तैयार हैं।', '{count} కస్టమర్లకు బాకీ ఉంది. రిమైండర్లు సిద్ధం.'],
  'res.remindersSent': ['Reminders opened in WhatsApp.', 'रिमाइंडर व्हाट्सएप में खुले।', 'రిమైंडర్లు వాట్సాప్‌లో తెరిచాయి.'],
  'res.stockAdded': ['{name} stock is now {stock} {unit}.', '{name} का स्टॉक अब {stock} {unit} है।', '{name} స్టాక్ ఇప్పుడు {stock} {unit}.'],
  'res.balance': ['{name} has {amount} pending.', '{name} का {amount} बाकी है।', '{name} కు {amount} బాకీ ఉంది.'],
  'res.paid': ['{amount} payment recorded for {name}. Pending is now {balance}.', '{name} से {amount} जमा दर्ज। अब बाकी {balance}।', '{name} నుండి {amount} నమోదైంది. ఇప్పుడు బాకీ {balance}.'],
  'res.stockLeft': ['{name}: {stock} {unit} left. Reorder level {reorder}.', '{name}: {stock} {unit} बाकी। रीऑर्डर लेवल {reorder}।', '{name}: {stock} {unit} మిగిలింది. రీఆర్డర్ స్థాయి {reorder}.'],
  'res.price': ['{name} price changed from {old} to {new}.', '{name} का दाम {old} से {new} हुआ।', '{name} ధర {old} నుండి {new}కి మారింది.'],
  'res.expense': ['Expense {amount} added for {category}.', '{category} का खर्च {amount} जोड़ा।', '{category} ఖర్చు {amount} జోడించారు.'],
  'res.rejected': ['Step rejected. Nothing was changed.', 'कदम रद्द। कुछ नहीं बदला।', 'దశ తిరస్కరించబడింది. ఏమీ మారలేదు.'],

  // ---- clarify ----
  'cl.whichProduct': ['Which product do you mean: {options}?', 'कौन सा प्रोडक्ट: {options}?', 'ఏ ఉత్పత్తి: {options}?'],
  'cl.howMuch': ['How much {name}?', '{name} कितना?', '{name} ఎంత?'],
  'cl.whichCustomer': ['Which customer?', 'कौन सा ग्राहक?', 'ఏ కస్టమర్?'],
  'cl.didNotGet': ['I did not understand that. Please use the text box or try an example.', 'समझ नहीं आया। टेक्स्ट बॉक्स या उदाहरण आज़माएँ।', 'అర్థం కాలేదు. టెక్స్ట్ బాక్స్ లేదా ఉదాహరణ ప్రయత్నించండి.'],
  'cl.nothingFound': ['No matching product found.', 'कोई प्रोडक्ट नहीं मिला।', 'సరిపోయే ఉత్పత్తి లేదు.'],

  // ---- stock ----
  'stock.title': ['Stock', 'स्टॉक', 'స్టాక్'],
  'stock.searchPh': ['Search item', 'आइटम खोजें', 'వస్తువు వెతకండి'],
  'stock.lowOnly': ['Only low stock', 'सिर्फ़ कम स्टॉक', 'తక్కువ స్టాక్ మాత్రమే'],
  'stock.item': ['Item', 'आइटम', 'వస్తువు'],
  'stock.unit': ['Unit', 'इकाई', 'యూనిట్'],
  'stock.price': ['Price (incl. GST)', 'दाम (GST सहित)', 'ధర (GST కలిపి)'],
  'stock.qty': ['Stock', 'स्टॉक', 'స్టాక్'],
  'stock.reorder': ['Reorder level', 'रीऑर्डर लेवल', 'రీఆర్డర్ స్థాయి'],
  'stock.lastBuy': ['Last buy', 'पिछली खरीद', 'చివరి కొనుగోలు'],
  'stock.supplier': ['Supplier', 'सप्लायर', 'సరఫరాదారు'],
  'stock.value': ['Stock value', 'स्टॉक मूल्य', 'స్టాక్ విలువ'],
  'stock.addItem': ['Add item', 'आइटम जोड़ें', 'వస్తువు జోడించండి'],
  'stock.editItem': ['Edit item', 'आइटम बदलें', 'వస్తువు మార్చండి'],
  'stock.name': ['Name', 'नाम', 'పేరు'],
  'stock.aliases': ['Aliases (comma separated)', 'दूसरे नाम (कॉमा से अलग)', 'ఇతర పేర్లు (కామాతో)'],
  'stock.lowCount': ['{n} items at or below reorder level', '{n} आइटम रीऑर्डर लेवल पर या नीचे', '{n} వస్తువులు రీఆర్డర్ స్థాయిలో లేదా కింద'],

  // ---- customers ----
  'cust.title': ['Customers', 'ग्राहक', 'కస్టమర్లు'],
  'cust.add': ['Add customer', 'ग्राहक जोड़ें', 'కస్టమర్ జోడించండి'],
  'cust.name': ['Name', 'नाम', 'పేరు'],
  'cust.phone': ['Phone', 'फ़ोन', 'ఫోన్'],
  'cust.credit': ['Credit balance', 'उधार बाकी', 'క్రెడిట్ బాకీ'],
  'cust.ledger': ['Ledger', 'खाता', 'లెడ్జర్'],
  'cust.totalPending': ['Total pending credit', 'कुल बाकी उधार', 'మొత్తం బాకీ'],
  'cust.settle': ['Received payment', 'भुगतान मिला', 'చెల్లింపు వచ్చింది'],
  'cust.noCredit': ['No pending credit.', 'कोई उधार बाकी नहीं।', 'బాకీ లేదు.'],
  'cust.remind': ['Draft reminder', 'रिमाइंडर बनाएँ', 'రిమైండర్ తయారు చేయండి'],
  'cust.searchPh': ['Search customer', 'ग्राहक खोजें', 'కస్టమర్ వెతకండి'],

  // ---- invoices ----
  'inv.title': ['Invoices', 'बिल', 'బిల్లులు'],
  'inv.no': ['Invoice', 'बिल नं.', 'బిల్లు నం.'],
  'inv.date': ['Date', 'तारीख', 'తేదీ'],
  'inv.customer': ['Customer', 'ग्राहक', 'కస్టమర్'],
  'inv.items': ['Items', 'आइटम', 'వస్తువులు'],
  'inv.subtotal': ['Taxable value', 'कर योग्य मूल्य', 'పన్ను విలువ'],
  'inv.gst': ['GST', 'GST', 'GST'],
  'inv.total': ['Total', 'कुल', 'మొత్తం'],
  'inv.paid': ['Paid', 'जमा', 'చెల్లించారు'],
  'inv.balance': ['Balance', 'बाकी', 'బాకీ'],
  'inv.walkin': ['Walk-in', 'वॉक-इन', 'వాక్-ఇన్'],
  'inv.searchPh': ['Search bill no. or customer', 'बिल नं. या ग्राहक खोजें', 'బిల్లు నం. లేదా కస్టమర్ వెతకండి'],
  'inv.share': ['Share on WhatsApp', 'व्हाट्सएप पर भेजें', 'వాట్సాప్‌లో పంపండి'],
  'inv.gstin': ['GSTIN', 'GSTIN', 'GSTIN'],

  // ---- reports ----
  'rep.title': ['Reports', 'रिपोर्ट', 'రిపోర్ట్లు'],
  'rep.today': ['Today', 'आज', 'ఈరోజు'],
  'rep.week': ['Last 7 days', 'पिछले 7 दिन', 'గత 7 రోజులు'],
  'rep.sales': ['Total sales', 'कुल बिक्री', 'మొత్తం అమ్మకాలు'],
  'rep.bills': ['Bills', 'बिल', 'బిల్లులు'],
  'rep.cash': ['Cash', 'नगद', 'నగదు'],
  'rep.upi': ['UPI', 'UPI', 'UPI'],
  'rep.credit': ['Credit given', 'उधार दिया', 'ఇచ్చిన క్రెడిట్'],
  'rep.expenses': ['Expenses', 'खर्च', 'ఖర్చులు'],
  'rep.profit': ['Estimated profit', 'अनुमानित मुनाफ़ा', 'అంచనా లాభం'],
  'rep.top': ['Top 5 items', 'टॉप 5 आइटम', 'టాప్ 5 వస్తువులు'],
  'rep.pending': ['Pending customer credit', 'ग्राहकों का बाकी उधार', 'కస్టమర్ బాకీ'],
  'rep.lowStock': ['Low-stock warnings', 'कम स्टॉक चेतावनी', 'తక్కువ స్టాక్ హెచ్చరికలు'],
  'rep.actions': ['Actions completed today', 'आज पूरे हुए काम', 'నేటి పూర్తయిన పనులు'],
  'rep.chart': ['Sales by day', 'रोज़ की बिक्री', 'రోజువారీ అమ్మకాలు'],
  'rep.noData': ['No data for this period.', 'इस अवधि का डेटा नहीं।', 'ఈ కాలానికి డేటా లేదు.'],
  'rep.qty': ['Qty', 'मात्रा', 'పరిమాణం'],
  'rep.revenue': ['Revenue', 'आमदनी', 'ఆదాయం'],
  'rep.profitNote': [
    'Estimated from selling price minus last purchase price, minus expenses.',
    'बिक्री दाम में से पिछला खरीद दाम घटाकर, खर्च घटाकर अनुमानित।',
    'అమ్మకం ధర నుండి చివరి కొనుగోలు ధర, ఖర్చులు తీసి అంచనా.',
  ],

  // ---- suppliers ----
  'sup.title': ['Suppliers', 'सप्लायर', 'సరఫరాదారులు'],
  'sup.products': ['Supplies', 'सप्लाई', 'సరఫరా'],
  'sup.rates': ['Last rates', 'पिछले दाम', 'చివరి ధరలు'],
  'sup.po': ['Purchase order', 'खरीद ऑर्डर', 'కొనుగోలు ఆర్డర్'],
  'sup.poItems': ['Items to order', 'ऑर्डर आइटम', 'ఆర్డర్ వస్తువులు'],
  'sup.total': ['Order value', 'ऑर्डर मूल्य', 'ఆర్డర్ విలువ'],

  // ---- settings ----
  'set.title': ['Settings', 'सेटिंग', 'సెట్టింగ్‌లు'],
  'set.shop': ['Shop details', 'दुकान की जानकारी', 'దుకాణ వివరాలు'],
  'set.shopName': ['Shop name', 'दुकान का नाम', 'దుకాణం పేరు'],
  'set.owner': ['Owner', 'मालिक', 'యజమాని'],
  'set.gstin': ['GSTIN', 'GSTIN', 'GSTIN'],
  'set.phone': ['Phone', 'फ़ोन', 'ఫోన్'],
  'set.address': ['Address', 'पता', 'చిరునామా'],
  'set.language': ['Language', 'भाषा', 'భాష'],
  'set.theme': ['Theme', 'थीम', 'థీమ్'],
  'set.light': ['Light', 'लाइट', 'లైట్'],
  'set.dark': ['Dark', 'डार्क', 'డార్క్'],
  'set.install': ['Install as app', 'ऐप की तरह इंस्टॉल', 'యాప్‌గా ఇన్‌స్టాల్'],
  'set.installHint': [
    'Open the browser menu and choose "Add to Home screen" to install on Android. On desktop use the install icon in the address bar.',
    'Android पर ब्राउज़र मेन्यू से "Add to Home screen" चुनें। डेस्कटॉप पर एड्रेस बार के इंस्टॉल आइकन का उपयोग करें।',
    'Androidలో బ్రౌజర్ మెనూలో "Add to Home screen" ఎంచుకోండి. డెస్క్‌టాప్‌లో అడ్రస్ బార్ ఇన్‌స్టాల్ ఐకాన్ వాడండి.',
  ],
  'set.resetHint': ['This clears everything and restores the demo shop.', 'यह सब मिटाकर डेमो दुकान लौटाता है।', 'ఇది అన్నీ తొలగించి డెమో షాప్ తిరిగి ఇస్తుంది.'],
  'set.resetDone': ['Demo data restored.', 'डेमो डेटा लौट आया।', 'డెమో డేటా తిరిగి వచ్చింది.'],
  'set.about': ['About BolBill', 'BolBill के बारे में', 'BolBill గురించి'],
  'set.dataLocal': ['All data is stored on this device in localStorage.', 'सारा डेटा इस डिवाइस के localStorage में है।', 'మొత్తం డేటా ఈ పరికరంలోని localStorageలో ఉంది.'],

  // ---- missions screen ----
  'mis.title': ['Mission Centre', 'मिशन सेंटर', 'మిషన్ సెంటర్'],
  'mis.current': ['Running mission', 'चल रहा मिशन', 'జరుగుతున్న మిషన్'],
  'mis.history': ['Mission history', 'मिशन इतिहास', 'మిషన్ చరిత్ర'],
  'mis.empty': ['No missions yet. Say something on Home.', 'अभी कोई मिशन नहीं। होम पर बोलिए।', 'ఇంకా మిషన్లు లేవు. హోమ్‌లో చెప్పండి.'],
  'mis.steps': ['steps', 'कदम', 'దశలు'],
  'mis.result': ['Result', 'नतीजा', 'ఫలితం'],
  'mis.approveAll': ['Approve step', 'कदम मंज़ूर करें', 'దశ ఆమోదించండి'],
  'mis.editQty': ['Edit quantities', 'मात्रा बदलें', 'పరిమాణాలు మార్చండి'],

  // ---- toasts / speech ----
  'toast.saved': ['Saved', 'सेव हो गया', 'సేవ్ అయింది'],
  'toast.error': ['Could not save. Storage may be full.', 'सेव नहीं हुआ। स्टोरेज भरा हो सकता है।', 'సేవ్ కాలేదు. స్టోరేజ్ నిండి ఉండవచ్చు.'],
  'toast.noSpeech': ['Voice input is not available in this browser. Please type your command.', 'इस ब्राउज़र में आवाज़ इनपुट नहीं है। कृपया आदेश टाइप करें।', 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ లేదు. దయచేసి టైప్ చేయండి.'],
  'toast.micDenied': ['Microphone permission was denied. You can type instead.', 'माइक्रोफ़ोन की अनुमति नहीं मिली। आप टाइप कर सकते हैं।', 'మైక్రోఫోన్ అనుమతి లేదు. టైప్ చేయవచ్చు.'],
  'toast.noMatch': ['I did not catch that. Please try again.', 'सुनाई नहीं दिया। फिर कोशिश करें।', 'వినిపించలేదు. మళ్లీ ప్రయత్నించండి.'],
  'toast.noVoiceOut': ['Voice reply is not available in this browser.', 'इस ब्राउज़र में आवाज़ जवाब नहीं है।', 'ఈ బ్రౌజర్‌లో వాయిస్ రిప్లై లేదు.'],
};

/** Translate a key. Falls back to English, then the key itself. */
function t(key, vars, lang) {
  const row = K[key];
  const code = lang || 'en';
  const idx = code === 'hi' ? 1 : code === 'te' ? 2 : 0;
  let s = row ? row[idx] || row[0] : key;
  if (vars) for (const k in vars) s = s.replaceAll('{' + k + '}', vars[k]);
  return s;
}

const speechCode = (lang) => (LANGS.find((l) => l.code === lang) || LANGS[0]).speech;

window.I18N = { LANGS, t, speechCode };
