import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import Layout from './components/Layout';

import DashboardPage from './pages/DashboardPage';
import AiAssistantPage from './pages/AiAssistantPage';
import MedicineDatabasePage from './pages/MedicineDatabasePage';
import MedicineDetailPage from './pages/MedicineDetailPage';
import MedicineScannerPage from './pages/MedicineScannerPage';
import MedicineChatbotPage from './pages/MedicineChatbotPage';
import NearbyDoctorsPage from './pages/NearbyDoctorsPage';
import NearbyHospitalsPage from './pages/NearbyHospitalsPage';
import EmergencyPage from './pages/EmergencyPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppDataProvider>
            <BrowserRouter>
              <Layout>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/assistant" element={<AiAssistantPage />} />
                  <Route path="/medicines" element={<MedicineDatabasePage />} />
                  <Route path="/medicines/:id" element={<MedicineDetailPage />} />
                  <Route path="/scanner" element={<MedicineScannerPage />} />
                  <Route path="/chatbot" element={<MedicineChatbotPage />} />
                  <Route path="/doctors" element={<NearbyDoctorsPage />} />
                  <Route path="/hospitals" element={<NearbyHospitalsPage />} />
                  <Route path="/emergency" element={<EmergencyPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Layout>
            </BrowserRouter>
          </AppDataProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
