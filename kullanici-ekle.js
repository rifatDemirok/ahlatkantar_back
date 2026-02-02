// Yeni kullanıcı ekleme scripti
// Kullanım: node kullanici-ekle.js <kullaniciAdi> <sifre> <adSoyad>
// Örnek: node kullanici-ekle.js ahmet 123456 "Ahmet Yılmaz"

const bcrypt = require('bcryptjs');
const sql = require('mssql');

const dbConfig = {
    user: 'sa',
    password: '6101499rD.',
    server: '192.168.2.50',
    database: 'AhlatUretim',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

async function kullaniciEkle() {
    const args = process.argv.slice(2);

    if (args.length < 3) {
        console.log('Kullanım: node kullanici-ekle.js <kullaniciAdi> <sifre> <adSoyad>');
        console.log('Örnek: node kullanici-ekle.js ahmet 123456 "Ahmet Yılmaz"');
        process.exit(1);
    }

    const [kullaniciAdi, sifre, adSoyad] = args;

    try {
        let pool = await sql.connect(dbConfig);

        // Kullanıcı var mı kontrol et
        const existing = await pool.request()
            .input('kullaniciAdi', sql.NVarChar, kullaniciAdi)
            .query('SELECT * FROM Kullanicilar WHERE KullaniciAdi = @kullaniciAdi');

        if (existing.recordset.length > 0) {
            console.log('HATA: Bu kullanıcı adı zaten mevcut!');
            process.exit(1);
        }

        // Şifreyi hashle
        const hashedSifre = await bcrypt.hash(sifre, 10);

        // Kullanıcıyı ekle
        await pool.request()
            .input('kullaniciAdi', sql.NVarChar, kullaniciAdi)
            .input('sifre', sql.NVarChar, hashedSifre)
            .input('adSoyad', sql.NVarChar, adSoyad)
            .query('INSERT INTO Kullanicilar (KullaniciAdi, Sifre, AdSoyad) VALUES (@kullaniciAdi, @sifre, @adSoyad)');

        console.log('✅ Kullanıcı başarıyla eklendi!');
        console.log(`   Kullanıcı Adı: ${kullaniciAdi}`);
        console.log(`   Ad Soyad: ${adSoyad}`);
        process.exit(0);

    } catch (err) {
        console.error('HATA:', err.message);
        process.exit(1);
    }
}

kullaniciEkle();
