/* UI text. The English string is the key; anything missing falls back to it. */
(function (root) {
  'use strict';
  const id = {
    'Search': 'Cari', 'Quiz': 'Kuis', 'Settings': 'Pengaturan', 'Home': 'Beranda', 'Library A–Z': 'Pustaka A–Z', 'About': 'Tentang', 'Menu': 'Menu', 'Close': 'Tutup',
    '▸_ your own dictionary, on GitHub Pages': '▸_ kamus pribadimu, di GitHub Pages', 'What does it': 'Apa sih',
    'Ask HIKARI about a word or a whole sentence. The answer is filed in your index. Push now, or collect a few first.': 'Tanya HIKARI arti sebuah kata atau kalimat. Jawabannya dicatat di index. Mau langsung push, atau kumpulkan dulu, bebas.',
    'Word or sentence': 'Kata atau kalimat', 'A word or a sentence…': 'Kata atau kalimat…', 'Context (optional): where did you see it?': 'Konteks (opsional): ketemu di mana?',
    'Engine': 'Mesin', 'Term language': 'Bahasa istilah', 'Answer in': 'Jawab dalam', 'Write it myself': 'Tulis sendiri', 'Ask HIKARI ▸': 'Tanya HIKARI ▸',
    'Free dictionaries': 'Kamus gratis', 'Auto': 'Otomatis', 'Indonesian': 'Indonesia', 'English': 'Inggris', 'Japanese': 'Jepang', 'Korean': 'Korea', 'Arabic': 'Arab', 'Javanese': 'Jawa', 'Sundanese': 'Sunda',
    'Explore the deck': 'Jelajahi kartu', 'Drag, scroll or tap a card': 'Geser, scroll, atau tap kartunya', 'Shuffle': 'Acak', 'Previous': 'Sebelumnya', 'Next': 'Lanjut',
    'Did you know?': 'Tahukah kamu?', 'More like this': 'Istilah serupa', 'Pause': 'Jeda', 'Play': 'Putar',
    'Quick quiz': 'Kuis kilat', 'Which term is this?': 'Istilah apakah ini?', 'Correct!': 'Betul!', 'Not quite. It is': 'Belum tepat. Jawabannya', 'Next question': 'Soal berikutnya',
    'Recall': 'Ingat lagi', 'Remember what it means?': 'Masih ingat artinya?', 'Reveal': 'Lihat jawaban',
    'Newly added': 'Baru ditambahkan', 'Library': 'Pustaka', 'Filter the library…': 'Saring pustaka…', 'Category': 'Kategori', 'All categories': 'Semua kategori', 'All': 'Semua',
    'A–Z': 'A–Z', 'Newest': 'Terbaru', 'View': 'Tampilan', 'Show more': 'Tampilkan lagi', 'left': 'tersisa', 'terms': 'istilah', 'draft': 'draf', 'published': 'terbit',
    'Nothing matches that filter.': 'Tidak ada yang cocok.', 'Your index is empty. Ask about your first word above.': 'Index masih kosong. Tanyakan kata pertamamu di atas.',
    'pending': 'menunggu', 'Push to GitHub': 'Push ke GitHub', 'Export ZIP': 'Ekspor ZIP', 'Review': 'Tinjau',
    'Explanation': 'Penjelasan', 'Examples': 'Contoh', 'Synonyms': 'Sinonim', 'My note': 'Catatanku', 'Source': 'Sumber', 'Filed by': 'Dicatat oleh',
    'Listen': 'Dengarkan', 'Copy': 'Salin', 'Copy link': 'Salin tautan', 'Ask again': 'Tanya ulang', 'Delete': 'Hapus', 'Edit': 'Ubah', 'Cancel': 'Batal', 'Done': 'Selesai', 'Undo': 'Urungkan',
    'Edit entry': 'Ubah entry', 'New entry': 'Entry baru', 'Meaning': 'Arti', 'Examples (one per line)': 'Contoh (satu per baris)', 'Synonyms (comma separated)': 'Sinonim (pisahkan koma)', 'Tags (comma separated)': 'Tag (pisahkan koma)', 'Language': 'Bahasa', 'Save draft': 'Simpan draf',
    'Saved as draft.': 'Disimpan sebagai draf.', 'Word and meaning are required.': 'Kata dan arti wajib diisi.', 'That term is already in the index.': 'Istilah itu sudah ada di index.', 'That entry is not in the index.': 'Entry itu tidak ada di index.',
    'Already in your index. Use “Ask again” to refresh it.': 'Sudah ada di index. Pakai “Tanya ulang” untuk memperbarui.', 'Copied.': 'Tersalin.', 'Removed': 'Dihapus',
    'Push content?': 'Push konten?', 'Only glossary content is written; the app files are not touched.': 'Hanya konten glossary yang ditulis; file aplikasi tidak disentuh.', 'Push now': 'Push sekarang', 'Pushed ✓': 'Ter-push ✓', 'View commit': 'Lihat commit',
    'Waiting to push': 'Menunggu di-push', 'Look': 'Tampilan', 'Animations': 'Animasi', 'News ticker': 'Ticker berita', 'Auto next in “Did you know?” and Recall': 'Ganti otomatis di “Tahukah kamu?” dan Ingat lagi',
    'AI engine (optional)': 'Mesin AI (opsional)', 'Provider': 'Penyedia', 'API key': 'API key', 'Model': 'Model', 'Base URL': 'Base URL', 'Load models': 'Muat daftar model',
    'GitHub (only needed for the Push button)': 'GitHub (hanya untuk tombol Push)', 'Owner': 'Pemilik', 'Repository': 'Repository', 'Branch': 'Branch', 'Site folder inside the repo': 'Folder situs di repo', 'Fine-grained token (this repo only, Contents: Read and write)': 'Token fine-grained (repo ini saja, Contents: Read and write)',
    'Remember keys on this device': 'Ingat key di perangkat ini', 'Backup': 'Cadangan', 'Download JSON': 'Unduh JSON', 'Import JSON': 'Impor JSON', 'Forget keys': 'Lupakan key',
    'Keys stay in this browser and are never written into the site. Without “Remember” they vanish when the tab closes. All pages on the same github.io address share this storage.': 'Key tersimpan di browser ini saja dan tidak pernah ditulis ke situs. Tanpa “Ingat”, key hilang saat tab ditutup. Semua halaman di alamat github.io yang sama berbagi penyimpanan ini.',
    'What leaves your device: the term (and context) goes to the engine you pick. Free AI tiers may use it to improve their products.': 'Yang keluar dari perangkat: istilah (dan konteks) dikirim ke mesin yang kamu pilih. Paket AI gratis bisa memakainya untuk meningkatkan produk mereka.',
    'word': 'kata', 'phrase': 'frasa', 'sentence': 'kalimat', 'card': 'kartu', 'of': 'dari', 'Not yet': 'Belum', 'I knew it': 'Sudah tahu', 'remembered this round.': 'teringat di ronde ini.', 'Again': 'Ulangi', 'Type a term': 'Ketik istilah',
    'HIKARI ./GLOSSARY is your own dictionary on GitHub Pages. Ask, keep, publish.': 'HIKARI ./GLOSSARY adalah kamus pribadimu di GitHub Pages. Tanya, simpan, terbitkan.',
    'Tip: press Ctrl+K to search from anywhere.': 'Tips: tekan Ctrl+K untuk mencari dari mana saja.',
    'Tip: your drafts stay in this browser until you push them.': 'Tips: draf tersimpan di browser ini sampai kamu push.',
    'Tip: open Library A–Z to browse one category at a time.': 'Tips: buka Pustaka A–Z untuk menjelajah per kategori.',
  };
  let lang = 'en';
  const t = s => (lang === 'id' && id[s]) || s;
  function apply(next) {
    lang = next;
    document.documentElement.lang = next;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    for (const a of ['placeholder', 'aria-label']) for (const el of document.querySelectorAll(`[data-i18n-${a}]`)) el.setAttribute(a, t(el.getAttribute('data-i18n-' + a)));
  }
  root.I18N = { t, apply, get lang() { return lang; }, dict: id };
})(this);
