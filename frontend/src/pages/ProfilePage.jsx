import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCircle, LogOut, Bookmark, ScanLine, Database, Cpu, Map, Flame, ExternalLink, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { t } = useLanguage();
  const { user, isFirebaseConfigured, signIn, signUp, signOut } = useAuth();
  const { savedMedicines, toggleSaveMedicine, scanHistory, systemStatus } = useAppData();

  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password, displayName);
      }
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const integrationRows = [
    {
      name: 'Express Secure Backend API',
      ok: systemStatus.backend,
      desc: 'Protects API keys and proxies OpenFDA, RxNorm, Gemini, and Maps requests.',
      icon: Database,
    },
    {
      name: 'OpenFDA & NIH RxNorm Drug Databases',
      ok: systemStatus.backend && systemStatus.openfda,
      desc: 'Live official public drug-label data with zero fake medicine entries.',
      icon: Database,
    },
    {
      name: 'Google Gemini AI & Vision OCR',
      ok: systemStatus.gemini,
      desc: 'Powers Health Assistant, Medicine Chatbot, and packaging photo scanner (GEMINI_API_KEY).',
      icon: Cpu,
    },
    {
      name: 'Google Maps & Places API',
      ok: systemStatus.googleMaps,
      desc: 'Fallback to live OpenStreetMap + Overpass API is active when key is omitted.',
      icon: Map,
      fallbackLabel: t.common.localMode,
    },
    {
      name: 'Firebase Auth, Firestore & Storage',
      ok: isFirebaseConfigured,
      desc: 'Syncs accounts, saved medicines, searches, and scanned photos in the cloud.',
      icon: Flame,
      fallbackLabel: t.common.localMode,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t.profile.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.profile.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="med-card p-6">
          {!isFirebaseConfigured ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                  <Flame className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Firebase Authentication
                  </h2>
                  <StatusBadge variant="unverified">{t.common.notConfigured}</StatusBadge>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t.profile.firebaseNotConfigured}
              </p>
              <div className="rounded-xl bg-slate-50 p-3 font-mono text-[11px] text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                VITE_FIREBASE_API_KEY=...
                <br />
                VITE_FIREBASE_PROJECT_ID=...
                <br />
                VITE_FIREBASE_STORAGE_BUCKET=...
                <br />
                VITE_FIREBASE_APP_ID=...
              </div>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-medical-100 text-medical-700 dark:bg-medical-950 dark:text-medical-300">
                  <UserCircle className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {user.displayName || 'MediCare AI User'}
                  </h2>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <StatusBadge variant="verified">Cloud Sync Active (Firestore & Storage)</StatusBadge>
              <div>
                <button onClick={signOut} className="med-btn-secondary text-xs">
                  <LogOut className="h-4 w-4" />
                  {t.profile.signOutBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {mode === 'signin' ? t.profile.signInTitle : t.profile.signUpTitle}
              </h2>

              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.profile.displayName}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="med-input"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.profile.email}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="med-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.profile.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="med-input"
                />
              </div>

              {authError && <p className="text-xs text-red-600 dark:text-red-400">{authError}</p>}

              <button type="submit" disabled={authLoading} className="med-btn-primary w-full">
                {mode === 'signin' ? t.profile.signInBtn : t.profile.signUpBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setAuthError('');
                }}
                className="w-full text-center text-xs font-semibold text-medical-600 hover:underline dark:text-medical-400"
              >
                {mode === 'signin' ? t.profile.switchToSignUp : t.profile.switchToSignIn}
              </button>
            </form>
          )}
        </section>

        <section className="med-card p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.profile.integrationsTitle}
          </h2>
          <div className="space-y-2.5">
            {integrationRows.map(({ name, ok, desc, icon: Icon, fallbackLabel }) => (
              <div
                key={name}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-medical-600 dark:text-medical-400" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>
                  </div>
                </div>
                <StatusBadge variant={ok ? 'verified' : fallbackLabel ? 'neutral' : 'unverified'}>
                  {ok ? t.common.configured : fallbackLabel || t.common.notConfigured}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="med-card p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Bookmark className="h-4 w-4 text-medical-600 dark:text-medical-400" />
            {t.profile.savedMedicines} ({savedMedicines.length})
          </h2>

          {savedMedicines.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No saved medicines yet. Bookmark any verified medicine from the Medicine Database.
            </p>
          ) : (
            <div className="space-y-2">
              {savedMedicines.map((med) => (
                <div
                  key={med.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <Link
                    to={`/medicines/${encodeURIComponent(med.id)}`}
                    className="min-w-0 flex-1 hover:text-medical-600"
                  >
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {med.brandName}
                    </p>
                    <p className="truncate text-xs text-slate-500">{med.genericName}</p>
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/medicines/${encodeURIComponent(med.id)}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-medical-600 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      onClick={() => toggleSaveMedicine(med)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="med-card p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <ScanLine className="h-4 w-4 text-medical-600 dark:text-medical-400" />
            {t.profile.scanHistory} ({scanHistory.length})
          </h2>
          {scanHistory.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No packaging scans yet. Open the AI Medicine Photo Scanner to get started.
            </p>
          ) : (
            <div className="space-y-2">
              {scanHistory.map((scan) => (
                <div
                  key={scan.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {scan.brandName || scan.genericName || 'Unclear Packaging Photo'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(scan.scannedAt).toLocaleString()}
                    </p>
                  </div>
                  <StatusBadge variant={scan.verified ? 'verified' : 'unverified'}>
                    {scan.verified ? 'Confirmed' : 'Unverified'}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
