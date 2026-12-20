import React from 'react';
import { Stethoscope } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import NearbyFacilitiesView from '../components/NearbyFacilitiesView';

const DOCTOR_SPECIALTIES = [
  'General',
  'Cardiology',
  'Pediatrics',
  'Dermatology',
  'Orthopedics',
  'Dentist',
  'Gynecology',
  'ENT',
];

export default function NearbyDoctorsPage() {
  const { t } = useLanguage();
  return (
    <NearbyFacilitiesView
      type="doctor"
      title={t.maps.doctorsTitle}
      subtitle={t.maps.doctorsSubtitle}
      specialties={DOCTOR_SPECIALTIES}
      icon={Stethoscope}
    />
  );
}
