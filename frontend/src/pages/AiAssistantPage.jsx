import React from 'react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { api } from '../services/api';
import ChatInterface from '../components/ChatInterface';
import MedicalDisclaimer from '../components/MedicalDisclaimer';

export default function AiAssistantPage() {
  const { t, language } = useLanguage();
  const { systemStatus } = useAppData();

  const welcomeMessage =
    language === 'kn'
      ? 'ನಮಸ್ಕಾರ! ನಾನು **ಮೆಡಿಕೇರ್ AI ಆರೋಗ್ಯ ಸಹಾಯಕ**. ನಿಮ್ಮ ಆರೋಗ್ಯದ ಕಾಳಜಿಗಳು ಅಥವಾ ಲಕ್ಷಣಗಳ ಬಗ್ಗೆ ಸರಳ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ. ನಾನು ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ ಮಾಹಿತಿ ಮತ್ತು ಯಾವಾಗ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಬೇಕು ಎಂಬ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ. (ನಾನು ರೋಗನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ ಅಥವಾ ಔಷಧಿಯನ್ನು ಸೂಚಿಸುವುದಿಲ್ಲ.)'
      : 'Hello! I am the **MediCare AI Health Assistant**. Share a health concern or symptom to receive plain-language information, general care pathways, and guidance on when to seek professional medical attention. (I never diagnose diseases with certainty or independently prescribe medicines.)';

  return (
    <div className="space-y-5">
      <ChatInterface
        title={t.assistant.title}
        subtitle={t.assistant.subtitle}
        placeholder={t.assistant.placeholder}
        sendLabel={t.assistant.send}
        clearLabel={t.assistant.clearChat}
        suggestionsTitle={t.assistant.suggestionsTitle}
        suggestions={t.assistant.suggestions}
        safetyBanner={t.assistant.safetyBanner}
        onSendMessage={api.askHealthAssistant}
        aiConfigured={systemStatus.gemini}
        icon={Sparkles}
        welcomeMessage={welcomeMessage}
      />
      <MedicalDisclaimer />
    </div>
  );
}
