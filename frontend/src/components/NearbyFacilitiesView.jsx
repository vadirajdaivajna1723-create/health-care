import React, { useEffect, useState } from 'react';
import { MapPin, Navigation, Phone, Clock, Star, AlertCircle, ExternalLink, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import MedicalDisclaimer from './MedicalDisclaimer';
import StatusBadge from './StatusBadge';

export default function NearbyFacilitiesView({
  type = 'hospital',
  title,
  subtitle,
  specialties = [],
  icon: Icon,
}) {
  const { t } = useLanguage();
  const [coords, setCoords] = useState(null);
  const [places, setPlaces] = useState([]);
  const [source, setSource] = useState('');
  const [radius, setRadius] = useState(5000);
  const [specialty, setSpecialty] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPlace, setSelectedPlace] = useState(null);

  const fetchNearby = async (lat, lng, rad = radius, spec = specialty) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getNearbyFacilities({ lat, lng, type, radius: rad, specialty: spec });
      setPlaces(data.places || []);
      setSource(data.source || 'osm');
      setSelectedPlace((data.places || [])[0] || null);
    } catch (err) {
      setError(err.message);
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLocate = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(nextCoords);
        fetchNearby(nextCoords.lat, nextCoords.lng, radius, specialty);
      },
      () => {
        setError(t.dashboard.locationDenied);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  useEffect(() => {
    if (coords) {
      fetchNearby(coords.lat, coords.lng, radius, specialty);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius, specialty]);

  const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const mapCenterLat = selectedPlace?.lat ?? coords?.lat;
  const mapCenterLng = selectedPlace?.lng ?? coords?.lng;

  const embedUrl =
    mapCenterLat && mapCenterLng
      ? googleMapsKey
        ? `https://www.google.com/maps/embed/v1/search?key=${encodeURIComponent(
            googleMapsKey
          )}&q=${encodeURIComponent(
            specialty !== 'All' ? `${specialty} ${type}` : type
          )}&center=${mapCenterLat},${mapCenterLng}&zoom=13`
        : `https://www.openstreetmap.org/export/embed.html?bbox=${mapCenterLng - 0.04}%2C${
            mapCenterLat - 0.03
          }%2C${mapCenterLng + 0.04}%2C${
            mapCenterLat + 0.03
          }&layer=mapnik&marker=${mapCenterLat}%2C${mapCenterLng}`
      : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-medical-600 text-white shadow-soft dark:bg-medical-500 dark:text-slate-950">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>

        <StatusBadge variant={source === 'google_maps' || googleMapsKey ? 'verified' : 'neutral'}>
          <MapPin className="h-3.5 w-3.5" />
          {source === 'google_maps' || googleMapsKey ? t.maps.sourceNoteGoogle : 'OpenStreetMap Live Fallback'}
        </StatusBadge>
      </div>

      <div className="med-card flex flex-wrap items-center gap-3 p-4">
        <button onClick={handleLocate} disabled={loading} className="med-btn-primary text-xs sm:text-sm">
          <Navigation className="h-4 w-4" />
          {loading ? t.maps.locating : t.maps.locateBtn}
        </button>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.maps.radiusLabel}:
          </label>
          <select
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="med-input py-2 text-xs w-28"
          >
            <option value={2000}>2 km</option>
            <option value={5000}>5 km</option>
            <option value={10000}>10 km</option>
            <option value={20000}>20 km</option>
          </select>
        </div>

        {specialties.length > 0 && (
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="med-input py-2 text-xs w-48"
          >
            <option value="All">{t.maps.specialtyAll}</option>
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        )}

        {coords && (
          <span className="ml-auto text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="med-card overflow-hidden lg:col-span-3 min-h-[380px] flex flex-col">
          {embedUrl ? (
            <iframe
              title={title}
              src={embedUrl}
              className="h-[440px] w-full flex-1 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-medical-50 to-slate-50 p-8 text-center dark:from-slate-900 dark:to-surface-dark">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-medical-100 text-medical-600 dark:bg-medical-950 dark:text-medical-400">
                <Search className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                {t.maps.locateBtn}
              </h3>
              <p className="mt-1.5 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Allow browser geolocation to view real nearby{' '}
                {type === 'doctor' ? 'doctors and clinics' : 'hospitals and emergency centers'} on the live map.
              </p>
              <button onClick={handleLocate} disabled={loading} className="med-btn-primary mt-5 text-xs">
                <Navigation className="h-4 w-4" />
                {t.maps.locateBtn}
              </button>
            </div>
          )}
          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            {googleMapsKey ? t.maps.sourceNoteGoogle : t.maps.sourceNoteOsm}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3 max-h-[480px] overflow-y-auto pr-1">
          {!loading && coords && places.length === 0 && !error && (
            <div className="med-card p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.maps.noResults}
            </div>
          )}

          {places.map((place) => {
            const active = selectedPlace?.id === place.id;
            return (
              <div
                key={place.id}
                onClick={() => setSelectedPlace(place)}
                className={`med-card cursor-pointer p-4 transition ${
                  active
                    ? 'border-medical-500 ring-2 ring-medical-500/15 dark:border-medical-400'
                    : 'hover:border-medical-200 dark:hover:border-medical-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {place.name}
                    </h3>
                    {place.specialty && (
                      <p className="mt-0.5 text-[11px] font-medium text-medical-600 dark:text-medical-400 capitalize">
                        {place.specialty.replace(/;/g, ', ')}
                      </p>
                    )}
                  </div>
                  {place.distanceKm != null && (
                    <span className="shrink-0 rounded-full bg-medical-50 px-2.5 py-0.5 text-[11px] font-bold text-medical-700 dark:bg-medical-950/70 dark:text-medical-300">
                      {place.distanceKm} km
                    </span>
                  )}
                </div>

                {place.address && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{place.address}</span>
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {place.rating && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {place.rating} ({place.userRatingsTotal})
                    </span>
                  )}
                  {place.openingHours && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                      <Clock className="h-3 w-3" />
                      {place.openingHours}
                    </span>
                  )}
                  {place.emergency && (
                    <span className="rounded bg-red-50 px-1.5 py-0.5 font-semibold text-red-600 dark:bg-red-950/60 dark:text-red-300">
                      {t.maps.emergencyTag}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="med-btn-primary flex-1 py-1.5 text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {t.maps.directions}
                  </a>
                  {place.phone && (
                    <a
                      href={`tel:${place.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="med-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {t.maps.call}
                    </a>
                  )}
                  {place.website && (
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="med-btn-secondary py-1.5 px-2.5 text-xs"
                      aria-label="Website"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MedicalDisclaimer compact />
    </div>
  );
}
