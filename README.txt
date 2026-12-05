NERDBOT — FILE STRUCTURE TANPA SUBFOLDER

File:
- index.html   halaman website
- style.css    tampilan
- script.js    chat, auto-save, copy, text-to-speech
- _worker.js   backend endpoint /api/chat
- favicon.png  ikon tab dan logo header

CLOUDFLARE PAGES
1. Upload kelima file ini di root/output directory project. Jangan masukkan ke folder lain.
2. Di project Pages buka Settings > Variables and Secrets.
3. Tambahkan Secret:
   Name: GEMINI_API_KEY
   Value: API key milikmu
4. Simpan lalu buat deployment baru.
5. Tes https://DOMAIN-KAMU.pages.dev/api/chat — GET harus menampilkan "NerdBOT API online".
6. Tes chat dari halaman utama. Jika gagal, pesan error rinci akan muncul di bawah area chat.

JANGAN menaruh API key di index.html, script.js, atau repository.
Catatan: _worker.js menggunakan Pages Advanced Mode dan env.ASSETS untuk menyajikan file statis.
