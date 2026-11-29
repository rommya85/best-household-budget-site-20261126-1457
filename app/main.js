// Buku Kas v3 — logika aplikasi. Semua data tersimpan di localStorage
// perangkat ini, per bulan (September–November 2026) plus tujuan menabung
// keluarga. Tidak ada permintaan jaringan: situs jalan penuh dari file-nya
// sendiri.

import {
  CATEGORIES, DAYS_IN_MONTH, MONTH_LABELS, MONTH_ORDER,
  SEED_BUDGETS, SEED_GOALS, SEED_MONTHS,
} from './data.js';

const STORE_KEY = 'bukukas:v3';
const STORE_KEY_V2 = 'bukukas:v2';
const STORE_KEY_V1 = 'bukukas:v1';
const DEFAULT_MONTH = '2026-11';

const idr = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
});
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- state ----------
function freshSeed() {
  const months = {};
  for (const key of MONTH_ORDER) {
    months[key] = {
      transactions: structuredClone(SEED_MONTHS[key].transactions),
      budgets: { ...SEED_MONTHS[key].budgets },
    };
  }
  return {
    currentMonth: DEFAULT_MONTH,
    months,
    goals: structuredClone(SEED_GOALS),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.currentMonth === 'string' && typeof parsed.months === 'object') {
        // Lengkapi bulan yang hilang (mis. state lama yang belum punya satu bulan).
        for (const key of MONTH_ORDER) {
          if (!parsed.months[key]) {
            parsed.months[key] = {
              transactions: structuredClone(SEED_MONTHS[key].transactions),
              budgets: { ...SEED_MONTHS[key].budgets },
            };
          }
        }
        if (!Array.isArray(parsed.goals)) parsed.goals = structuredClone(SEED_GOALS);
        return parsed;
      }
    }
    // Migrasi dari v2: bulan-bulan v2 dibawa utuh, tujuan disemai baru.
    const v2Raw = localStorage.getItem(STORE_KEY_V2);
    if (v2Raw) {
      const old = JSON.parse(v2Raw);
      if (typeof old.currentMonth === 'string' && typeof old.months === 'object') {
        const seeded = freshSeed();
        seeded.currentMonth = MONTH_ORDER.includes(old.currentMonth) ? old.currentMonth : DEFAULT_MONTH;
        seeded.months = old.months;
        for (const key of MONTH_ORDER) {
          if (!seeded.months[key]) {
            seeded.months[key] = {
              transactions: structuredClone(SEED_MONTHS[key].transactions),
              budgets: { ...SEED_MONTHS[key].budgets },
            };
          }
        }
        return seeded;
      }
    }
    // Migrasi dari v1: data November v1 menjadi bulan November di v3.
    const oldRaw = localStorage.getItem(STORE_KEY_V1);
    if (oldRaw) {
      const old = JSON.parse(oldRaw);
      if (Array.isArray(old.transactions) && typeof old.budgets === 'object') {
        const seeded = freshSeed();
        seeded.months['2026-11'] = {
          transactions: old.transactions,
          budgets: old.budgets,
        };
        return seeded;
      }
    }
  } catch {
    // rusak atau tidak bisa dibaca — mulai dari data contoh
  }
  return null;
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    toast('Penyimpanan penuh — perubahan terakhir tidak tersimpan.');
  }
}

const seeded = loadState();
const state = seeded ?? freshSeed();
if (!seeded) saveState();

// ---------- bulan aktif ----------
function cur() {
  return state.months[state.currentMonth];
}

function monthLabel(key = state.currentMonth) {
  return MONTH_LABELS[key] ?? key;
}

function prevMonthKey(key = state.currentMonth) {
  const i = MONTH_ORDER.indexOf(key);
  return i > 0 ? MONTH_ORDER[i - 1] : null;
}

function setMonth(key) {
  if (!MONTH_ORDER.includes(key) || key === state.currentMonth) return;
  state.currentMonth = key;
  saveState();
  filters.type = 'all';
  filters.category = 'all';
  filters.search = '';
  const search = $('#filter-search');
  if (search) search.value = '';
  renderAll();
  route();
  updateMonthUI();
}

