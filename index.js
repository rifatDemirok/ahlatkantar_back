const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

// --- JWT SECRET ---
const JWT_SECRET = 'ahlatkantar2026gizliAnahtar';

// --- SQL AYARLARI ---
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

// --- JWT DOĞRULAMA MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Giriş yapmanız gerekiyor' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Oturum süresi doldu, tekrar giriş yapın' });
        }
        req.user = user;
        next();
    });
};

// --- REACT DOSYALARINI SUNMA ---
app.use(express.static(path.join(__dirname, '../client/build')));

// --- API: GİRİŞ ---
app.post('/api/login', async (req, res) => {
    try {
        const { kullaniciAdi, sifre } = req.body;

        let pool = await sql.connect(dbConfig);
        const result = await pool.request()
            .input('kullaniciAdi', sql.NVarChar, kullaniciAdi)
            .query('SELECT * FROM Kullanicilar WHERE KullaniciAdi = @kullaniciAdi AND Aktif = 1');

        if (result.recordset.length === 0) {
            return res.status(401).json({ error: 'Kullanıcı bulunamadı' });
        }

        const user = result.recordset[0];
        const sifreEslesti = await bcrypt.compare(sifre, user.Sifre);

        if (!sifreEslesti) {
            return res.status(401).json({ error: 'Şifre hatalı' });
        }

        // Token oluştur (24 saat geçerli)
        const token = jwt.sign(
            { id: user.ID, kullaniciAdi: user.KullaniciAdi, adSoyad: user.AdSoyad },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Giriş başarılı',
            token,
            kullanici: {
                kullaniciAdi: user.KullaniciAdi,
                adSoyad: user.AdSoyad
            }
        });

    } catch (err) {
        console.error("Login Hatası:", err);
        res.status(500).json({ error: 'Sunucu hatası' });
    }
});

// --- API: OTURUM KONTROL ---
app.get('/api/me', authenticateToken, (req, res) => {
    res.json({ kullanici: req.user });
});

// API: Veri Kaydetme (AUTH KORUMALI)
app.post('/api/kaydet', authenticateToken, async (req, res) => {
    try {
        let pool = await sql.connect(dbConfig);
        const { tarih, saat, plaka, tonaj, fisNo, tedarikci, malCinsi, soforAd, telNo } = req.body;
        const kaydedenKullanici = req.user.kullaniciAdi; // Token'dan alınan kullanıcı

        await pool.request()
            .input('tarih', sql.Date, tarih)
            .input('saat', sql.VarChar, saat)
            .input('plaka', sql.NVarChar, plaka)
            .input('tonaj', sql.Decimal(10, 2), tonaj)
            .input('fisNo', sql.NVarChar, fisNo)
            .input('tedarikci', sql.NVarChar, tedarikci)
            .input('malCinsi', sql.NVarChar, malCinsi)
            .input('soforAd', sql.NVarChar, soforAd)
            .input('telNo', sql.NVarChar, telNo)
            .input('kaydedenKullanici', sql.NVarChar, kaydedenKullanici)
            .query(`INSERT INTO KantarVeri
                    (Tarih, Saat, Plaka, Tonaj, FisNo, Tedarikci, MalCinsi, soforAd, telNo, KaydedenKullanici)
                    VALUES
                    (@tarih, @saat, @plaka, @tonaj, @fisNo, @tedarikci, @malCinsi, @soforAd, @telNo, @kaydedenKullanici)`);

        res.json({ message: 'Kayıt Başarılı!', status: 'success' });
    } catch (err) {
        console.error("SQL Hatası:", err);
        res.status(500).json({ error: err.message });
    }
});

// --- TÜM İSTEKLERİ REACT'E YÖNLENDİR ---
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server ${PORT} portunda çalışıyor...`);
});
