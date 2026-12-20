import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Pill,
  Database,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  ShieldCheck,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import {
  MEDICINE_CATEGORIES,
  POPULAR_VERIFIED_QUERIES,
  searchVerifiedMedicines,
} from '../services/medicineApi';
import MedicalDisclaimer from '../components/MedicalDisclaimer';
import StatusBadge from '../components/StatusBadge';
import { CardSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function MedicineDatabasePage() {
  const { t } = useLanguage();
  const { addRecentSearch, toggleSaveMedicine, isMedicineSaved } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') || '';
  const initialCat = searchParams.get('category') || 'All';

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [results, setResults] = useState([]);
  const [rxSuggestions, setRxSuggestions] = useState([]);
  const [sourceName, setSourceName] = useState('OpenFDA Drug Label API');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async (searchTerm, cat) => {
    const cleaned = String(searchTerm || '').trim();
    if (!cleaned && (!cat || cat === 'All')) {
      setResults([]);
      setRxSuggestions([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setError('');
    setHasSearched(true);
    try {
      const data = await searchVerifiedMedicines({ q: cleaned, category: cat, limit: 15 });
      setResults(data.results || []);
      setRxSuggestions(data.rxnormSuggestions || []);
      if (data.source) setSourceName(data.source);
      if (cleaned) {
        addRecentSearch(cleaned, { category: cat, resultCount: (data.results || []).length });
      }
    } catch (err) {
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const cParam = searchParams.get('category') || 'All';
    setQuery(qParam);
    setCategory(cParam);
    if (qParam || (cParam && cParam !== 'All')) {
      runSearch(qParam, cParam);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (category && category !== 'All') next.category = category;
    setSearchParams(next);
  };

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (nextCat && nextCat !== 'All') next.category = nextCat;
    if (next.q || next.category) {
      setSearchParams(next);
    }
  };

  const handleQuickQuery = (term) => {
    setQuery(term);
    setSearchParams({ q: term, ...(category !== 'All' ? { category } : {}) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.medicines.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            {t.medicines.subtitle}
          </p>
        </div>
        <StatusBadge variant="verified" className="self-start">
          <Database className="h-3.5 w-3.5" />
          {t.medicines.sourceBadge}
        </StatusBadge>
      </div>

      <div className="med-card p-5 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.medicines.searchPlaceholder}
              className="med-input pl-10"
            />
          </div>
          <div className="flex items-center gap-2 md:w-56">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="med-input"
              aria-label={t.medicines.filterByCategory}
            >
              {MEDICINE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? t.medicines.categoryAll : cat}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="med-btn-primary shrink-0 px-6">
            <Search className="h-4 w-4" />
            {t.medicines.searchBtn}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.medicines.popularQueries}
          </span>
          {POPULAR_VERIFIED_QUERIES.map((term) => (
            <button
              key={term}
              onClick={() => handleQuickQuery(term)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-medical-300 hover:bg-medical-50 hover:text-medical-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-medical-700 dark:hover:text-medical-300"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {rxSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500 dark:text-slate-400">
            NIH RxNorm related terms:
          </span>
          {rxSuggestions.map((s) => (
            <button
              key={s}
              onClick={() => handleQuickQuery(s)}
              className="rounded-lg bg-medical-50 px-2.5 py-1 font-medium text-medical-700 hover:bg-medical-100 dark:bg-medical-950/60 dark:text-medical-300"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-semibold">Unable to query verified medicine source</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-medical-600 dark:text-medical-400">
            {t.medicines.loading}
          </p>
          <CardSkeleton count={6} />
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-900 dark:text-white">{results.length}</strong> verified
              drug label record(s)
            </span>
            <span>Source: {sourceName}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((med) => {
              const saved = isMedicineSaved(med.id);
              return (
                <div key={med.id} className="med-card-interactive flex flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                        {med.brandName}
                      </h3>
                      {med.genericName && (
                        <p className="mt-0.5 truncate text-xs font-medium text-medical-600 dark:text-medical-400">
                          {t.medicines.generic}: {med.genericName}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => toggleSaveMedicine(med)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-medical-50 hover:text-medical-600 dark:hover:bg-slate-800"
                      title={saved ? t.medicines.saved : t.medicines.saveBookmark}
                    >
                      {saved ? (
                        <BookmarkCheck className="h-4 w-4 text-medical-600 dark:text-medical-400" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <StatusBadge
                      variant={med.rxStatus === 'rx' ? 'rx' : med.rxStatus === 'otc' ? 'otc' : 'neutral'}
                      showIcon={false}
                    >
                      {med.rxStatus === 'rx'
                        ? t.medicines.rxRequired
                        : med.rxStatus === 'otc'
                        ? t.medicines.otc
                        : t.medicines.unknownStatus}
                    </StatusBadge>
                    {med.category && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 truncate max-w-[180px]">
                        {med.category}
                      </span>
                    )}
                  </div>

                  {med.uses && (
                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {med.uses}
                    </p>
                  )}

                  {med.manufacturer && (
                    <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{med.manufacturer}</span>
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <Link
                      to={`/medicines/${encodeURIComponent(med.id)}`}
                      className="med-btn-secondary w-full py-2 text-xs"
                    >
                      <span>{t.medicines.details}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!loading && hasSearched && !error && results.length === 0 && (
        <EmptyState
          icon={Pill}
          title={t.medicines.noResultsTitle}
          description={t.medicines.noResultsDesc}
          action={
            <button onClick={() => handleQuickQuery('Acetaminophen')} className="med-btn-primary text-xs">
              Try "Acetaminophen"
            </button>
          }
        />
      )}

      <div className="med-card flex items-start gap-3.5 p-5 border-medical-100 bg-medical-50/40 dark:border-medical-900/50 dark:bg-medical-950/20">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-medical-100 text-medical-700 dark:bg-medical-900/70 dark:text-medical-300">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {t.medicines.scalableNoteTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {t.medicines.scalableNoteDesc}
          </p>
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}