function updateMonthUI() {
  const i = MONTH_ORDER.indexOf(state.currentMonth);
  $('#month-name').textContent = monthLabel();
  $('#rail-month-name').textContent = monthLabel();
  $('#month-prev').disabled = i <= 0;
  $('#month-next').disabled = i >= MONTH_ORDER.length - 1;
  const dateInput = $('#tx-date');
  const lastDay = DAYS_IN_MONTH[state.currentMonth];
  dateInput.min = `${state.currentMonth}-01`;
  dateInput.max = `${state.currentMonth}-${String(lastDay).padStart(2, '0')}`;
}

$('#month-prev').addEventListener('click', () => {
  const prev = prevMonthKey();
  if (prev) setMonth(prev);
});
$('#month-next').addEventListener('click', () => {
  const i = MONTH_ORDER.indexOf(state.currentMonth);
  const next = MONTH_ORDER[i + 1];
  if (next) setMonth(next);
});

// ---------- derived values (computed during render, never stored) ----------
function monthTotals(key) {
  const m = state.months[key];
  const income = m.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = m.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

const byType = (type) => cur().transactions.filter((t) => t.type === type);
const totalIncome = () => monthTotals(state.currentMonth).income;
const totalExpense = () => monthTotals(state.currentMonth).expense;
const spentByCategory = (cat) =>
  cur().transactions
    .filter((t) => t.type === 'expense' && t.category === cat)
    .reduce((s, t) => s + t.amount, 0);

function expenseByCategory() {
  const out = [];
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    if (cat.type !== 'expense') continue;
    const spent = spentByCategory(key);
    if (spent > 0) out.push({ key, label: cat.label, color: cat.color, spent });
  }
  return out.sort((a, b) => b.spent - a.spent);
}

// ---------- tujuan menabung (fitur v3) ----------
// "Sekarang" situs ini adalah bulan aktif (November 2026), bukan tanggal
// nyata perangkat — semua hitung mundur memakai bulan aktif.
const dueFmt = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' });

function monthsLeft(goal) {
  const [y, m] = goal.due.split('-').map(Number);
  const [cy, cm] = state.currentMonth.split('-').map(Number);
  return (y - cy) * 12 + (m - cm);
}

function goalPct(goal) {
  if (goal.target <= 0) return 0;
  return Math.min(Math.round((goal.saved / goal.target) * 100), 100);
}

function goalStatus(goal) {
  if (goal.saved >= goal.target) return { label: 'Tercapai', cls: 'done' };
  if (goalPct(goal) >= 80) return { label: 'Hampir tercapai', cls: 'near' };
  return { label: 'Berjalan', cls: 'going' };
}

// Sisihkan per bulan: sisa target dibagi bulan tersisa, dibulatkan ke atas
// per Rp1.000. Kalau tanggal target sudah lewat, seluruh sisa sekaligus.
function goalPerMonth(goal) {
  const rest = goal.target - goal.saved;
  if (rest <= 0) return 0;
  const months = monthsLeft(goal);
  if (months < 1) return rest;
  return Math.ceil(rest / months / 1000) * 1000;
}

function goalsTotals() {
  const target = state.goals.reduce((s, g) => s + g.target, 0);
  const saved = state.goals.reduce((s, g) => s + g.saved, 0);
  const pct = target > 0 ? Math.round((saved / target) * 100) : 0;
  return { target, saved, pct };
}

