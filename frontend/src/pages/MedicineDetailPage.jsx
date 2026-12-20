import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  ExternalLink,
  FlaskConical,
  AlertTriangle,
  ShieldAlert,
  Thermometer,
  FileText,
  Stethoscope,
  Pill,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { fetchVerifiedMedicineById } from '../services/medicineApi';
import MedicalDisclaimer from '../components/MedicalDisclaimer';
import StatusBadge from '../components/StatusBadge';
import { DetailSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

function DetailSection({ icon: Icon, title, content, tone = 'default' }) {
  const { t } = useLanguage();
  const toneClasses =
    tone === 'danger'
      ? 'border-red-200/80 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20'
      : tone === 'amber'
      ? 'border-amber-200/80 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20'
      : '';
  const iconClasses =
    tone === 'danger'
      ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
      : tone === 'amber'
      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
      : 'bg-medical-50 text-medical-600 dark:bg-medical-950/60 dark:text-medical-400';

  return (
    <section className={`med-card p-5 sm:p-6 ${toneClasses}`}>
      <div className="flex items-center gap-2.5">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClasses}`}>
          <Icon className="h-4 w-4" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
      </div>
      <div className="mt-3.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line dark:text-slate-200">
        {content ? content : <span className="italic text-slate-400">{t.medicines.notProvided}</span>}
      </div>
    </section>
  );
}

export default function MedicineDetailPage() {
  const { id } = useParams();
  const { t } = useLanguage();
  const { toggleSaveMedicine, isMedicineSaved } = useAppData();

  const [medicine, setMedicine] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchVerifiedMedicineById(id)
      .then((data) => {
        if (!active) return;
        setMedicine(data.medicine);
        setRelated(data.related || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <DetailSkeleton />;

  if (error || !medicine) {
    return (
      <div className="space-y-4">
        <Link to="/medicines" className="med-btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" />
          {t.medicines.backToList}
        </Link>
        <EmptyState
          icon={AlertTriangle}
          title="Verified record unavailable"
          description={error || 'Could not locate this drug label in OpenFDA.'}
        />
      </div>
    );
  }

  const saved = isMedicineSaved(medicine.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/medicines" className="med-btn-secondary text-xs py-2">
          <ArrowLeft className="h-4 w-4" />
          {t.medicines.backToList}
        </Link>
        <button
          onClick={() => toggleSaveMedicine(medicine)}
          className={saved ? 'med-btn-primary text-xs py-2' : 'med-btn-secondary text-xs py-2'}
        >
          {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {saved ? t.medicines.saved : t.medicines.saveBookmark}
        </button>
      </div>

      <div className="med-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="verified">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {medicine.source}
              </StatusBadge>
              <StatusBadge
                variant={medicine.rxStatus === 'rx' ? 'rx' : medicine.rxStatus === 'otc' ? 'otc' : 'neutral'}
              >
                {medicine.rxStatus === 'rx'
                  ? t.medicines.rxRequired
                  : medicine.rxStatus === 'otc'
                  ? t.medicines.otc
                  : t.medicines.unknownStatus}
              </StatusBadge>
            </div>
            <h1 className="pt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {medicine.brandName}
            </h1>
            {medicine.genericName && (
              <p className="text-sm font-semibold text-medical-600 dark:text-medical-400">
                {t.medicines.generic}: {medicine.genericName}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-700 dark:bg-slate-900/60">
            <p className="font-semibold text-slate-500 dark:text-slate-400">{t.medicines.manufacturer}</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
              <Building2 className="h-3.5 w-3.5 text-medical-500" />
              {medicine.manufacturer || t.common.unknown}
            </p>
            {medicine.category && (
              <p className="mt-2 text-slate-600 dark:text-slate-300">
                <span className="font-semibold">{t.medicines.filterByCategory}:</span> {medicine.category}
              </p>
            )}
          </div>
        </div>

        {medicine.activeIngredients?.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <FlaskConical className="h-3.5 w-3.5 text-medical-500" />
              {t.medicines.sections.ingredients}
            </p>
            <div className="flex flex-wrap gap-2">
              {medicine.activeIngredients.map((ing, idx) => (
                <span
                  key={idx}
                  className="rounded-xl border border-medical-200 bg-medical-50 px-3 py-1 text-xs font-semibold text-medical-800 dark:border-medical-800 dark:bg-medical-950/60 dark:text-medical-200"
                >
                  {ing}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailSection icon={Stethoscope} title={t.medicines.sections.uses} content={medicine.uses} />
        <DetailSection
          icon={ShieldAlert}
          title={t.medicines.sections.warnings}
          content={medicine.warnings}
          tone="danger"
        />
        <DetailSection
          icon={AlertTriangle}
          title={t.medicines.sections.precautions}
          content={medicine.precautions}
          tone="amber"
        />
        <DetailSection icon={Activity} title={t.medicines.sections.sideEffects} content={medicine.sideEffects} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailSection icon={FileText} title={t.medicines.sections.dosage} content={medicine.dosage} />
        <DetailSection icon={Thermometer} title={t.medicines.sections.storage} content={medicine.storage} />
      </div>

      <section className="med-card p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {t.medicines.sections.sources}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {(medicine.references || []).map((ref) => (
            <a
              key={ref.url}
              href={ref.url}
              target="_blank"
              rel="noreferrer"
              className="med-btn-secondary text-xs py-2"
            >
              <span>{ref.label}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>
        {medicine.ndc?.length > 0 && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            NDC: {medicine.ndc.join(', ')}
            {medicine.effectiveTime ? ` · Label effective date: ${medicine.effectiveTime}` : ''}
          </p>
        )}
      </section>

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.medicines.sections.related}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((rel) => (
              <Link
                key={rel.id}
                to={`/medicines/${encodeURIComponent(rel.id)}`}
                className="med-card-interactive p-4"
              >
                <div className="flex items-center gap-2 text-medical-600 dark:text-medical-400">
                  <Pill className="h-4 w-4 shrink-0" />
                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {rel.brandName}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                  {rel.genericName}
                </p>
                <p className="mt-2 truncate text-[11px] text-slate-400">{rel.manufacturer}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <MedicalDisclaimer />
    </div>
  );
}
