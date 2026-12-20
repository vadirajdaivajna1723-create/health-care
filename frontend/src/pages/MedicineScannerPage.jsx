import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Upload,
  RefreshCw,
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  ShieldQuestion,
  X,
  Search,
  ExternalLink,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { api } from '../services/api';
import { searchVerifiedMedicines } from '../services/medicineApi';
import MedicalDisclaimer from '../components/MedicalDisclaimer';
import StatusBadge from '../components/StatusBadge';

export default function MedicineScannerPage() {
  const { t } = useLanguage();
  const { addScanRecord } = useAppData();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');

  const [previewUrl, setPreviewUrl] = useState('');
  const [previewMime, setPreviewMime] = useState('image/jpeg');
  const [dragging, setDragging] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [confirmedMatch, setConfirmedMatch] = useState(null);
  const [scanError, setScanError] = useState('');

  const [manualTerm, setManualTerm] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [manualMatches, setManualMatches] = useState([]);
  const [manualSearched, setManualSearched] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async (mode = facingMode) => {
    setCameraError('');
    setScanError('');
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Please upload a photo instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'Could not access the camera. Please grant camera permission or upload an image from your gallery.'
      );
    }
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (cameraOpen) startCamera(nextMode);
  };

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPreviewUrl(dataUrl);
    setPreviewMime('image/jpeg');
    setScanResult(null);
    setConfirmedMatch(null);
    stopCamera();
  };

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScanError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setScanError('Image size must be under 8 MB.');
      return;
    }
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(String(reader.result));
      setPreviewMime(file.type || 'image/jpeg');
      setScanResult(null);
      setConfirmedMatch(null);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    setPreviewUrl('');
    setScanResult(null);
    setConfirmedMatch(null);
    setScanError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!previewUrl) return;
    setAnalyzing(true);
    setScanError('');
    setConfirmedMatch(null);

    try {
      const data = await api.scanMedicineImage({
        imageBase64: previewUrl,
        mimeType: previewMime,
      });
      setScanResult(data);
      await addScanRecord(
        {
          clarity: data.clarity,
          brandName: data.extracted?.brandName || '',
          genericName: data.extracted?.genericName || '',
          strength: data.extracted?.strength || '',
          verified: false,
        },
        previewUrl
      );
    } catch (err) {
      setScanError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmMatch = (med) => {
    setConfirmedMatch(med);
    addScanRecord(
      {
        clarity: 'clear',
        brandName: med.brandName,
        genericName: med.genericName,
        strength: scanResult?.extracted?.strength || '',
        verified: true,
        matchedMedicineId: med.id,
      },
      null
    );
  };

  const handleManualVerify = async (e) => {
    e.preventDefault();
    const cleaned = manualTerm.trim();
    if (!cleaned) return;
    setManualLoading(true);
    setManualSearched(true);
    try {
      const data = await searchVerifiedMedicines({ q: cleaned, limit: 6 });
      setManualMatches(data.results || []);
    } catch {
      setManualMatches([]);
    } finally {
      setManualLoading(false);
    }
  };

  const isUnclear = scanResult && (scanResult.clarity === 'unclear' || !scanResult.extracted);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.scanner.title}
          </h1>
          <StatusBadge variant="rx" showIcon={false}>
            AI Vision + OCR
          </StatusBadge>
        </div>
        <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
          {t.scanner.subtitle}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div className="med-card p-5 space-y-4">
            <div className="flex flex-wrap gap-2.5">
              {!cameraOpen ? (
                <button onClick={() => startCamera(facingMode)} className="med-btn-primary text-xs sm:text-sm">
                  <Camera className="h-4 w-4" />
                  {t.scanner.startCamera}
                </button>
              ) : (
                <>
                  <button onClick={handleCapture} className="med-btn-primary text-xs sm:text-sm">
                    <ScanLine className="h-4 w-4" />
                    {t.scanner.capturePhoto}
                  </button>
                  <button onClick={handleFlipCamera} className="med-btn-secondary text-xs sm:text-sm">
                    <RefreshCw className="h-4 w-4" />
                    {t.scanner.flipCamera}
                  </button>
                  <button onClick={stopCamera} className="med-btn-secondary text-xs sm:text-sm">
                    <X className="h-4 w-4" />
                    {t.scanner.stopCamera}
                  </button>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="med-btn-secondary text-xs sm:text-sm"
              >
                <Upload className="h-4 w-4" />
                {t.scanner.uploadGallery}
              </button>

              {previewUrl && (
                <button onClick={handleClear} className="med-btn-secondary text-xs sm:text-sm ml-auto">
                  <RotateCcw className="h-4 w-4" />
                  {t.scanner.retake}
                </button>
              )}
            </div>

            {cameraError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                {cameraError}
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition ${
                dragging
                  ? 'border-medical-500 bg-medical-50/70 dark:bg-medical-950/40'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/50'
              }`}
            >
              {cameraOpen ? (
                <div className="relative w-full">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="h-[340px] w-full bg-black object-cover"
                  />
                  <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.3)]" />
                </div>
              ) : previewUrl ? (
                <div className="relative w-full p-2">
                  <img
                    src={previewUrl}
                    alt={t.scanner.previewTitle}
                    className="mx-auto max-h-[360px] w-auto rounded-xl object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-medical-100 text-medical-600 dark:bg-medical-950/80 dark:text-medical-400">
                    <ScanLine className="h-8 w-8" />
                  </div>
                  <p className="mt-4 max-w-sm text-sm font-medium text-slate-600 dark:text-slate-300">
                    {t.scanner.dropHint}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">JPG, PNG, or WebP · Max 8 MB</p>
                </div>
              )}
            </div>

            {previewUrl && !cameraOpen && (
              <button
                onClick={handleAnalyze}
                disabled={analyzing}
                className="med-btn-primary w-full py-3 text-sm"
              >
                <ScanLine className={`h-4 w-4 ${analyzing ? 'animate-pulse' : ''}`} />
                {analyzing ? t.scanner.analyzing : t.scanner.analyzeBtn}
              </button>
            )}

            {scanError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {scanError}
              </div>
            )}
          </div>

          <div className="med-card p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Lightbulb className="h-4 w-4 text-medical-600 dark:text-medical-400" />
              {t.scanner.tipsTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              {t.scanner.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-500" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="med-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.scanner.resultTitle}
              </h2>
              {confirmedMatch ? (
                <StatusBadge variant="verified">{t.scanner.verifiedBadge}</StatusBadge>
              ) : scanResult ? (
                <StatusBadge variant="unverified">{t.scanner.unverifiedBadge}</StatusBadge>
              ) : null}
            </div>

            {!scanResult && (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
                Capture or upload a clear photo of medicine packaging and click{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {t.scanner.analyzeBtn}
                </strong>
                . Unclear images are always flagged as unverified and never guessed.
              </div>
            )}

            {scanResult && isUnclear && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/45 dark:text-amber-100">
                <div className="flex items-start gap-2.5">
                  <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="text-sm font-bold">{t.scanner.unclearTitle}</h3>
                    <p className="mt-1 text-xs leading-relaxed">
                      {scanResult.message || scanResult.reason || t.scanner.unclearBody}
                    </p>
                    <button
                      onClick={handleClear}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {t.scanner.retake}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {scanResult?.extracted && (
              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs dark:border-slate-700 dark:bg-slate-900/50">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t.scanner.extractedFields.brand}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scanResult.extracted.brandName || t.scanner.notVisible}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t.scanner.extractedFields.generic}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scanResult.extracted.genericName || t.scanner.notVisible}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t.scanner.extractedFields.strength}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scanResult.extracted.strength || t.scanner.notVisible}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t.scanner.extractedFields.ingredients}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scanResult.extracted.activeIngredients?.length
                      ? scanResult.extracted.activeIngredients.join(', ')
                      : t.scanner.notVisible}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t.scanner.extractedFields.manufacturer}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right">
                    {scanResult.extracted.manufacturer || t.scanner.notVisible}
                  </span>
                </div>
                {scanResult.extracted.rawVisibleText && (
                  <div className="border-t border-slate-200 pt-2 dark:border-slate-700">
                    <p className="mb-1 font-semibold text-slate-500">
                      {t.scanner.extractedFields.rawText}
                    </p>
                    <p className="font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {scanResult.extracted.rawVisibleText}
                    </p>
                  </div>
                )}
              </div>
            )}

            {confirmedMatch && (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/35">
                <div>
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmed Verified Record ({confirmedMatch.source})
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                    {confirmedMatch.brandName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {confirmedMatch.genericName}
                  </p>
                </div>
                {confirmedMatch.uses && (
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 line-clamp-3">
                    <strong>Uses:</strong> {confirmedMatch.uses}
                  </p>
                )}
                {confirmedMatch.warnings && (
                  <p className="text-xs leading-relaxed text-red-700 dark:text-red-300 line-clamp-3">
                    <strong>Warnings:</strong> {confirmedMatch.warnings}
                  </p>
                )}
                <Link
                  to={`/medicines/${encodeURIComponent(confirmedMatch.id)}`}
                  className="med-btn-primary w-full py-2 text-xs"
                >
                  Open Full Verified Medicine Details
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {scanResult?.matches?.length > 0 && !confirmedMatch && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  {t.scanner.matchesTitle}
                </div>
                {scanResult.matches.map((med) => (
                  <div
                    key={med.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900/60"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{med.brandName}</p>
                    <p className="text-xs text-medical-600 dark:text-medical-400">{med.genericName}</p>
                    {med.manufacturer && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{med.manufacturer}</p>
                    )}
                    <div className="mt-2.5 flex gap-2">
                      <button
                        onClick={() => handleConfirmMatch(med)}
                        className="med-btn-primary flex-1 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.scanner.confirmMatch}
                      </button>
                      <Link
                        to={`/medicines/${encodeURIComponent(med.id)}`}
                        className="med-btn-secondary py-1.5 px-3 text-xs"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="med-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.scanner.manualVerifyTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.scanner.manualVerifyDesc}
            </p>
            <form onSubmit={handleManualVerify} className="flex gap-2">
              <input
                type="text"
                value={manualTerm}
                onChange={(e) => setManualTerm(e.target.value)}
                placeholder={t.scanner.manualVerifyPlaceholder}
                className="med-input py-2 text-xs"
              />
              <button type="submit" disabled={manualLoading} className="med-btn-secondary shrink-0 py-2 text-xs">
                <Search className="h-3.5 w-3.5" />
                {t.scanner.manualVerifyBtn}
              </button>
            </form>

            {manualLoading && <p className="text-xs text-medical-600">{t.common.loading}</p>}

            {!manualLoading && manualMatches.length > 0 && (
              <div className="space-y-2 pt-1">
                {manualMatches.slice(0, 4).map((m) => (
                  <Link
                    key={m.id}
                    to={`/medicines/${encodeURIComponent(m.id)}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs transition hover:border-medical-300 hover:bg-medical-50/50 dark:border-slate-700 dark:hover:border-medical-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{m.brandName}</p>
                      <p className="truncate text-slate-500">{m.genericName}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-medical-500" />
                  </Link>
                ))}
              </div>
            )}

            {!manualLoading && manualSearched && manualMatches.length === 0 && (
              <p className="text-xs text-slate-500">{t.medicines.noResultsDesc}</p>
            )}
          </div>
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}