function goalCardHTML(goal) {
  const pct = goalPct(goal);
  const status = goalStatus(goal);
  const perMonth = goalPerMonth(goal);
  const dueLabel = dueFmt.format(new Date(`${goal.due}T00:00:00`));
  const monthlyLine = goal.saved >= goal.target
    ? 'Target tercapai — tidak perlu disisihkan lagi.'
    : `Sisihkan ${idr.format(perMonth)}/bulan agar tercapai ${dueLabel}.`;
  return `
    <article class="goal-card" data-goal="${goal.id}">
      <div class="goal-head">
        <h3>${escapeHtml(goal.name)}</h3>
        <span class="goal-chip ${status.cls}">${status.label}</span>
      </div>
      <p class="goal-due">Target ${dueLabel}</p>
      <span class="bar" role="img" aria-label="${escapeHtml(goal.name)} terkumpul ${pct} persen dari target">
        <span class="bar-fill ${pct >= 100 ? 'done' : ''}" style="width:${pct}%"></span>
      </span>
      <p class="goal-numbers">
        <span>Terkumpul <strong>${idr.format(goal.saved)}</strong></span>
        <span>dari ${idr.format(goal.target)} (${pct}%)</span>
      </p>
      <p class="goal-monthly">${monthlyLine}</p>
      <div class="goal-actions">
        <label class="goal-deposit">
          <span class="sr-only">Setor ke ${escapeHtml(goal.name)} (Rp)</span>
          <input type="number" data-goal-input="${goal.id}" min="1" step="1000" inputmode="numeric" placeholder="Setor Rp…" aria-label="Jumlah setor ke ${escapeHtml(goal.name)} dalam Rupiah">
        </label>
        <button type="button" class="btn btn-sm btn-primary" data-goal-add="${goal.id}">Setor</button>
        <button type="button" class="btn-icon danger" data-goal-delete="${goal.id}" aria-label="Hapus tujuan ${escapeHtml(goal.name)}">Hapus</button>
      </div>
    </article>`;
}

function renderGoals() {
  const totals = goalsTotals();
  $('#goals-total-saved').textContent = idr.format(totals.saved);
  $('#goals-total-note').textContent = `dari target total ${idr.format(totals.target)}`;
  $('#goals-total-target').textContent = idr.format(totals.target);
  $('#goals-count-note').textContent = `${state.goals.length} tujuan menabung`;
  $('#goals-total-pct').textContent = `${totals.pct}%`;
  const nearest = state.goals
    .filter((g) => g.saved < g.target)
    .sort((a, b) => goalPct(b) - goalPct(a))[0];
  $('#goals-nearest-note').textContent = nearest
    ? `Paling dekat: ${nearest.name} (${goalPct(nearest)}%)`
    : 'Semua tujuan tercapai.';
  $('#goals-grid').innerHTML = state.goals.map(goalCardHTML).join('');
  $('#goals-empty').hidden = state.goals.length > 0;
}

function renderGoalsHome() {
  const totals = goalsTotals();
  $('#goals-home-total').textContent =
    `Terkumpul ${idr.format(totals.saved)} dari ${idr.format(totals.target)} (${totals.pct}%)`;
  const nearest = state.goals
    .filter((g) => g.saved < g.target)
    .sort((a, b) => goalPct(b) - goalPct(a))[0];
  $('#goals-home').innerHTML = nearest ? `
    <span class="budget-row">
      <span class="budget-name">${escapeHtml(nearest.name)}</span>
      <span class="budget-amount">${idr.format(nearest.saved)} / ${idr.format(nearest.target)} (${goalPct(nearest)}%)</span>
    </span>
    <span class="bar" role="img" aria-label="${escapeHtml(nearest.name)} terkumpul ${goalPct(nearest)} persen dari target">
      <span class="bar-fill" style="width:${goalPct(nearest)}%"></span>
    </span>
    <span class="goal-home-note">Paling dekat tercapai — sisihkan ${idr.format(goalPerMonth(nearest))}/bulan.</span>`
    : '<span class="goal-home-note">Semua tujuan tercapai.</span>';
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// ---------- toast ----------
let toastTimer = null;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

// ---------- router ----------
function routeTitles() {
  const label = monthLabel();
  return {
    '': { view: 'home', title: `Ringkasan ${label}`, sub: 'Uang masuk, uang keluar, dan sisa untuk bulan ini.' },
    transaksi: { view: 'transaksi', title: 'Transaksi', sub: `Semua pemasukan dan pengeluaran ${label}.` },
    anggaran: { view: 'anggaran', title: 'Anggaran', sub: `Batas belanja tiap kategori untuk ${label}.` },
    laporan: { view: 'laporan', title: 'Laporan', sub: `Ke mana uang pergi bulan ${label}.` },
    tujuan: { view: 'tujuan', title: 'Tujuan Menabung', sub: 'Uang yang disisihkan untuk hal yang dituju keluarga.' },
  };
}

function route() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  const ROUTES = routeTitles();
  const r = ROUTES[hash] ?? ROUTES[''];
  $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${r.view}`));
  $$('.nav-link').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === r.view));
  $('#page-title').textContent = r.title;
  $('#page-sub').textContent = r.sub;
  if (r.view === 'laporan') renderReport();
  if (r.view === 'transaksi') renderTxList();
  if (r.view === 'anggaran') renderBudgets();
  if (r.view === 'tujuan') renderGoals();
  if (r.view === 'home') renderHome();
  window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', route);

// ---------- shared renderers ----------
function txRowHTML(t) {
  const cat = CATEGORIES[t.category] ?? { label: t.category, color: '#9ca3af' };
  const sign = t.type === 'income' ? '+' : '−';
  const date = dateFmt.format(new Date(`${t.date}T00:00:00`));
  return `
    <li class="tx-item">
      <span class="tx-dot" style="background:${cat.color}" aria-hidden="true"></span>
      <div class="tx-main">
        <p class="tx-desc">${escapeHtml(t.description)}</p>
        <p class="tx-meta">${escapeHtml(cat.label)} · ${date}</p>
      </div>
      <span class="tx-amount ${t.type === 'income' ? 'in' : 'out'}">${sign} ${idr.format(t.amount)}</span>
      <span class="tx-actions">
        <button type="button" class="btn-icon" data-edit="${t.id}" aria-label="Ubah ${escapeHtml(t.description)}">Ubah</button>
        <button type="button" class="btn-icon danger" data-delete="${t.id}" aria-label="Hapus ${escapeHtml(t.description)}">Hapus</button>
      </span>
    </li>`;
}

function donutSVG(parts, total) {
  const R = 80;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = parts.map((p) => {
    const frac = total > 0 ? p.spent / total : 0;
    const len = Math.max(frac * C - (frac > 0 ? 2 : 0), 0);
    const svg = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${p.color}" stroke-width="26"
      stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"/>`;
    offset += frac * C;
    return svg;
  }).join('');
  return `<circle cx="100" cy="100" r="${R}" fill="none" stroke="#eee9db" stroke-width="26"/>${arcs}`;
}

