import React from 'react';
import { Hospital } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import NearbyFacilitiesView from '../components/NearbyFacilitiesView';

const HOSPITAL_FILTERS = ['Emergency', 'Multi-Specialty', 'General', 'Eye', 'Dental', 'Maternity'];

export default function NearbyHospitalsPage() {
  const { t } = useLanguage();
  return (
    <NearbyFacilitiesView
      type="hospital"
      title={t.maps.hospitalsTitle}
      subtitle={t.maps.hospitalsSubtitle}
      specialties={HOSPITAL_FILTERS}
      icon={Hospital}
    />
  );
}
