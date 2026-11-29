// Data awal Buku Kas v2: satu rumah tangga di Jakarta, tiga bulan
// (September–November 2026). Semua angka dalam Rupiah. Data ini hanya
// contoh awal — pengguna bebas mengubah, menambah, atau menghapus semuanya
// dari dalam situs, per bulan.

export const CATEGORIES = {
  // Pengeluaran
  belanja:    { label: 'Belanja Harian',  color: '#2e7d5b', type: 'expense' },
  makan:      { label: 'Makan di Luar',   color: '#b97e14', type: 'expense' },
  transport:  { label: 'Transportasi',    color: '#3e6b8e', type: 'expense' },
  listrik:    { label: 'Listrik & Air',   color: '#7a5ea3', type: 'expense' },
  internet:   { label: 'Internet & HP',   color: '#4a7a96', type: 'expense' },
  sekolah:    { label: 'Sekolah Anak',    color: '#a63a2b', type: 'expense' },
  kesehatan:  { label: 'Kesehatan',       color: '#5b8c5a', type: 'expense' },
  hiburan:    { label: 'Hiburan',         color: '#d96c4f', type: 'expense' },
  cicilan:    { label: 'Cicilan & Utang', color: '#6b7280', type: 'expense' },
  lain:       { label: 'Lainnya',         color: '#9ca3af', type: 'expense' },
  // Pemasukan
  gaji:       { label: 'Gaji',            color: '#2e7d5b', type: 'income' },
  freelance:  { label: 'Freelance',       color: '#3e6b8e', type: 'income' },
  usaha:      { label: 'Usaha Sampingan', color: '#b97e14', type: 'income' },
};

export const SEED_BUDGETS = {
  belanja: 3500000,
  makan: 1200000,
  transport: 1500000,
  listrik: 900000,
  internet: 650000,
  sekolah: 2000000,
  kesehatan: 500000,
  hiburan: 800000,
  cicilan: 3000000,
  lain: 500000,
};

export const MONTH_ORDER = ['2026-09', '2026-10', '2026-11'];

export const MONTH_LABELS = {
  '2026-09': 'September 2026',
  '2026-10': 'Oktober 2026',
  '2026-11': 'November 2026',
};

export const DAYS_IN_MONTH = {
  '2026-09': 30,
  '2026-10': 31,
  '2026-11': 30,
};

// id: 'seed-1' dst. — urutan tanggal menaik. November = data v1, tidak berubah.
export const SEED_TRANSACTIONS = [
  { id: 'seed-1',  type: 'income',  amount: 15000000, category: 'gaji',      description: 'Gaji bulanan — PT Nusantara',        date: '2026-11-01' },
  { id: 'seed-2',  type: 'expense', amount: 3000000,  category: 'cicilan',   description: 'Cicilan KPR',                         date: '2026-11-02' },
  { id: 'seed-3',  type: 'expense', amount: 425000,   category: 'belanja',   description: 'Belanja mingguan di pasar',            date: '2026-11-03' },
  { id: 'seed-4',  type: 'expense', amount: 285000,   category: 'transport', description: 'Bensin motor + tol',                  date: '2026-11-04' },
  { id: 'seed-5',  type: 'expense', amount: 185000,   category: 'makan',     description: 'Makan siang keluarga di warteg',       date: '2026-11-05' },
  { id: 'seed-6',  type: 'expense', amount: 640000,   category: 'internet',  description: 'Internet rumah + paket HP',           date: '2026-11-06' },
  { id: 'seed-7',  type: 'expense', amount: 512000,   category: 'belanja',   description: 'Belanja bulanan di supermarket',       date: '2026-11-07' },
  { id: 'seed-8',  type: 'expense', amount: 1500000,  category: 'sekolah',   description: 'SPP sekolah anak',                    date: '2026-11-08' },
  { id: 'seed-9',  type: 'expense', amount: 240000,   category: 'makan',     description: 'Pesan antar makan malam',             date: '2026-11-09' },
  { id: 'seed-10', type: 'expense', amount: 375000,   category: 'belanja',   description: 'Sayur, buah, dan lauk seminggu',      date: '2026-11-10' },
  { id: 'seed-11', type: 'expense', amount: 320000,   category: 'kesehatan', description: 'Periksa ke dokter + obat',            date: '2026-11-11' },
  { id: 'seed-12', type: 'expense', amount: 198000,   category: 'transport', description: 'Ojek online seminggu',               date: '2026-11-12' },
  { id: 'seed-13', type: 'expense', amount: 865000,   category: 'listrik',   description: 'Tagihan listrik + air',               date: '2026-11-13' },
  { id: 'seed-14', type: 'expense', amount: 445000,   category: 'belanja',   description: 'Belanja mingguan di pasar',            date: '2026-11-14' },
  { id: 'seed-15', type: 'income',  amount: 2500000,  category: 'freelance', description: 'Proyek desain logo — klien Bandung', date: '2026-11-15' },
  { id: 'seed-16', type: 'expense', amount: 460000,   category: 'hiburan',   description: 'Nonton bioskop + popcorn',            date: '2026-11-16' },
  { id: 'seed-17', type: 'expense', amount: 275000,   category: 'makan',     description: 'Makan malam di restoran',             date: '2026-11-17' },
  { id: 'seed-18', type: 'expense', amount: 398000,   category: 'belanja',   description: 'Beras 10 kg + minyak goreng',         date: '2026-11-18' },
  { id: 'seed-19', type: 'expense', amount: 350000,   category: 'sekolah',   description: 'Buku dan alat tulis anak',            date: '2026-11-19' },
  { id: 'seed-20', type: 'income',  amount: 850000,   category: 'usaha',     description: 'Jualan kue online',                   date: '2026-11-20' },
  { id: 'seed-21', type: 'expense', amount: 460000,   category: 'hiburan',   description: 'Langganan streaming + game',          date: '2026-11-21' },
  { id: 'seed-22', type: 'expense', amount: 210000,   category: 'lain',      description: 'Iuran RT + kebersihan',               date: '2026-11-22' },
  { id: 'seed-23', type: 'expense', amount: 310000,   category: 'transport', description: 'Servis motor',                        date: '2026-11-23' },
  { id: 'seed-24', type: 'expense', amount: 425000,   category: 'belanja',   description: 'Belanja mingguan di pasar',            date: '2026-11-24' },
  { id: 'seed-25', type: 'expense', amount: 350000,   category: 'makan',     description: 'Makan siang bersama teman kantor',    date: '2026-11-25' },
  { id: 'seed-26', type: 'expense', amount: 327000,   category: 'transport', description: 'Bensin motor + parkir',               date: '2026-11-26' },
  { id: 'seed-27', type: 'expense', amount: 600000,   category: 'belanja',   description: 'Stok sembako akhir bulan',            date: '2026-11-27' },
  { id: 'seed-28', type: 'expense', amount: 300000,   category: 'makan',     description: 'Traktir keluarga akhir pekan',        date: '2026-11-28' },
];

