const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors()); 
app.use(express.json());

// --- SQL AYARLARI ---
const dbConfig = {
    user: 'sa',
    password: '6101499rD.', // Kendi şifren neyse o kalsın
    server: 'localhost',
    database: 'AhlatUretim',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// --- REACT DOSYALARINI SUNMA ---
app.use(express.static(path.join(__dirname, '../client/build')));

// API: Veri Kaydetme (GÜNCELLENDİ)
app.post('/api/kaydet', async (req, res) => {
    try {
        let pool = await sql.connect(dbConfig);
        // Yeni alanları da alıyoruz
        const { tarih, saat, plaka, tonaj, fisNo, tedarikci, malCinsi,soforAd,telNo } = req.body;
        
        await pool.request()
            .input('tarih', sql.Date, tarih)
            .input('saat', sql.VarChar, saat)
            .input('plaka', sql.NVarChar, plaka)
            .input('tonaj', sql.Decimal(10, 2), tonaj)
            // Yeni inputlar eklendi
            .input('fisNo', sql.NVarChar, fisNo)
            .input('tedarikci', sql.NVarChar, tedarikci)
            .input('malCinsi', sql.NVarChar, malCinsi)
	    .input('soforAd', sql.NVarChar, soforAd)
	    .input('telNo', sql.NVarChar, telNo)
            // SQL Sorgusu Güncellendi
            .query(`INSERT INTO KantarVeri 
                    (Tarih, Saat, Plaka, Tonaj, FisNo, Tedarikci, MalCinsi,soforAd,telNo) 
                    VALUES 
                    (@tarih, @saat, @plaka, @tonaj, @fisNo, @tedarikci, @malCinsi,@soforAd,@telNo)`);
            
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