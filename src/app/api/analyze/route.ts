import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Mark the route as dynamic to ensure it runs server-side and doesn't get statically pre-rendered
export const dynamic = 'force-dynamic';

// Fungsi pembantu untuk memanggil API Gemini dengan penanganan retry ( transient error 503/429) dan fallback ke model alternatif
async function generateContentWithRetryAndFallback(
  genAI: GoogleGenerativeAI,
  base64Image: string,
  mimeType: string,
  systemInstruction: string
): Promise<string> {
  // Daftar model alternatif dari yang paling disarankan ke cadangan
  const models = ['gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-2.0-flash', 'gemini-3.1-flash-lite'];
  let lastError: any = null;

  for (const modelName of models) {
    let retries = 2; // Coba 2 kali untuk setiap model jika terkena error transient
    while (retries > 0) {
      try {
        console.log(`Mengirim permintaan analisis menggunakan model: ${modelName} (${retries} kesempatan tersisa)...`);
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
          },
          systemInstruction: systemInstruction,
        });

        const response = await model.generateContent([
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          'Silakan analisis gambar daun tanaman ini sesuai instruksi sistem dan berikan respons JSON.',
        ]);

        const resultText = response.response.text();
        if (resultText && resultText.trim() !== '') {
          console.log(`Berhasil mendapatkan respon dari model: ${modelName}`);
          return resultText;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = (err.message || '').toLowerCase();
        console.warn(`Gagal menggunakan model ${modelName}:`, err.message || err);

        // Jika terkena batas kuota (429) atau server sibuk (503), tunggu 1.5 detik lalu coba lagi
        if (
          errMsg.includes('503') ||
          errMsg.includes('429') ||
          errMsg.includes('service unavailable') ||
          errMsg.includes('too many requests') ||
          errMsg.includes('high demand')
        ) {
          retries--;
          if (retries > 0) {
            console.log('Menunggu 1.5 detik sebelum mencoba kembali...');
            await new Promise((resolve) => setTimeout(resolve, 1500));
            continue;
          }
        }

        // Untuk tipe error lain, langsung berpindah ke model alternatif berikutnya
        break;
      }
    }
  }

  throw lastError || new Error('Gagal menganalisis gambar setelah mencoba berbagai model alternatif.');
}

export async function POST(request: NextRequest) {
  try {
    // 1. Dapatkan API Key (Menggunakan environment variable dari .env.local)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MASUKKAN_API_KEY_ANDA_DI_SINI' || apiKey.trim() === '') {
      console.error('API Error: GEMINI_API_KEY is not configured.');
      return NextResponse.json(
        { error: 'API Key Gemini belum dikonfigurasi. Silakan atur GEMINI_API_KEY di file .env.local.' },
        { status: 400 }
      );
    }

    // 2. Parse request FormData
    const formData = await request.formData();
    const imageFile = formData.get('image') as File | null;

    if (!imageFile) {
      return NextResponse.json(
        { error: 'Image file is required.' },
        { status: 400 }
      );
    }

    // Validasi tipe file gambar
    if (!imageFile.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Invalid file type. Only image files are accepted.' },
        { status: 400 }
      );
    }

    // 3. Konversi gambar ke Base64
    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');
    const mimeType = imageFile.type;

    // 4. Definisikan instruksi sistem pakar tanaman
    const systemInstruction = `Kamu adalah sistem pakar penyakit tanaman. Analisis gambar daun tanaman ini berdasarkan: 1. WARNA (perubahan dari hijau ke kuning/coklat), 2. TEKSTUR (halus/bercak kasar), 3. BENTUK (utuh/layu).

Kembalikan respons dalam format JSON dengan struktur persis seperti di bawah ini:
{
  "kategori": "SEHAT" | "SAKIT RINGAN" | "SAKIT PARAH",
  "keyakinan": "Tingkat keyakinan dalam persen (contoh: 90%)",
  "ciriVisual": "Deskripsi ciri visual dominan yang diamati",
  "analisisPiksel": "Analisis piksel singkat mengenai kondisi daun",
  "tindakanSegera": "Langkah atau tindakan segera yang harus diambil (misal: pisahkan tanaman, potong bagian sakit)",
  "pencegahan": "Tindakan pencegahan agar penyakit tidak menyebar atau terulang",
  "tindakLanjut": "Rencana tindak lanjut jangka menengah/panjang (pemantauan, nutrisi)",
  "tipsUmum": "Tips perawatan umum untuk budidaya tanaman"
}`;

    // 5. Inisialisasi Gemini API Client dan lakukan analisis dengan penanganan retry & fallback
    const genAI = new GoogleGenerativeAI(apiKey);
    const resultText = await generateContentWithRetryAndFallback(genAI, base64Image, mimeType, systemInstruction);

    // Parse JSON untuk memverifikasi kevalidannya sebelum dikirim ke client
    const parsedData = JSON.parse(resultText);

    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error('Error analyzing image:', error);
    return NextResponse.json(
      { error: error?.message || 'Terjadi kesalahan internal pada server saat menganalisis.' },
      { status: 500 }
    );
  }
}
