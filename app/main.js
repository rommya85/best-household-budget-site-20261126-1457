// Buku Kas — logika aplikasi. Semua data tersimpan di localStorage perangkat ini.
// Tidak ada permintaan jaringan: situs jalan penuh dari file-nya sendiri.

import { CATEGORIES, SEED_BUDGETS, SEED_TRANSACTIONS } from './data.js';

const STORE_KEY = 'bukukas:v1';
const MONTH_LABEL = 'November 2026';
const DAYS_IN_MONTH = 30;

const idr = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
});
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- state ----------
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || typeof parsed.budgets !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    toast('Penyimpanan penuh — perubahan terakhir tidak tersimpan.');
  }
}

const seeded = loadState();
const state = seeded ?? {
  transactions: structuredClone(SEED_TRANSACTIONS),
  budgets: { ...SEED_BUDGETS },
};
if (!seeded) saveState();

// ---------- derived values (computed during render, never stored) ----------
const byType = (type) => state.transactions.filter((t) => t.type === type);
const totalIncome = () => byType('income').reduce((s, t) => s + t.amount, 0);
const totalExpense = () => byType('expense').reduce((s, t) => s + t.amount, 0);
const spentByCategory = (cat) =>
  state.transactions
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
const ROUTES = {
  '': { view: 'home', title: 'Ringkasan November', sub: 'Uang masuk, uang keluar, dan sisa untuk bulan ini.' },
  transaksi: { view: 'transaksi', title: 'Transaksi', sub: 'Semua pemasukan dan pengeluaran November 2026.' },
  anggaran: { view: 'anggaran', title: 'Anggaran', sub: 'Batas belanja tiap kategori untuk bulan ini.' },
  laporan: { view: 'laporan', title: 'Laporan', sub: 'Ke mana uang pergi bulan ini.' },
};

function route() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  const r = ROUTES[hash] ?? ROUTES[''];
  $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${r.view}`));
  $$('.nav-link').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === r.view));
  $('#page-title').textContent = r.title;
  $('#page-sub').textContent = r.sub;
  if (r.view === 'laporan') renderReport();
  if (r.view === 'transaksi') renderTxList();
  if (r.view === 'anggaran') renderBudgets();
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
  const txCount = state.transactions.length;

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

  const over = Object.keys(state.budgets).filter((k) => spentByCategory(k) > state.budgets[k]).length;
  const budgetRows = Object.entries(state.budgets)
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

  const recent = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 5);
  $('#recent-list').innerHTML = recent.map(txRowHTML).join('');
}

// ---------- transaksi ----------
const filters = { type: 'all', category: 'all', search: '' };

function renderTxList() {
  const q = filters.search.trim().toLowerCase();
  const list = [...state.transactions]
    .filter((t) => (filters.type === 'all' || t.type === filters.type))
    .filter((t) => (filters.category === 'all' || t.category === filters.category))
    .filter((t) => !q || t.description.toLowerCase().includes(q) || (CATEGORIES[t.category]?.label ?? '').toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  $('#tx-list').innerHTML = list.map(txRowHTML).join('');
  $('#tx-empty').hidden = list.length > 0;
  $('#tx-count').textContent =
    `${list.length} dari ${state.transactions.length} transaksi` +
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
  const totalBudget = Object.values(state.budgets).reduce((s, v) => s + v, 0);
  const totalSpent = Object.keys(state.budgets).reduce((s, k) => s + spentByCategory(k), 0);
  $('#budget-total').textContent =
    `Total anggaran ${idr.format(totalBudget)} — terpakai ${idr.format(totalSpent)} (${Math.round((totalSpent / totalBudget) * 100)}%).`;
  $('#budget-grid').innerHTML = Object.entries(state.budgets).map(([key, limit]) => {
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
  state.budgets[key] = Math.round(value);
  saveState();
  renderBudgets();
  renderHome();
  toast(`Anggaran ${CATEGORIES[key].label} diubah jadi ${idr.format(state.budgets[key])}.`);
});

// ---------- laporan ----------
function renderReport() {
  const income = totalIncome();
  const expense = totalExpense();
  const balance = income - expense;
  $('#report-save-rate').textContent = income > 0
    ? `${((balance / income) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    : '—';
  $('#report-daily').textContent = idr.format(Math.round(expense / DAYS_IN_MONTH));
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
}

// ---------- tambah / ubah / hapus ----------
const txDialog = $('#tx-dialog');
const txForm = $('#tx-form');
let editingId = null;
let pendingDeleteId = null;

function openTxDialog(tx = null) {
  editingId = tx?.id ?? null;
  $('#tx-dialog-title').textContent = tx ? 'Ubah transaksi' : 'Tambah transaksi';
  $('#tx-id').value = tx?.id ?? '';
  $('#tx-type').value = tx?.type ?? 'expense';
  fillCategoryOptions($('#tx-category'), $('#tx-type').value);
  $('#tx-category').value = tx?.category ?? (tx?.type === 'income' ? 'gaji' : 'belanja');
  $('#tx-amount').value = tx?.amount ?? '';
  $('#tx-desc').value = tx?.description ?? '';
  $('#tx-date').value = tx?.date ?? '2026-11-28';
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

  if (editingId) {
    const tx = state.transactions.find((t) => t.id === editingId);
    if (tx) Object.assign(tx, { type, amount: Math.round(amount), description, category, date });
    toast('Transaksi diubah.');
  } else {
    state.transactions.push({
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
    const tx = state.transactions.find((t) => t.id === editBtn.dataset.edit);
    if (tx) openTxDialog(tx);
    return;
  }
  const delBtn = e.target.closest('[data-delete]');
  if (delBtn) {
    pendingDeleteId = delBtn.dataset.delete;
    const tx = state.transactions.find((t) => t.id === pendingDeleteId);
    $('#confirm-text').textContent = tx
      ? `“${tx.description}” (${idr.format(tx.amount)}) akan dihapus. Transaksi yang dihapus tidak bisa dikembalikan.`
      : 'Transaksi yang dihapus tidak bisa dikembalikan.';
    $('#confirm-dialog').showModal();
  }
});

$('#confirm-cancel').addEventListener('click', () => $('#confirm-dialog').close());
$('#confirm-ok').addEventListener('click', () => {
  if (!pendingDeleteId) return;
  state.transactions = state.transactions.filter((t) => t.id !== pendingDeleteId);
  pendingDeleteId = null;
  saveState();
  renderAll();
  toast('Transaksi dihapus.');
});

$('#reset-seed').addEventListener('click', () => {
  state.transactions = structuredClone(SEED_TRANSACTIONS);
  state.budgets = { ...SEED_BUDGETS };
  saveState();
  filters.type = 'all';
  filters.category = 'all';
  filters.search = '';
  const search = $('#filter-search');
  if (search) search.value = '';
  renderAll();
  toast('Data contoh dikembalikan.');
});

// ---------- init ----------
function renderAll() {
  renderHome();
  renderTxList();
  renderBudgets();
  renderReport();
}

fillCategoryOptions($('#filter-category'), 'all', true);
renderAll();
route();
