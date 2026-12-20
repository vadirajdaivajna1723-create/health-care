import React from 'react';
import { MessageSquareText } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAppData } from '../context/AppDataContext';
import { api } from '../services/api';
import ChatInterface from '../components/ChatInterface';
import MedicalDisclaimer from '../components/MedicalDisclaimer';

export default function MedicineChatbotPage() {
  const { t, language } = useLanguage();
  const { systemStatus } = useAppData();

  const welcomeMessage =
    language === 'kn'
      ? 'ನಮಸ್ಕಾರ! ನಾನು **ಮೆಡಿಕೇರ್ AI ಔಷಧ ಚಾಟ್‌ಬಾಟ್**. ಔಷಧಗಳ ಲೇಬಲ್ ಓದುವುದು, ಜೆನೆರಿಕ್ ಮತ್ತು ಬ್ರಾಂಡ್ ಹೆಸರುಗಳ ವ್ಯತ್ಯಾಸ, ಸುರಕ್ಷಿತ ಸಂಗ್ರಹಣೆ ಮತ್ತು ಸಾಮಾನ್ಯ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳ ಕುರಿತು ಪ್ರಶ್ನೆ ಕೇಳಿ.'
      : 'Hello! I am the **MediCare AI Medicine Chatbot**. Ask me about how to read medicine labels, differences between brand and generic drugs, storage guidelines, common side effects, and safe medication practices.';

  return (
    <div className="space-y-5">
      <ChatInterface
        title={t.chatbot.title}
        subtitle={t.chatbot.subtitle}
        placeholder={t.chatbot.placeholder}
        sendLabel={t.chatbot.send}
        clearLabel={t.chatbot.clearChat}
        suggestionsTitle={t.chatbot.suggestionsTitle}
        suggestions={t.chatbot.suggestions}
        safetyBanner={t.disclaimer.short}
        onSendMessage={api.askMedicineChatbot}
        aiConfigured={systemStatus.gemini}
        icon={MessageSquareText}
        welcomeMessage={welcomeMessage}
      />
      <MedicalDisclaimer />
    </div>
  );
}