function renderHome() {
  const income = totalIncome();
  const expense = totalExpense();
  const balance = income - expense;
  const txCount = cur().transactions.length;

  $('#sum-income').textContent = idr.format(income);
  $('#sum-income-note').textContent = `${byType('income').length} pemasukan bulan ini`;
  $('#sum-expense').textContent = idr.format(expense);
  $('#sum-expense-note').textContent = `${byType('expense').length} pengeluaran bulan ini`;
  $('#sum-balance').textContent = idr.format(balance);
  $('#sum-balance-note').textContent =
    balance >= 0
      ? `Dari ${txCount} transaksi — masih ada sisa untuk ditabung.`
      : `Dari ${txCount} transaksi — pengeluaran melebihi pemasukan.`;

  const parts = expenseByCategory();
  $('#donut').innerHTML = donutSVG(parts, expense);
  $('#donut-total').textContent = idr.format(expense);
  $('#donut-legend').innerHTML = parts.map((p) => `
    <li>
      <span class="dot" style="background:${p.color}"></span>
      <span class="legend-name">${escapeHtml(p.label)}</span>
      <span class="legend-amount">${idr.format(p.spent)}</span>
    </li>`).join('');

  const over = Object.keys(cur().budgets).filter((k) => spentByCategory(k) > cur().budgets[k]).length;
  const budgetRows = Object.entries(cur().budgets)
    .map(([key, limit]) => ({ key, label: CATEGORIES[key].label, spent: spentByCategory(key), limit }))
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit)
    .slice(0, 5);
  $('#budget-mini').innerHTML = budgetRows.map(({ key, label, spent, limit }) => {
    const pct = Math.min(Math.round((spent / limit) * 100), 100);
    const cls = spent > limit ? 'over' : spent / limit >= 0.9 ? 'warn' : '';
    return `
      <li>
        <span class="budget-row">
          <span class="budget-name">${escapeHtml(label)}</span>
          <span class="budget-amount ${spent > limit ? 'over' : ''}">${idr.format(spent)} / ${idr.format(limit)}</span>
        </span>
        <span class="bar" role="img" aria-label="${escapeHtml(label)} terpakai ${pct} persen dari anggaran">
          <span class="bar-fill ${cls}" style="width:${pct}%"></span>
        </span>
      </li>`;
  }).join('') + (over > 0
    ? `<li><span class="budget-row"><span class="budget-amount over">${over} kategori melewati anggaran.</span><a class="link" href="#/anggaran">Periksa</a></span></li>`
    : '');

  const recent = [...cur().transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 5);
  $('#recent-list').innerHTML = recent.map(txRowHTML).join('');

  renderGoalsHome();
}

