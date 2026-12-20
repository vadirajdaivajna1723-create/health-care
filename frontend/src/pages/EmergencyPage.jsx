import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Siren,
  Phone,
  MapPin,
  Copy,
  Check,
  AlertTriangle,
  HeartPulse,
  Hospital,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const EMERGENCY_CONTACTS = [
  {
    number: '112',
    label: 'National Emergency Helpline (India)',
    desc: 'Police, Fire & Ambulance unified emergency number',
    tone: 'danger',
  },
  {
    number: '108',
    label: 'Emergency Ambulance (India)',
    desc: '24×7 medical emergency & trauma ambulance service',
    tone: 'danger',
  },
  {
    number: '102',
    label: 'Maternal & Child Ambulance',
    desc: 'Free ambulance for pregnant women and infants',
    tone: 'medical',
  },
  {
    number: '104',
    label: 'Health Advice Helpline (Karnataka / India)',
    desc: '24×7 government medical helpline & counseling',
    tone: 'medical',
  },
  {
    number: '1800-11-6117',
    label: 'National Poison Information Centre',
    desc: 'AIIMS New Delhi — suspected poisoning / overdose guidance',
    tone: 'amber',
  },
  {
    number: '911',
    label: 'North America Emergency',
    desc: 'Use if located in the US or Canada',
    tone: 'neutral',
  },
];

const FIRST_AID_STEPS = [
  'Stay calm and ensure the area is safe for you and the person needing help.',
  'Call local emergency services (112 / 108) immediately before trying home remedies.',
  'Share your exact address or GPS coordinates below with the dispatcher.',
  'Do NOT give food, water, or unprescribed medicine to an unconscious or choking person.',
  'Keep the person comfortable and monitor breathing until emergency responders arrive.',
];

export default function EmergencyPage() {
  const { t } = useLanguage();
  const [coords, setCoords] = useState(null);
  const [locError, setLocError] = useState('');
  const [locating, setLocating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGetLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
          accuracy: Math.round(pos.coords.accuracy),
        });
        setLocating(false);
      },
      () => {
        setLocError(t.dashboard.locationDenied);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCopy = () => {
    if (!coords) return;
    const text = `Emergency location: https://maps.google.com/?q=${coords.lat},${coords.lng} (${coords.lat}, ${coords.lng})`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Siren className="h-3.5 w-3.5 animate-pulse" />
              <span>24×7 Emergency Guidance</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t.emergency.title}</h1>
            <p className="mt-2 text-sm text-red-50">{t.emergency.subtitle}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:flex-col shrink-0">
            <a
              href="tel:112"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-red-700 shadow-sm transition hover:bg-red-50"
            >
              <Phone className="h-4 w-4" />
              Call 112 Now
            </a>
            <Link
              to="/hospitals"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Hospital className="h-4 w-4" />
              {t.emergency.nearestHospitalsBtn}
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t.emergency.quickCallTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EMERGENCY_CONTACTS.map((c) => {
            const toneCls =
              c.tone === 'danger'
                ? 'border-red-200 hover:border-red-400 dark:border-red-900/60'
                : c.tone === 'amber'
                ? 'border-amber-200 hover:border-amber-400 dark:border-amber-900/60'
                : 'border-slate-200 hover:border-medical-300 dark:border-slate-800';
            const numCls =
              c.tone === 'danger'
                ? 'text-red-600 dark:text-red-400'
                : c.tone === 'amber'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-medical-600 dark:text-medical-400';

            return (
              <a
                key={c.number}
                href={`tel:${c.number}`}
                className={`med-card-interactive flex flex-col justify-between p-5 ${toneCls}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-2xl font-extrabold tracking-tight ${numCls}`}>
                      {c.number}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Phone className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{c.label}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.desc}</p>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="med-card p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-medical-50 text-medical-600 dark:bg-medical-950/60 dark:text-medical-400">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.emergency.shareLocationTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Useful when reading your location to an ambulance dispatcher
              </p>
            </div>
          </div>

          <button onClick={handleGetLocation} disabled={locating} className="med-btn-primary text-xs">
            <MapPin className="h-4 w-4" />
            {locating ? t.maps.locating : t.emergency.getLocation}
          </button>

          {locError && <p className="text-xs text-red-600 dark:text-red-400">{locError}</p>}

          {coords && (
            <div className="space-y-3 rounded-2xl border border-medical-200 bg-medical-50/50 p-4 dark:border-medical-800 dark:bg-medical-950/30">
              <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                {coords.lat}, {coords.lng}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Estimated accuracy: ±{coords.accuracy} meters
              </p>
              <div className="flex flex-wrap gap-2">
                <button onClick={handleCopy} className="med-btn-secondary text-xs py-1.5">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? t.emergency.copied : t.emergency.copyLocation}
                </button>
                <a
                  href={`https://maps.google.com/?q=${coords.lat},${coords.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="med-btn-secondary text-xs py-1.5"
                >
                  Open in Maps
                </a>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              {t.emergency.firstAidTitle}
            </h3>
            <ol className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-5">
              {FIRST_AID_STEPS.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="med-card border-red-200/80 bg-red-50/40 p-6 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-red-900 dark:text-red-200">
              {t.emergency.redFlagsTitle}
            </h2>
          </div>

          <ul className="mt-4 space-y-3">
            {t.emergency.redFlags.map((flag, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-white/85 p-3 text-sm text-slate-800 shadow-sm dark:bg-surface-dark/80 dark:text-slate-100"
              >
                <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
