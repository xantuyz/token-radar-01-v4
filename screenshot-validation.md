# Screenshot validation — token-radar-01 v4-ledger-only

## Status: PASS — semua 4 shot v4 terverifikasi visual

v4 dibangun di `~/workspace/makefun/token-radar-01-v4/` (v3 di
`~/workspace/makefun/token-radar-01-v3/` tidak disentuh; `out/` diregenerasi
dengan main.ts (`MAKEFUN_OUTPUT_DIR=out node main.ts --input
~/workspace/makefun/token-radar-01-v4-kit/token-radar-01-kit/input/snapshot.json`):
758 protocols, 40 watchlist, 226 rows scored (186 early, 24 live set aside),
coverage 758 of 758 accounted for, ledger 758 rows, model radar-3-sizecurve,
top implied value $117.425.393 (steakhouse-financial).
`out/screenshots/` md5-identik dengan `screenshots/` final.
`validate-shots.py` PASS: 1-board.png 255.077 B, 2-detail.png 292.815 B,
3-filtered.png 259.551 B, 4-coverage.png 190.043 B — semua 1440×900,
masing-masing < 512 KiB.

## Perubahan v4 vs v3 (yang diperiksa)

1. **Board** — 8 baris penuh (rank 1–8) + kolom Farm di semua baris;
   header "radar-3-sizecurve model"; lede menyebut size curve; top implied
   "$117.4M · Steakhouse Financial"; "226 of 226 rows shown". Baru: fakta
   "Snapshot accounted for 758 / 758" di kolom kanan. Nama protokol tetap
   terpotong ellipsis ("Steakhouse Fina…") — trade-off v2 yang dipertahankan
   demi kolom Farm + 8 baris; nama lengkap tampil di detail.
2. **Detail (Steakhouse rank 1)** — farm-plan glance penuh (Capital $150,
   Est. gas total ≈$19, Hold 30 days, Steps 6) + langkah 1 dan 2 lengkap
   dengan Cost/Time di atas lipatan. Tidak berubah dari v3.
3. **Filtered (Risk Curators)** — "33 of 226 rows shown", rank 1, 2, 7, 11,
   12, 14, 17, 24; kolom Farm terlihat di semua baris. Tidak berubah dari v3.
4. **Coverage (baru)** — heading "Every protocol in the snapshot, accounted
   for", pill "758 of 758 accounted for", ringkasan 758 / 226 / 24 / 250 /
   508, tabel 8 grup dengan jumlah dan alasan masing-masing (terbaca lengkap,
   termasuk grup 63 di atas floor dan grup 0 di bawah floor), lalu "Full
   ledger — every protocol in the snapshot" dengan chips filter per grup
   (All 758, On the board 226, Live — in the Live view 24, Live — beyond
   the top 24 104, Token recorded, no market cap 288, Pre-token — exchange
   42, Pre-token — versioned name 11, Pre-token — above the floor 63,
   Pre-token — below the floor, not on the board 0) dan baris pertama ledger
   (Steakhouse Financial, Risk Curators, $2.75B, n/a, On the board).

## Tooling

`capture.sh` (launcher + 4 shot + validasi), `cdp-shot.mjs` (driver CDP,
argumen ke-4 opsional: selector untuk scroll sebelum capture — dipakai shot
coverage `#coverage`), `validate-shots.py` (mengharapkan keempat stem).
Chrome headless persisten + CDP `Page.captureScreenshot` via Node 24;
`bash capture.sh` (bukan `./capture.sh` — file tidak executable).