// ---------- transaksi ----------
const filters = { type: 'all', category: 'all', search: '' };

function renderTxList() {
  const q = filters.search.trim().toLowerCase();
  const list = [...cur().transactions]
    .filter((t) => (filters.type === 'all' || t.type === filters.type))
    .filter((t) => (filters.category === 'all' || t.category === filters.category))
    .filter((t) => !q || t.description.toLowerCase().includes(q) || (CATEGORIES[t.category]?.label ?? '').toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  $('#tx-list').innerHTML = list.map(txRowHTML).join('');
  $('#tx-empty').hidden = list.length > 0;
  $('#tx-count').textContent =
    `${list.length} dari ${cur().transactions.length} transaksi` +
    (filters.type !== 'all' || filters.category !== 'all' || q ? ' (tersaring)' : '');
}

function fillCategoryOptions(select, type, includeAll = false) {
  const current = select.value;
  select.innerHTML = includeAll
    ? '<option value="all">Semua kategori</option>'
    : '';
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    if (type !== 'all' && cat.type !== type) continue;
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = cat.label;
    select.appendChild(opt);
  }
  if ([...select.options].some((o) => o.value === current)) select.value = current;
}

$('#type-chips').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-type]');
  if (!btn) return;
  filters.type = btn.dataset.type;
  $$('#type-chips .chip').forEach((c) => c.classList.toggle('is-active', c === btn));
  fillCategoryOptions($('#filter-category'), filters.type, true);
  filters.category = 'all';
  renderTxList();
});
$('#filter-category').addEventListener('change', (e) => {
  filters.category = e.target.value;
  renderTxList();
});
$('#filter-search').addEventListener('input', (e) => {
  filters.search = e.target.value;
  renderTxList();
});

// ---------- anggaran ----------
function renderBudgets() {
  const budgets = cur().budgets;
  const totalBudget = Object.values(budgets).reduce((s, v) => s + v, 0);
  const totalSpent = Object.keys(budgets).reduce((s, k) => s + spentByCategory(k), 0);
  $('#budget-total').textContent =
    `Total anggaran ${idr.format(totalBudget)} — terpakai ${idr.format(totalSpent)} (${Math.round((totalSpent / totalBudget) * 100)}%).`;
  $('#budget-grid').innerHTML = Object.entries(budgets).map(([key, limit]) => {
    const spent = spentByCategory(key);
    const pct = Math.min(Math.round((spent / limit) * 100), 100);
    const over = spent > limit;
    const cls = over ? 'over' : spent / limit >= 0.9 ? 'warn' : '';
    return `
      <article class="budget-card ${over ? 'over' : ''}">
        <div class="budget-card-head">
          <h3>${escapeHtml(CATEGORIES[key].label)}</h3>
          <span class="budget-pct ${over ? 'over' : ''}">${pct}%</span>
        </div>
        <span class="bar" role="img" aria-label="${escapeHtml(CATEGORIES[key].label)} terpakai ${pct} persen dari anggaran">
          <span class="bar-fill ${cls}" style="width:${pct}%"></span>
        </span>
        <p class="budget-numbers">
          <span>Terpakai <strong>${idr.format(spent)}</strong></span>
          <span>dari ${idr.format(limit)}</span>
        </p>
        <p class="budget-remaining ${over ? 'over' : ''}">
          ${over ? `Melewati anggaran ${idr.format(spent - limit)}.` : `Sisa ${idr.format(limit - spent)}.`}
        </p>
        <div class="budget-edit">
          <label for="budget-${key}">Ubah anggaran</label>
          <input type="number" id="budget-${key}" data-budget="${key}" min="0" step="50000" value="${limit}" inputmode="numeric" aria-label="Anggaran ${escapeHtml(CATEGORIES[key].label)} dalam Rupiah">
          <button type="button" class="btn btn-sm" data-budget-save="${key}">Simpan</button>
        </div>
      </article>`;
  }).join('');
}

