# Contoh Test Scenarios

## 1. Login Test

```
Test login dengan kredensial valid
1. buka halaman /login
2. isi username dengan admin
3. isi password dengan admin123
4. klik tombol login
5. pastikan dashboard muncul
```

**Expected Result**: User berhasil login dan redirect ke dashboard

## 2. Registration Test

```
Test registrasi user baru
1. buka halaman /register
2. isi nama dengan John Doe
3. isi email dengan john@example.com
4. isi password dengan password123
5. isi konfirmasi password dengan password123
6. klik tombol register
7. pastikan success muncul
```

**Expected Result**: User berhasil register dan melihat success message

## 3. Form Submission Test

```
Test submit form kontak
1. buka halaman /contact
2. isi nama dengan Jane Smith
3. isi email dengan jane@example.com
4. isi subjek dengan Inquiry
5. isi pesan dengan I need help
6. klik tombol submit
7. pastikan confirmation muncul
```

**Expected Result**: Form berhasil disubmit dan muncul konfirmasi

## 4. Search Test

```
Test fitur pencarian
1. buka halaman /
2. isi search dengan laptop
3. klik tombol search
4. pastikan results muncul
```

**Expected Result**: Hasil pencarian ditampilkan

## 5. Add to Cart Test

```
Test tambah produk ke keranjang
1. buka halaman /products
2. klik produk pertama
3. klik tombol add to cart
4. pastikan cart muncul
5. pastikan item muncul
```

**Expected Result**: Produk berhasil ditambahkan ke cart

## 6. Checkout Test

```
Test proses checkout
1. buka halaman /cart
2. klik tombol checkout
3. isi nama dengan Customer Name
4. isi alamat dengan 123 Main St
5. isi kota dengan New York
6. klik tombol place order
7. pastikan confirmation muncul
```

**Expected Result**: Order berhasil dibuat

## 7. Navigation Test

```
Test navigasi antar halaman
1. buka halaman /
2. klik menu about
3. pastikan about muncul
4. klik menu services
5. pastikan services muncul
6. klik menu contact
7. pastikan contact muncul
```

**Expected Result**: Navigasi berfungsi dengan baik

## 8. Filter Test

```
Test filter produk
1. buka halaman /products
2. klik filter category
3. klik electronics
4. pastikan filtered muncul
```

**Expected Result**: Produk terfilter sesuai kategori

## 9. Logout Test

```
Test logout dari aplikasi
1. buka halaman /dashboard
2. klik menu profile
3. klik tombol logout
4. pastikan login muncul
```

**Expected Result**: User berhasil logout dan redirect ke login

## 10. Password Reset Test

```
Test reset password
1. buka halaman /forgot-password
2. isi email dengan user@example.com
3. klik tombol reset
4. pastikan message muncul
```

**Expected Result**: Email reset password terkirim

## Tips Menulis Scenario

### Action Keywords
- **Navigate**: buka, goto, navigate
- **Fill**: isi, fill, input, masukkan
- **Click**: klik, click, tekan, press
- **Assert**: pastikan, validasi, assert, check

### Field Keywords
- username, password, email, nama, alamat, kota, etc.

### Target Keywords
- tombol (button), link, menu, form, etc.

### Best Practices
1. Gunakan bahasa yang jelas dan deskriptif
2. Satu action per baris
3. Gunakan selector yang spesifik
4. Tambahkan assertion di akhir
5. Test satu fitur per scenario

## Advanced Examples

### Multi-Step Workflow
```
Test complete purchase flow
1. buka halaman /
2. isi search dengan laptop
3. klik tombol search
4. klik produk pertama
5. klik tombol add to cart
6. klik tombol checkout
7. isi nama dengan John Doe
8. isi alamat dengan 123 Main St
9. klik tombol place order
10. pastikan confirmation muncul
```

### Conditional Testing
```
Test login dengan kredensial invalid
1. buka halaman /login
2. isi username dengan wronguser
3. isi password dengan wrongpass
4. klik tombol login
5. pastikan error muncul
```

### Data-Driven Testing
```
Test multiple user registrations
1. buka halaman /register
2. isi email dengan user1@test.com
3. isi password dengan pass123
4. klik tombol register
5. pastikan success muncul
```
