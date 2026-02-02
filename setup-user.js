// Bu scripti bir kez çalıştırarak ilk kullanıcıyı oluştur
// Kullanım: node setup-user.js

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

async function setup() {
    try {
        let pool = await sql.connect(dbConfig);

        // 1. Kullanicilar tablosunu oluştur
        console.log('Kullanicilar tablosu oluşturuluyor...');
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Kullanicilar' AND xtype='U')
            CREATE TABLE Kullanicilar (
                ID INT IDENTITY(1,1) PRIMARY KEY,
                KullaniciAdi NVARCHAR(50) UNIQUE NOT NULL,
                Sifre NVARCHAR(255) NOT NULL,
                AdSoyad NVARCHAR(100),
                Aktif BIT DEFAULT 1,
                OlusturmaTarihi DATETIME DEFAULT GETDATE()
            )
        `);
        console.log('✓ Kullanicilar tablosu hazır');

        // 2. KantarVeri tablosuna KaydedenKullanici kolonu ekle
        console.log('KantarVeri tablosuna KaydedenKullanici kolonu ekleniyor...');
        try {
            await pool.request().query(`
                IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('KantarVeri') AND name = 'KaydedenKullanici')
                ALTER TABLE KantarVeri ADD KaydedenKullanici NVARCHAR(50)
            `);
            console.log('✓ KaydedenKullanici kolonu hazır');
        } catch (e) {
            console.log('KaydedenKullanici kolonu zaten mevcut veya hata:', e.message);
        }

        // 3. İlk kullanıcıyı ekle (admin / 123456)
        const kullaniciAdi = 'admin';
        const sifre = '123456';
        const adSoyad = 'Sistem Yöneticisi';

        // Şifreyi hashle
        const hashedSifre = await bcrypt.hash(sifre, 10);

        // Kullanıcı var mı kontrol et
        const existing = await pool.request()
            .input('kullaniciAdi', sql.NVarChar, kullaniciAdi)
            .query('SELECT * FROM Kullanicilar WHERE KullaniciAdi = @kullaniciAdi');

        if (existing.recordset.length === 0) {
            await pool.request()
                .input('kullaniciAdi', sql.NVarChar, kullaniciAdi)
                .input('sifre', sql.NVarChar, hashedSifre)
                .input('adSoyad', sql.NVarChar, adSoyad)
                .query('INSERT INTO Kullanicilar (KullaniciAdi, Sifre, AdSoyad) VALUES (@kullaniciAdi, @sifre, @adSoyad)');

            console.log('✓ İlk kullanıcı oluşturuldu:');
            console.log('  Kullanıcı Adı: admin');
            console.log('  Şifre: 123456');
        } else {
            console.log('admin kullanıcısı zaten mevcut');
        }

        console.log('\n✅ Kurulum tamamlandı!');
        process.exit(0);

    } catch (err) {
        console.error('HATA:', err.message);
        process.exit(1);
    }
}

setup();