$('#budget-grid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-budget-save]');
  if (!btn) return;
  const key = btn.dataset.budgetSave;
  const input = $(`#budget-${key}`);
  const value = Number(input.value);
  if (!Number.isFinite(value) || value < 0) {
    toast('Anggaran harus angka 0 atau lebih.');
    input.focus();
    return;
  }
  cur().budgets[key] = Math.round(value);
  saveState();
  renderBudgets();
  renderHome();
  toast(`Anggaran ${CATEGORIES[key].label} diubah jadi ${idr.format(cur().budgets[key])}.`);
});

// ---------- laporan ----------
function deltaText(now, prev) {
  const diff = now - prev;
  const pct = prev > 0 ? (Math.abs(diff) / prev) * 100 : 0;
  const pctText = pct.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  if (diff === 0) return 'sama seperti bulan lalu';
  return `${diff > 0 ? 'naik' : 'turun'} ${idr.format(Math.abs(diff))} (${pctText}%)`;
}

function renderReport() {
  const income = totalIncome();
  const expense = totalExpense();
  const balance = income - expense;
  const days = DAYS_IN_MONTH[state.currentMonth];
  $('#report-save-rate').textContent = income > 0
    ? `${((balance / income) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    : '—';
  $('#report-daily').textContent = idr.format(Math.round(expense / days));
  const parts = expenseByCategory();
  const top = parts[0];
  $('#report-top-cat').textContent = top ? top.label : '—';
  $('#report-top-cat-note').textContent = top ? `${idr.format(top.spent)} dari total pengeluaran` : '—';

  const max = top ? top.spent : 1;
  $('#report-bars').innerHTML = parts.map((p) => `
    <div class="bar-row">
      <span class="bar-name">${escapeHtml(p.label)}</span>
      <span class="bar-track"><span class="bar-fill" style="display:block;width:${Math.round((p.spent / max) * 100)}%;background:${p.color}"></span></span>
      <span class="bar-value">${idr.format(p.spent)}</span>
    </div>`).join('');

  const top5 = byType('expense').slice().sort((a, b) => b.amount - a.amount).slice(0, 5);
  $('#report-top5').innerHTML = top5.map((t) => `
    <li>
      <span>${escapeHtml(t.description)}<br><span class="top-meta">${escapeHtml(CATEGORIES[t.category]?.label ?? '')} · ${dateFmt.format(new Date(`${t.date}T00:00:00`))}</span></span>
      <span class="top-amount">${idr.format(t.amount)}</span>
    </li>`).join('');

  const incomes = byType('income').slice().sort((a, b) => b.date.localeCompare(a.date));
  $('#report-income').innerHTML = incomes.map(txRowHTML).join('');

  // Perbandingan dengan bulan sebelumnya (fitur v2).
  const prevKey = prevMonthKey();
  const compare = $('#report-compare');
  if (!prevKey) {
    compare.innerHTML = `
      <p class="compare-note">Ini bulan pertama yang tercatat — belum ada bulan sebelumnya untuk dibandingkan. Pindah ke Oktober atau November untuk melihat perbandingan antar-bulan.</p>`;
    return;
  }
  const prev = monthTotals(prevKey);
  const prevLabel = monthLabel(prevKey);
  // Arah yang bagus tergantung barisnya: pemasukan dan sisa naik itu baik,
  // pengeluaran naik itu buruk.
  const row = (label, now, before, higherIsGood) => {
    const cls = now === before ? '' : (now > before) === higherIsGood ? 'good' : 'bad';
    return `
      <li>
        <span class="compare-label">${label}</span>
        <span class="compare-now">${idr.format(now)}</span>
        <span class="compare-delta ${cls}">${deltaText(now, before)} dari ${prevLabel} (${idr.format(before)})</span>
      </li>`;
  };
  compare.innerHTML = `
    <ul class="compare-list">
      ${row('Pemasukan', income, prev.income, true)}
      ${row('Pengeluaran', expense, prev.expense, false)}
      ${row('Sisa', balance, prev.balance, true)}
    </ul>`;
}

// ---------- tambah / ubah / hapus ----------
const txDialog = $('#tx-dialog');
const txForm = $('#tx-form');
let editingId = null;
let pendingDeleteId = null;
let pendingGoalId = null;
let confirmMode = 'tx';

function openTxDialog(tx = null) {
  editingId = tx?.id ?? null;
  $('#tx-dialog-title').textContent = tx ? 'Ubah transaksi' : 'Tambah transaksi';
  $('#tx-id').value = tx?.id ?? '';
  $('#tx-type').value = tx?.type ?? 'expense';
  fillCategoryOptions($('#tx-category'), $('#tx-type').value);
  $('#tx-category').value = tx?.category ?? (tx?.type === 'income' ? 'gaji' : 'belanja');
  $('#tx-amount').value = tx?.amount ?? '';
  $('#tx-desc').value = tx?.description ?? '';
  const dateInput = $('#tx-date');
  dateInput.min = `${state.currentMonth}-01`;
  dateInput.max = `${state.currentMonth}-${String(DAYS_IN_MONTH[state.currentMonth]).padStart(2, '0')}`;
  dateInput.value = tx?.date ?? `${state.currentMonth}-28`;
  $('#tx-error').hidden = true;
  txDialog.showModal();
  $('#tx-amount').focus();
}

$('#tx-type').addEventListener('change', (e) => {
  fillCategoryOptions($('#tx-category'), e.target.value);
});

$('#add-tx-top').addEventListener('click', () => openTxDialog());
$('#tx-cancel').addEventListener('click', () => txDialog.close());

txForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const type = $('#tx-type').value;
  const amount = Number($('#tx-amount').value);
  const description = $('#tx-desc').value.trim();
  const category = $('#tx-category').value;
  const date = $('#tx-date').value;
  const error = $('#tx-error');

  if (!Number.isFinite(amount) || amount <= 0) {
    error.textContent = 'Jumlah harus lebih dari Rp0.';
    error.hidden = false;
    $('#tx-amount').focus();
    return;
  }
  if (!description) {
    error.textContent = 'Tulis deskripsi singkat transaksinya.';
    error.hidden = false;
    $('#tx-desc').focus();
    return;
  }
  if (!date) {
    error.textContent = 'Pilih tanggal transaksi.';
    error.hidden = false;
    $('#tx-date').focus();
    return;
  }
  if (!date.startsWith(state.currentMonth)) {
    error.textContent = `Tanggal harus dalam ${monthLabel()}.`;
    error.hidden = false;
    $('#tx-date').focus();
    return;
  }

  if (editingId) {
    const tx = cur().transactions.find((t) => t.id === editingId);
    if (tx) Object.assign(tx, { type, amount: Math.round(amount), description, category, date });
    toast('Transaksi diubah.');
  } else {
    cur().transactions.push({
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type, amount: Math.round(amount), description, category, date,
    });
    toast('Transaksi ditambahkan.');
  }
  saveState();
  txDialog.close();
  renderAll();
});

document.addEventListener('click', (e) => {
  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) {
    const tx = cur().transactions.find((t) => t.id === editBtn.dataset.edit);
    if (tx) openTxDialog(tx);
    return;
  }
  const delBtn = e.target.closest('[data-delete]');
  if (delBtn) {
    pendingDeleteId = delBtn.dataset.delete;
    const tx = cur().transactions.find((t) => t.id === pendingDeleteId);
    $('#confirm-title').textContent = 'Hapus transaksi ini?';
    $('#confirm-text').textContent = tx
      ? `“${tx.description}” (${idr.format(tx.amount)}) akan dihapus. Transaksi yang dihapus tidak bisa dikembalikan.`
      : 'Transaksi yang dihapus tidak bisa dikembalikan.';
    $('#confirm-dialog').showModal();
    return;
  }
  const goalDelBtn = e.target.closest('[data-goal-delete]');
  if (goalDelBtn) {
    pendingGoalId = goalDelBtn.dataset.goalDelete;
    confirmMode = 'goal';
    const goal = state.goals.find((g) => g.id === pendingGoalId);
    $('#confirm-title').textContent = 'Hapus tujuan ini?';
    $('#confirm-text').textContent = goal
      ? `“${goal.name}” (terkumpul ${idr.format(goal.saved)} dari ${idr.format(goal.target)}) akan dihapus. Tujuan yang dihapus tidak bisa dikembalikan.`
      : 'Tujuan yang dihapus tidak bisa dikembalikan.';
    $('#confirm-dialog').showModal();
  }
});

// ---------- tujuan: setor / tambah ----------
$('#goals-grid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-goal-add]');
  if (!btn) return;
  const goal = state.goals.find((g) => g.id === btn.dataset.goalAdd);
  if (!goal) return;
  const input = $(`[data-goal-input="${goal.id}"]`);
  const amount = Number(input?.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    toast('Jumlah setor harus lebih dari Rp0.');
    input?.focus();
    return;
  }
  goal.saved += Math.round(amount);
  saveState();
  renderGoals();
  renderHome();
  toast(`${idr.format(Math.round(amount))} disetor ke ${goal.name}.`);
});

const goalDialog = $('#goal-dialog');
const goalForm = $('#goal-form');
$('#add-goal-btn').addEventListener('click', () => {
  $('#goal-name').value = '';
  $('#goal-target').value = '';
  $('#goal-saved').value = '0';
  $('#goal-due').value = '2027-06-30';
  $('#goal-error').hidden = true;
  goalDialog.showModal();
  $('#goal-name').focus();
});
$('#goal-cancel').addEventListener('click', () => goalDialog.close());

goalForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#goal-name').value.trim();
  const target = Number($('#goal-target').value);
  const saved = Number($('#goal-saved').value);
  const due = $('#goal-due').value;
  const error = $('#goal-error');

  if (!name) {
    error.textContent = 'Tulis nama tujuannya.';
    error.hidden = false;
    $('#goal-name').focus();
    return;
  }
  if (!Number.isFinite(target) || target <= 0) {
    error.textContent = 'Target harus lebih dari Rp0.';
    error.hidden = false;
    $('#goal-target').focus();
    return;
  }
  if (!Number.isFinite(saved) || saved < 0 || saved > target) {
    error.textContent = 'Terkumpul harus 0 sampai sebesar target.';
    error.hidden = false;
    $('#goal-saved').focus();
    return;
  }
  if (!due) {
    error.textContent = 'Pilih tanggal target.';
    error.hidden = false;
    $('#goal-due').focus();
    return;
  }
  state.goals.push({
    id: `goal-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name, target: Math.round(target), saved: Math.round(saved), due,
  });
  saveState();
  goalDialog.close();
  renderGoals();
  renderHome();
  toast(`Tujuan ${name} ditambahkan.`);
});

