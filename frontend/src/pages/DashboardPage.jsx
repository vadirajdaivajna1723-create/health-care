import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Pill,
  ScanLine,
  Stethoscope,
  Hospital,
  Siren,
  MessageSquareText,
  ArrowRight,
  Clock,
  MapPin,
  Navigation,
  Trash2,
  ShieldCheck,
  Database,
  Cpu,
  Map,
  Flame,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { api } from '../services/api';
import MedicalDisclaimer from '../components/MedicalDisclaimer';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const { t } = useLanguage();
  const { recentSearches, clearRecentSearches, systemStatus } = useAppData();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [nearbyFacilities, setNearbyFacilities] = useState([]);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const cleaned = heroSearch.trim();
    navigate(cleaned ? `/medicines?q=${encodeURIComponent(cleaned)}` : '/medicines');
  };

  const handleFindNearby = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await api.getNearbyFacilities({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            type: 'hospital',
            radius: 5000,
          });
          setNearbyFacilities((data.places || []).slice(0, 4));
        } catch (err) {
          setLocError(err.message);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocError(t.dashboard.locationDenied);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const modules = [
    {
      to: '/scanner',
      title: t.dashboard.cards.scannerTitle,
      desc: t.dashboard.cards.scannerDesc,
      icon: ScanLine,
      accent: 'from-medical-600 to-sky-500 text-white',
      badge: 'AI Vision',
      featured: true,
    },
    {
      to: '/medicines',
      title: t.dashboard.cards.medicinesTitle,
      desc: t.dashboard.cards.medicinesDesc,
      icon: Pill,
      accent: 'bg-medical-50 text-medical-700 dark:bg-medical-950/70 dark:text-medical-300',
      badge: 'OpenFDA',
    },
    {
      to: '/assistant',
      title: t.dashboard.cards.assistantTitle,
      desc: t.dashboard.cards.assistantDesc,
      icon: Sparkles,
      accent: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
      badge: 'Gemini AI',
    },
    {
      to: '/chatbot',
      title: t.dashboard.cards.chatbotTitle,
      desc: t.dashboard.cards.chatbotDesc,
      icon: MessageSquareText,
      accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
    },
    {
      to: '/doctors',
      title: t.dashboard.cards.doctorsTitle,
      desc: t.dashboard.cards.doctorsDesc,
      icon: Stethoscope,
      accent: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    },
    {
      to: '/hospitals',
      title: t.dashboard.cards.hospitalsTitle,
      desc: t.dashboard.cards.hospitalsDesc,
      icon: Hospital,
      accent: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
    },
    {
      to: '/emergency',
      title: t.dashboard.cards.emergencyTitle,
      desc: t.dashboard.cards.emergencyDesc,
      icon: Siren,
      accent: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
      danger: true,
    },
  ];

  const integrations = [
    { label: 'OpenFDA / RxNorm DB', ok: systemStatus.backend && systemStatus.openfda, icon: Database },
    { label: 'Gemini AI & Vision', ok: systemStatus.gemini, icon: Cpu },
    { label: 'Google Maps API', ok: systemStatus.googleMaps, fallback: 'OSM Live', icon: Map },
    { label: 'Firebase Suite', ok: systemStatus.firebase, fallback: 'Local', icon: Flame },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-medical-700 via-medical-600 to-sky-600 p-6 text-white shadow-card sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-56 w-56 rounded-full bg-teal-300/20 blur-3xl" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-200" />
            <span>
              {t.brandName} · {t.brandTagline}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {t.dashboard.welcomeTitle}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-medical-50 sm:text-base">
            {t.dashboard.welcomeSubtitle}
          </p>

          <form onSubmit={handleHeroSearch} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder={t.dashboard.searchPlaceholder}
                className="w-full rounded-xl bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none focus:ring-4 focus:ring-white/30"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-950 active:scale-[0.98]"
            >
              <span>{t.dashboard.searchButton}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/scanner"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
            >
              <ScanLine className="h-3.5 w-3.5" />
              {t.nav.scanner}
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.nav.assistant}
            </Link>
            <Link
              to="/emergency"
              className="inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-600"
            >
              <Siren className="h-3.5 w-3.5" />
              {t.topbar.emergencyCall}
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.dashboard.quickActionsTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.quickActionsSubtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {modules.map(({ to, title, desc, icon: Icon, accent, badge, danger, featured }) => (
            <Link
              key={to}
              to={to}
              className={`med-card-interactive group flex flex-col p-5 ${
                featured
                  ? 'sm:col-span-2 lg:col-span-1 xl:col-span-2 border-medical-200 dark:border-medical-800/70'
                  : ''
              } ${danger ? 'hover:border-red-300 dark:hover:border-red-800' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${
                    featured ? `bg-gradient-to-br ${accent} shadow-soft` : accent
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {badge && (
                  <span className="rounded-full bg-medical-50 px-2.5 py-0.5 text-[11px] font-semibold text-medical-700 dark:bg-medical-950/70 dark:text-medical-300">
                    {badge}
                  </span>
                )}
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {desc}
              </p>

              <div
                className={`mt-4 inline-flex items-center gap-1.5 text-xs font-semibold ${
                  danger
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-medical-600 dark:text-medical-400'
                }`}
              >
                <span>{t.dashboard.openModule}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="med-card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-medical-50 text-medical-600 dark:bg-medical-950/60 dark:text-medical-400">
                <Clock className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.dashboard.recentSearchesTitle}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {recentSearches.length > 0 && (
                <button
                  onClick={clearRecentSearches}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
                  title="Clear recent searches"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <Link
                to="/medicines"
                className="text-xs font-semibold text-medical-600 hover:underline dark:text-medical-400"
              >
                {t.dashboard.viewAllMedicines}
              </Link>
            </div>
          </div>

          {recentSearches.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
              {t.dashboard.recentSearchesEmpty}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {recentSearches.slice(0, 6).map((item) => (
                <Link
                  key={item.id || item.term}
                  to={`/medicines?q=${encodeURIComponent(item.term)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm transition hover:border-medical-200 hover:bg-medical-50/50 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-medical-800"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Pill className="h-4 w-4 shrink-0 text-medical-500" />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {item.term}
                    </span>
                  </div>
                  <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                    {item.resultCount !== null ? `${item.resultCount} found` : item.category}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="med-card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.dashboard.nearbyPreviewTitle}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.dashboard.nearbyPreviewSubtitle}
                </p>
              </div>
            </div>
            <Link
              to="/hospitals"
              className="text-xs font-semibold text-medical-600 hover:underline dark:text-medical-400"
            >
              {t.dashboard.openMaps}
            </Link>
          </div>

          <div className="mt-4">
            {nearbyFacilities.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
                <button
                  onClick={handleFindNearby}
                  disabled={locating}
                  className="med-btn-primary text-xs py-2"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {locating ? t.dashboard.locating : t.dashboard.locateMe}
                </button>
                {locError && <p className="text-xs text-red-600 dark:text-red-400">{locError}</p>}
              </div>
            ) : (
              <div className="space-y-2">
                {nearbyFacilities.map((place) => (
                  <div
                    key={place.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {place.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {place.address || place.source}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {place.distanceKm != null && (
                        <span className="text-xs font-semibold text-medical-600 dark:text-medical-400">
                          {place.distanceKm} km
                        </span>
                      )}
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-medical-50 p-1.5 text-medical-700 hover:bg-medical-100 dark:bg-medical-950/70 dark:text-medical-300"
                        title={t.maps.directions}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="med-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.dashboard.systemStatusTitle}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {integrations.map(({ label, ok, fallback, icon: Icon }) => (
              <StatusBadge key={label} variant={ok ? 'verified' : fallback ? 'neutral' : 'unverified'}>
                <Icon className="h-3 w-3" />
                {label}: {ok ? t.common.configured : fallback || t.common.notConfigured}
              </StatusBadge>
            ))}
          </div>
        </div>
      </section>

      <MedicalDisclaimer />
    </div>
  );
}
