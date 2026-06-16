"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";

interface AnalysisResult {
  kategori: string;
  keyakinan: string;
  ciriVisual: string;
  analisisPiksel: string;
  tindakanSegera?: string;
  pencegahan?: string;
  tindakLanjut?: string;
  tipsUmum?: string;
  raw: string;
}

export default function Home() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (file: File) => {
    if (file && file.type.startsWith("image/")) {
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
      setError(null);
      setResult(null);
    } else {
      setError("Format file harus berupa gambar (JPEG, PNG, dsb).");
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageChange(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageChange(e.dataTransfer.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      setError("Silakan pilih atau seret gambar daun kentang terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("image", selectedImage);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal menganalisis gambar.");
      }

      setResult({
        kategori: data.kategori || "ANALISIS SELESAI",
        keyakinan: data.keyakinan || "N/A",
        ciriVisual: data.ciriVisual || "",
        analisisPiksel: data.analisisPiksel || "",
        tindakanSegera: data.tindakanSegera || "",
        pencegahan: data.pencegahan || "",
        tindakLanjut: data.tindakLanjut || "",
        tipsUmum: data.tipsUmum || "",
        raw: JSON.stringify(data, null, 2),
      });
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Terjadi kesalahan koneksi ke API.");
    } finally {
      setLoading(false);
    }
  };

  const clearSelection = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setError(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Helper to determine visual theme based on category (Clean Blue & White Theme)
  const getCategoryTheme = (kategori: string) => {
    const kat = kategori.toUpperCase();
    if (kat.includes("SEHAT")) {
      return {
        bg: "bg-blue-50/80 border-blue-200/80 dark:bg-blue-950/20 dark:border-blue-900/30",
        text: "text-blue-700 dark:text-blue-400",
        badge: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-800",
        barColor: "bg-blue-500",
        icon: (
          <svg className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      };
    } else if (kat.includes("PARAH")) {
      return {
        bg: "bg-blue-100/70 border-blue-300/80 dark:bg-blue-900/30 dark:border-blue-800/40",
        text: "text-blue-900 dark:text-blue-300",
        badge: "bg-blue-200 text-blue-900 border-blue-300 dark:bg-blue-800/70 dark:text-blue-200 dark:border-blue-700",
        barColor: "bg-blue-700",
        icon: (
          <svg className="w-5 h-5 mr-2 text-blue-700 dark:text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        )
      };
    } else {
      // SAKIT RINGAN or generic
      return {
        bg: "bg-blue-50/90 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/30",
        text: "text-blue-800 dark:text-blue-400",
        badge: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800",
        barColor: "bg-blue-600",
        icon: (
          <svg className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      };
    }
  };

  const getProgressValue = (valStr: string) => {
    const parsed = parseInt(valStr.replace(/[^0-9]/g, ""));
    return isNaN(parsed) ? 100 : Math.min(Math.max(parsed, 0), 100);
  };

  const theme = result ? getCategoryTheme(result.kategori) : null;

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 font-sans selection:bg-blue-100 dark:selection:bg-blue-950">
      {/* Premium blue gradient background accents */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/40 via-transparent to-transparent dark:from-blue-950/10 pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 py-12 relative z-10">

        {/* Header */}
        <header className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-4 shadow-xs">
            <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            Sistem Pakar Tanaman AI
          </div>
          <h1 id="main-title" className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Analisis Kesehatan <span className="text-blue-600 dark:text-blue-500">Tumbuhan Berbasis AI</span>
          </h1>
          <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
            Diagnosis kesehatan tanaman secara instan menggunakan AI. Unggah foto daun tanaman Anda dan dapatkan analisis gejala visual, tingkat keparahan, serta rencana perawatan.
          </p>
        </header>

        {/* Stack Layout (Upload Box on top, Results below) */}
        <main className="space-y-8 max-w-3xl mx-auto">

          {/* Upload Zone & Preview Section */}
          <section className="bg-white dark:bg-zinc-900 border border-blue-100 dark:border-blue-900/30 rounded-3xl p-6 sm:p-8 shadow-sm transition-all duration-300">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-5 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Unggah Gambar Daun Tanaman
            </h2>

            {/* Drag and Drop Container */}
            {!imagePreview ? (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`group border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-300 ${dragActive
                    ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/20"
                    : "border-blue-200 dark:border-zinc-800 bg-blue-50/10 hover:bg-blue-50/30 hover:border-blue-300 dark:bg-zinc-900/30 dark:hover:bg-zinc-900/50"
                  }`}
              >
                <input
                  id="image-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                />

                <div className="flex flex-col items-center">
                  {/* Upload Icon */}
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950 flex items-center justify-center mb-4 text-blue-500 group-hover:text-blue-600 transition-colors duration-300 shadow-inner">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                  </div>

                  <p className="font-semibold text-sm sm:text-base text-zinc-800 dark:text-zinc-200">
                    Klik untuk memilih atau seret gambar ke sini
                  </p>
                  <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">
                    Mendukung JPG, JPEG, PNG (Maks 5MB)
                  </p>

                  {/* Visual Guidelines */}
                  <div className="mt-8 border-t border-blue-50 dark:border-blue-950 pt-6 w-full text-left">
                    <p className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400 tracking-wider mb-3">Petunjuk Pengambilan Gambar:</p>
                    <ul className="text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        Posisikan objek daun tanaman secara terfokus di tengah kamera.
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        Pastikan cahaya cukup terang agar detail warna dan tekstur terlihat jelas.
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        Hindari bayangan atau objek pengganggu di sekitar daun.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              /* Image Selected & Preview Container */
              <div className="relative rounded-2xl overflow-hidden border border-blue-100 dark:border-blue-950 bg-blue-50/5 p-2 shadow-inner group">
                <div className="aspect-video relative rounded-xl overflow-hidden bg-white dark:bg-zinc-900 flex items-center justify-center">
                  <Image
                    src={imagePreview}
                    alt="Pratinjau Daun Tanaman"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>

                {/* Image Details Overlay */}
                <div className="flex justify-between items-center mt-4 px-2">
                  <div className="truncate max-w-[70%]">
                    <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                      {selectedImage?.name}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {selectedImage ? (selectedImage.size / 1024 / 1024).toFixed(2) : 0} MB
                    </p>
                  </div>

                  <button
                    id="btn-hapus-gambar"
                    onClick={clearSelection}
                    className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-900/60 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
                  >
                    Ganti Gambar
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/30 text-blue-800 dark:text-blue-400 text-sm flex items-start gap-2">
                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Action Button */}
            <div className="mt-6">
              <button
                id="btn-analisis"
                onClick={handleAnalyze}
                disabled={!selectedImage || loading}
                className={`w-full py-3.5 px-6 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${!selectedImage
                    ? "bg-blue-50 text-blue-300 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed border border-blue-100 dark:border-zinc-800"
                    : loading
                      ? "bg-blue-900 text-white dark:bg-zinc-200 dark:text-zinc-900 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg dark:bg-blue-500 dark:hover:bg-blue-600 transform active:scale-[0.99]"
                  }`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Menganalisis Gejala...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>Mulai Analisis Daun</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Results Section (Only displays when loading or result is available) */}
          {(loading || result) && (
            <section className="bg-white dark:bg-zinc-900 border border-blue-100 dark:border-blue-900/30 rounded-3xl p-6 sm:p-8 shadow-sm transition-all duration-300">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-6 flex items-center gap-2 pb-3 border-b border-blue-50 dark:border-blue-950">
                <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 112-2h2a2 2 0 012 2" />
                </svg>
                Hasil Diagnosis Kesehatan
              </h2>

              {/* Loading Skeleton */}
              {loading && (
                <div className="flex flex-col gap-6 animate-pulse py-8">
                  <div className="h-14 bg-blue-50 dark:bg-blue-950/20 rounded-2xl w-full" />
                  <div className="space-y-3">
                    <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg w-full" />
                    <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg w-5/6" />
                    <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg w-4/5" />
                  </div>
                  <div className="h-24 bg-blue-50/50 dark:bg-blue-950/10 rounded-2xl w-full" />
                </div>
              )}

              {/* Formatted Result Panel */}
              {result && theme && !loading && (
                <div className="space-y-6 animate-fade-in">

                  {/* Category Banner Card */}
                  <div className={`p-5 rounded-2xl border ${theme.bg} transition-all duration-300 flex items-center shadow-xs`}>
                    {theme.icon}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-blue-500 dark:text-blue-400 mb-0.5">
                        Kategori Kondisi
                      </h3>
                      <p className={`text-lg sm:text-xl font-black ${theme.text}`}>
                        {result.kategori}
                      </p>
                    </div>
                  </div>

                  {/* Confidence Metric */}
                  {result.keyakinan !== "N/A" && (
                    <div className="p-4 rounded-2xl border border-blue-50 dark:border-blue-950 bg-blue-50/10 dark:bg-blue-950/5 space-y-2">
                      <div className="flex justify-between items-center text-xs sm:text-sm font-semibold">
                        <span className="text-zinc-500 dark:text-zinc-400">Tingkat Keyakinan Analisis</span>
                        <span className={theme.text}>{result.keyakinan}</span>
                      </div>
                      <div className="w-full bg-blue-50 dark:bg-blue-950/40 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${theme.barColor} transition-all duration-1000 ease-out`}
                          style={{ width: `${getProgressValue(result.keyakinan)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Detailed Analysis Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Ciri Visual */}
                    <div className="p-4 rounded-xl border border-blue-100/60 dark:border-blue-900/20 bg-blue-50/5 dark:bg-blue-950/5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
                        Ciri Visual Dominan
                      </h4>
                      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {result.ciriVisual}
                      </p>
                    </div>

                    {/* Analisis Piksel */}
                    <div className="p-4 rounded-xl border border-blue-100/60 dark:border-blue-900/20 bg-blue-50/5 dark:bg-blue-950/5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
                        Analisis Piksel Singkat
                      </h4>
                      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {result.analisisPiksel}
                      </p>
                    </div>
                  </div>

                  {/* Rencana Perawatan */}
                  {(result.tindakanSegera || result.pencegahan || result.tindakLanjut) && (
                    <div className="space-y-4 border-t border-blue-50 dark:border-blue-950 pt-5">
                      <h3 className="text-sm font-bold text-blue-800 dark:text-blue-400 uppercase tracking-wider">
                        Rencana Tindakan & Perawatan
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Tindakan Segera */}
                        {result.tindakanSegera && (
                          <div className="p-4 rounded-xl border-l-4 border-l-blue-600 border border-blue-100 dark:border-blue-900/20 bg-blue-50/10 dark:bg-blue-950/5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1.5 flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              Tindakan Segera
                            </h4>
                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                              {result.tindakanSegera}
                            </p>
                          </div>
                        )}

                        {/* Pencegahan */}
                        {result.pencegahan && (
                          <div className="p-4 rounded-xl border-l-4 border-l-blue-500 border border-blue-100 dark:border-blue-900/20 bg-blue-50/10 dark:bg-blue-950/5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1.5 flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                              </svg>
                              Tindakan Pencegahan
                            </h4>
                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                              {result.pencegahan}
                            </p>
                          </div>
                        )}

                        {/* Tindak Lanjut */}
                        {result.tindakLanjut && (
                          <div className="p-4 rounded-xl border-l-4 border-l-blue-400 border border-blue-100 dark:border-blue-900/20 bg-blue-50/10 dark:bg-blue-950/5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-500 dark:text-blue-400 mb-1.5 flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                              </svg>
                              Rencana Tindak Lanjut
                            </h4>
                            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                              {result.tindakLanjut}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tips Perawatan Umum */}
                  {result.tipsUmum && (
                    <div className="border-t border-blue-50 dark:border-blue-950 pt-5">
                      <div className="p-5 rounded-2xl border border-blue-100 dark:border-blue-900/30 bg-blue-50/20 dark:bg-blue-950/5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-3 flex items-center gap-2">
                          <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                          </svg>
                          Tips Perawatan Umum Tanaman
                        </h4>
                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {result.tipsUmum}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Collapsible raw details */}
                  <details className="border-t border-blue-50 dark:border-blue-950 pt-4 cursor-pointer group">
                    <summary className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 hover:text-zinc-650 dark:hover:text-zinc-300 list-none flex items-center justify-between">
                      <span>Lihat Output Mentah API</span>
                      <svg className="w-4 h-4 transform group-open:rotate-180 transition-transform text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </summary>
                    <div className="mt-3 p-4 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-blue-100/50 dark:border-blue-900/20 text-xs font-mono text-zinc-600 dark:text-zinc-400 overflow-x-auto whitespace-pre-wrap select-all">
                      {result.raw}
                    </div>
                  </details>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-20 border-t border-blue-50 dark:border-blue-950 py-6 text-center text-xs text-zinc-400 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-xs relative z-10">
        <p>© 2026 Fitodiagnosis AI - Analisis Kesehatan Tumbuhan Berbasis AI.</p>
      </footer>
    </div>
  );
}