export const SEED_OCTOBER = [
  { id: 'oct-1',  type: 'income',  amount: 15000000, category: 'gaji',      description: 'Gaji bulanan — PT Nusantara',     date: '2026-10-01' },
  { id: 'oct-2',  type: 'expense', amount: 3000000,  category: 'cicilan',   description: 'Cicilan KPR',                      date: '2026-10-02' },
  { id: 'oct-3',  type: 'expense', amount: 410000,   category: 'belanja',   description: 'Belanja mingguan di pasar',         date: '2026-10-03' },
  { id: 'oct-4',  type: 'expense', amount: 265000,   category: 'transport', description: 'Bensin motor + tol',               date: '2026-10-05' },
  { id: 'oct-5',  type: 'expense', amount: 640000,   category: 'internet',  description: 'Internet rumah + paket HP',        date: '2026-10-06' },
  { id: 'oct-6',  type: 'expense', amount: 498000,   category: 'belanja',   description: 'Belanja bulanan di supermarket',    date: '2026-10-07' },
  { id: 'oct-7',  type: 'expense', amount: 1500000,  category: 'sekolah',   description: 'SPP sekolah anak',                 date: '2026-10-08' },
  { id: 'oct-8',  type: 'expense', amount: 175000,   category: 'makan',     description: 'Makan siang keluarga',             date: '2026-10-10' },
  { id: 'oct-9',  type: 'expense', amount: 845000,   category: 'listrik',   description: 'Tagihan listrik + air',            date: '2026-10-11' },
  { id: 'oct-10', type: 'expense', amount: 430000,   category: 'belanja',   description: 'Belanja mingguan di pasar',         date: '2026-10-13' },
  { id: 'oct-11', type: 'income',  amount: 2200000,  category: 'freelance', description: 'Proyek presentasi — klien Jakarta', date: '2026-10-14' },
  { id: 'oct-12', type: 'expense', amount: 380000,   category: 'hiburan',   description: 'Nonton bioskop',                   date: '2026-10-15' },
  { id: 'oct-13', type: 'expense', amount: 185000,   category: 'transport', description: 'Ojek online seminggu',            date: '2026-10-17' },
  { id: 'oct-14', type: 'expense', amount: 390000,   category: 'belanja',   description: 'Beras 10 kg + minyak goreng',      date: '2026-10-19' },
  { id: 'oct-15', type: 'income',  amount: 750000,   category: 'usaha',     description: 'Jualan kue online',                date: '2026-10-21' },
  { id: 'oct-16', type: 'expense', amount: 275000,   category: 'kesehatan', description: 'Periksa gigi anak',                date: '2026-10-22' },
  { id: 'oct-17', type: 'expense', amount: 290000,   category: 'makan',     description: 'Makan malam di restoran',          date: '2026-10-24' },
  { id: 'oct-18', type: 'expense', amount: 415000,   category: 'belanja',   description: 'Belanja mingguan di pasar',         date: '2026-10-26' },
  { id: 'oct-19', type: 'expense', amount: 210000,   category: 'lain',      description: 'Iuran RT + kebersihan',            date: '2026-10-28' },
];

