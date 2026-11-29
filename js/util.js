/* ============================================================
   BolBill — small shared utilities (formatting, ids, dates)
   ============================================================ */

const uid = (p = 'id') =>
  p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** Indian digit grouping: 1,00,000 */
const num = (n) => NF.format(round2(Number(n) || 0));

/** Rupee formatting — the ₹ symbol is used everywhere. */
const inr = (n) => '₹' + num(n);

const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Local calendar date as YYYY-MM-DD (never UTC-shifted). */
function dISO(d = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const todayISO = () => dISO(new Date());

function daysAgoISO(n, hour = 11, min = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, min, 0, 0);
  return d;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtTime(ts) {
  const d = new Date(ts);
  if (isNaN(d)) return '';
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ap}`;
}

function shortDate(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

const sum = (arr, f = (x) => x) => arr.reduce((a, b) => a + (Number(f(b)) || 0), 0);

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function debounce(fn, ms = 180) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

/** WhatsApp deep link with encoded text (opens the user's own WhatsApp). */
function waLink(phone, text) {
  const p = String(phone || '').replace(/[^0-9]/g, '');
  const withCC = p.length === 10 ? '91' + p : p;
  return `https://wa.me/${withCC}?text=${encodeURIComponent(text)}`;
}

const telLink = (phone) => 'tel:+91' + String(phone || '').replace(/[^0-9]/g, '').slice(-10);

window.U = { uid, round2, num, inr, esc, dISO, todayISO, daysAgoISO, fmtDate, fmtTime, shortDate, sum, clamp, debounce, waLink, telLink };