$('#confirm-cancel').addEventListener('click', () => $('#confirm-dialog').close());
$('#confirm-ok').addEventListener('click', () => {
  if (confirmMode === 'goal' && pendingGoalId) {
    const goal = state.goals.find((g) => g.id === pendingGoalId);
    state.goals = state.goals.filter((g) => g.id !== pendingGoalId);
    pendingGoalId = null;
    confirmMode = 'tx';
    saveState();
    renderGoals();
    renderHome();
    toast(goal ? `Tujuan ${goal.name} dihapus.` : 'Tujuan dihapus.');
    return;
  }
  if (!pendingDeleteId) return;
  cur().transactions = cur().transactions.filter((t) => t.id !== pendingDeleteId);
  pendingDeleteId = null;
  saveState();
  renderAll();
  toast('Transaksi dihapus.');
});

$('#reset-seed').addEventListener('click', () => {
  const seeded = freshSeed();
  state.months = seeded.months;
  state.goals = seeded.goals;
  state.currentMonth = DEFAULT_MONTH;
  saveState();
  filters.type = 'all';
  filters.category = 'all';
  filters.search = '';
  const search = $('#filter-search');
  if (search) search.value = '';
  renderAll();
  route();
  updateMonthUI();
  toast('Data contoh dikembalikan.');
});

// ---------- init ----------
function renderAll() {
  renderHome();
  renderTxList();
  renderBudgets();
  renderReport();
  renderGoals();
}

fillCategoryOptions($('#filter-category'), 'all', true);
renderAll();
route();
updateMonthUI();