export const SEED_SEPTEMBER = [
  { id: 'sep-1',  type: 'income',  amount: 15000000, category: 'gaji',      description: 'Gaji bulanan — PT Nusantara',  date: '2026-09-01' },
  { id: 'sep-2',  type: 'expense', amount: 3000000,  category: 'cicilan',   description: 'Cicilan KPR',                   date: '2026-09-02' },
  { id: 'sep-3',  type: 'expense', amount: 395000,   category: 'belanja',   description: 'Belanja mingguan di pasar',      date: '2026-09-03' },
  { id: 'sep-4',  type: 'expense', amount: 250000,   category: 'transport', description: 'Bensin motor + tol',            date: '2026-09-05' },
  { id: 'sep-5',  type: 'expense', amount: 640000,   category: 'internet',  description: 'Internet rumah + paket HP',     date: '2026-09-06' },
  { id: 'sep-6',  type: 'expense', amount: 1500000,  category: 'sekolah',   description: 'SPP sekolah anak',              date: '2026-09-08' },
  { id: 'sep-7',  type: 'expense', amount: 505000,   category: 'belanja',   description: 'Belanja bulanan di supermarket', date: '2026-09-10' },
  { id: 'sep-8',  type: 'expense', amount: 820000,   category: 'listrik',   description: 'Tagihan listrik + air',         date: '2026-09-12' },
  { id: 'sep-9',  type: 'expense', amount: 160000,   category: 'makan',     description: 'Makan siang keluarga',          date: '2026-09-14' },
  { id: 'sep-10', type: 'income',  amount: 1800000,  category: 'freelance', description: 'Proyek brosur — klien Surabaya', date: '2026-09-15' },
  { id: 'sep-11', type: 'expense', amount: 175000,   category: 'transport', description: 'Ojek online seminggu',         date: '2026-09-16' },
  { id: 'sep-12', type: 'expense', amount: 385000,   category: 'belanja',   description: 'Beras + sembako',               date: '2026-09-18' },
  { id: 'sep-13', type: 'expense', amount: 145000,   category: 'hiburan',   description: 'Langganan streaming',           date: '2026-09-20' },
  { id: 'sep-14', type: 'expense', amount: 190000,   category: 'kesehatan', description: 'Obat + vitamin',               date: '2026-09-22' },
  { id: 'sep-15', type: 'expense', amount: 405000,   category: 'belanja',   description: 'Belanja mingguan di pasar',      date: '2026-09-25' },
  { id: 'sep-16', type: 'expense', amount: 295000,   category: 'transport', description: 'Servis motor',                  date: '2026-09-27' },
];

// Tujuan menabung (v3): tabungan keluarga, bukan aliran bulanan —
// "terkumpul" adalah total yang sudah disisihkan sejauh ini, terpisah dari
// sisa bulanan. Per-bulan dihitung kode dari (target - terkumpul) dibagi
// bulan tersisa sampai tanggal target, dibulatkan ke atas per Rp1.000.
export const SEED_GOALS = [
  { id: 'goal-1', name: 'Dana Darurat',        target: 12000000, saved: 7500000, due: '2027-03-31' },
  { id: 'goal-2', name: 'Pendidikan Anak',     target: 25000000, saved: 6250000, due: '2027-12-31' },
  { id: 'goal-3', name: 'Liburan Keluarga',    target: 6000000,  saved: 2400000, due: '2027-06-30' },
  { id: 'goal-4', name: 'DP Motor Baru',       target: 9000000,  saved: 8100000, due: '2027-01-31' },
];

// Satu objek per bulan: transaksi + anggaran bulan itu.
export const SEED_MONTHS = {
  '2026-09': { transactions: SEED_SEPTEMBER, budgets: { ...SEED_BUDGETS } },
  '2026-10': { transactions: SEED_OCTOBER, budgets: { ...SEED_BUDGETS } },
  '2026-11': { transactions: SEED_TRANSACTIONS, budgets: { ...SEED_BUDGETS } },
};
