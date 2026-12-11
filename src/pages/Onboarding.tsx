import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award, Globe, FileCheck, ChevronRight, ChevronLeft, Check,
  Loader2, Sparkles, MessageCircle, Send
} from 'lucide-react';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useAuthStore } from '../stores/authStore';
import { REGIONS } from '../config/locality';
import { cn } from '../lib/utils';
import { refreshAiContext } from '../lib/aiPayload';
import { requestAi } from '../lib/ai';
import { useT } from '../i18n/hooks';
import type { ChatMessage } from '../types';

// Ro'yxat src/config/locality.ts'dan — ro'yxatdan o'tish va sozlamalar bilan bir xil qiymatlar.

const SUBJECTS = [
  'Matematika', 'Fizika', 'Biologiya', 'Kimyo', 'Informatika',
  'Ona tili', 'Ingliz tili', 'Tarix', 'Geografiya', 'Adabiyot'
];

const GRADES = ['5', '4', '3'];
const EXAMS = ['IELTS', 'TOEFL', 'CEFR', 'SAT', 'DTM'];

const PERSONALITY_QUESTIONS = [
  { id: 'q1', question: "Bo'sh vaqtingizda nimadir qilishni yaxshi ko'rasiz?", options: ['Kitob o\'qish', 'Sport', 'Musobaqalarga tayyorgarlik', 'Ijodkorlik', 'Do\'stlar bilan'], type: 'multi' },
  { id: 'q2', question: "Qaysi fanlar sizga eng qiziq?", options: ['Matematika', 'Fizika', 'Biologiya', 'Adabiyot', 'Tarix', 'Ingliz tili', 'Informatika'], type: 'multi' },
  { id: 'q3', question: "Muammolarni hal qilishni yoqtirasizmi?", options: ['Ha, juda yoqadi', 'Ba\'zan', 'Yo\'q, yoqtirmayman'], type: 'single' },
  { id: 'q4', question: "Odamlar bilan ishlashni yoqtirasizmi?", options: ['Ha, juda yoqadi', 'Qisman', 'Yo\'q, yolg\'iz ishlashni afzal ko\'raman'], type: 'single' },
  { id: 'q5', question: "Sizni nima motivatsiya qiladi?", options: ['Pul topish', 'Jamiyatga foyda keltirish', 'Yangi narsalarni o\'rganish', 'Martaba qilish', 'Ijodkorlik ozodligi'], type: 'multi' },
  { id: 'q6', question: "Qanday ish muhitini afzal ko'rasiz?", options: ['Ofis, jamoa bilan', 'Uydan ishlash', 'Dalada, harakatda', 'Ilmiy laboratoriya', 'Ijodkor studiya'], type: 'single' },
  { id: 'q7', question: "Liderlik xususiyatlaringiz qanday?", options: ['Lider bo\'lishni yaxshi ko\'raman', 'Qo\'llab-quvvatlovchi bo\'lishni afzal ko\'raman', 'Mustaqil ishlashni yaxshi ko\'raman', 'Jamoa a\'zosi sifatida ishlashni yoqtiramman'], type: 'single' },
  { id: 'q8', question: "Yangi narsalarni qanday o'rganasiz?", options: ['O\'qib, tinglab', 'Amaliyot qilib', 'Munasabatlarda', 'Video ko\'rib', 'Yozib'], type: 'multi' },
  { id: 'q9', question: "Bosim ostida ishlay olasizmi?", options: ['Ha, bu meni rag\'batlantiradi', 'O\'rtacha darajada', 'Yo\'q, sokin muhitni afzal ko\'raman'], type: 'single' },
  { id: 'q10', question: "Batafsillikka e'tibor berasizmi?", options: ['Ha, har bir detal muhim', 'O\'rtacha', 'Yo\'q, katta rasmni ko\'rishni afzal ko\'raman'], type: 'single' },
  { id: 'q11', question: "Texnologiyalar qiziqtrdimi?", options: ['Ha, yangi texnologiyalarni sinab ko\'rishadi', 'O\'rtacha qiziqish', 'Yo\'q, an\'anaviy yo\'llarni afzal ko\'raman'], type: 'single' },
  { id: 'q12', question: "San'at va ijodkorlik siz uchun qanchalik muhim?", options: ['Juda muhim', 'O\'rtacha', 'Unchalik muhim emas'], type: 'single' },
  { id: 'q13', question: "Kompyuterda ishlashni yoqtirasizmi?", options: ['Ha, kun bo\'yi kompyuter oldida bo\'lishadi', 'O\'rtacha', 'Yo\'q, faolroq ishni afzal ko\'raman'], type: 'single' },
  { id: 'q14', question: "Xalqaro tajriba sizni qiziqtiradimi?", options: ['Ha, chet elda ishlash istagim bor', 'Qisman', 'O\'zbekistonda ishlashni afzal ko\'raman'], type: 'single' },
  { id: 'q15', question: "Qanday natijalar sizga eng muhim?", options: ['Moliyaviy muvaffaqiyat', 'Jamiyatga ta\'sir', 'Ilmiy kashfiyotlar', 'Ijodkor muvaffaqiyat', 'Shaxsiy o\'sish'], type: 'multi' },
  { id: 'q16', question: "Mantiqiy fikrlashni yoqtirasizmi?", options: ['Ha, matematika va mantikqqa qiziquvchiman', 'O\'rtacha', 'Yo\'q, intuitiv qarorlarni afzal ko\'raman'], type: 'single' },
  { id: 'q17', question: "Boshqalarga yordam berish sizga qanday tuyuladi?", options: ['Bu mening asosiy maqsadim', 'Qachon kerak bo\'lsa yordam beraman', 'O\'zim uchun vaqt ajratishni afzal ko\'raman'], type: 'single' },
  { id: 'q18', question: "Uzoq muddatli rejalashtirishni yoqtirasizmi?", options: ['Ha, batafsil rejalar tuzishadi', 'O\'rtacha', 'Yo\'q, vaziyatga qarab harakat qilishadi'], type: 'single' },
  { id: 'q19', question: "Ma'ruza qilishni yoqtirasizmi?", options: ['Ha, odamlar gapirishni yaxshi ko\'raman', 'O\'rtacha', 'Yo\'q, tinglovchi bo\'lishni afzal ko\'raman'], type: 'single' },
  { id: 'q20', question: "Tahliliy fikrlash qobiliyatingiz qanday?", options: ['Kuchli, ma\'lumotlarni tahlil qilishni yoqtiramman', 'O\'rtacha', 'Sekin qarorlar qabul qilishni yoqtiramman'], type: 'single' },
];

export default function Onboarding() {
  const t = useT();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const {
    currentStep, setStep, basicInfo, setBasicInfo, academicInfo, setAcademicInfo,
    personalityAnswers, setPersonalityAnswer, addChatMessage,
    isTyping, setIsTyping, saving, saveStep1, saveStep2, saveStep3,
    completeOnboarding, generateReport, fetchProfile, loading
  } = useOnboardingStore();

  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewNote, setInterviewNote] = useState<string | null>(null);
  const [skipAsk, setSkipAsk] = useState<null | 'chat' | 'steps'>(null);
  const [skipping, setSkipping] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [localMessages, isTyping]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/kirish?mode=signup&redirect=/onboarding');
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (profile?.onboarding_completed) {
      navigate('/dashboard');
    }
  }, [profile, navigate]);

  const handleStep1Next = useCallback(async () => {
    const { error } = await saveStep1();
    if (!error) setStep(2);
    else setStepError(error);
  }, [saveStep1, setStep]);

  const handleStep2Next = useCallback(async () => {
    const { error } = await saveStep2();
    if (!error) setStep(3);
    else setStepError(error);
  }, [saveStep2, setStep]);

  const handleStep3Next = useCallback(async () => {
    const { error } = await saveStep3();
    if (!error) setStep(4);
    else setStepError(error);
  }, [saveStep3, setStep]);

  const startAIInterview = useCallback(() => {
    setInterviewStarted(true);
    const welcomeMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: t("Salom! Men sizning Keleshek AI Kasbiy Mentorigiz. Sizga bir nechta savollar beraman - qiziqishlaringiz, kuchiyoqlaringiz va kelajakdagi maqsadlaringizni tushunish uchun. Oxirida sizga shaxsiy kasbiy tahlil hisobotini yarataman.\n\nBoshladik! O'zingiz haqingizda gapiring. Qaysi sinfda o'qiysiz va qanday fanlar sizga yoqadi?"),
      timestamp: new Date().toISOString()
    };
    setLocalMessages([welcomeMessage]);
    addChatMessage(welcomeMessage);
  }, [addChatMessage, t]);

  const sendMessage = useCallback(async () => {
    if (!chatInput.trim() || isTyping) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: new Date().toISOString()
    };

    setLocalMessages(prev => [...prev, userMessage]);
    addChatMessage(userMessage);
    setChatInput('');
    setIsTyping(true);
    setInterviewNote(null);

    try {
      const allMessages = [...localMessages, userMessage];
      const ctx = await refreshAiContext(user?.id);

      const res = await requestAi({
        action: 'mentor_chat',
        // Anketa bosqichida test hali topshirilmagan: store bo'sh javoblar
        // asosida ham ball chiqaradi va ularni yuborish modelga soxta
        // "test natijangiz" degan gap qildirdi.
        topCareers: ctx.hasResult ? ctx.topCareers : [],
        answers: ctx.answers,
        report: ctx.hasResult ? ctx.report : {},
        messages: allMessages.map(m => ({ role: m.role, content: m.content })),
        basic_info: {
          fullName: basicInfo.fullName,
          grade: basicInfo.grade === null ? undefined : String(basicInfo.grade),
          region: basicInfo.region,
          school: basicInfo.school,
        },
        academic_info: academicInfo,
      });

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.text
          ?? (res.code === 'rate_limited'
            ? t('Bugungi AI limiti tugadi — ertaga davom ettiramiz.')
            : t('Afsuski javob kelmadi. Savolni qayta yuborib ko‘ring.')),
        timestamp: new Date().toISOString()
      };

      setLocalMessages(prev => [...prev, aiMessage]);
      addChatMessage(aiMessage);
      if (!res.ok) setInterviewNote(res.message ?? t('AI bilan bog‘lanib bo‘lmadi.'));
      else if (res.code === 'not_configured') setInterviewNote(res.message ?? t('AI kaliti hali sozlanmagan.'));
    } catch (err) {
      console.error('Chat error:', err);
      const fallbackMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: t('Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko‘ring.'),
        timestamp: new Date().toISOString()
      };
      setLocalMessages(prev => [...prev, fallbackMessage]);
      addChatMessage(fallbackMessage);
      setInterviewNote(t('AI suhbati vaqtinchalik ishlamayapti — savollaringiz brauzerda saqlanadi.'));
    } finally {
      setIsTyping(false);
    }
  }, [chatInput, isTyping, localMessages, basicInfo, academicInfo, addChatMessage, setIsTyping, user?.id, t]);

  const finishInterview = useCallback(async () => {
    const { error } = await generateReport();
    if (error) {
      setInterviewNote(error);
      return;
    }
    await completeOnboarding();
    navigate('/dashboard?welcome=true');
  }, [generateReport, completeOnboarding, navigate]);

  const skipNow = useCallback(async () => {
    setSkipping(true);
    const { error } = await completeOnboarding();
    setSkipping(false);
    setSkipAsk(null);
    if (error) {
      setInterviewNote(t('Saqlanmadi: {error}', { error }));
      return;
    }
    navigate('/dashboard?welcome=true');
  }, [completeOnboarding, navigate, t]);

  // Memoized handlers for input changes
  const handleBasicInfoChange = useCallback((field: string, value: string | number | null) => {
    setBasicInfo({ [field]: value });
  }, [setBasicInfo]);

  const handleSubjectToggle = useCallback((subject: string) => {
    const current = academicInfo.favoriteSubjects;
    if (current.includes(subject)) {
      setAcademicInfo({ favoriteSubjects: current.filter(s => s !== subject) });
    } else {
      setAcademicInfo({ favoriteSubjects: [...current, subject] });
    }
  }, [academicInfo.favoriteSubjects, setAcademicInfo]);

  const handleGradeSelect = useCallback((subject: string, grade: string) => {
    setAcademicInfo({ currentGrades: { ...academicInfo.currentGrades, [subject]: grade } });
  }, [academicInfo.currentGrades, setAcademicInfo]);

  const handleLanguageChange = useCallback((lang: string, level: string) => {
    const current = academicInfo.languages.filter(l => l.name !== lang);
    if (level) {
      setAcademicInfo({ languages: [...current, { name: lang, level }] });
    } else {
      setAcademicInfo({ languages: current });
    }
  }, [academicInfo.languages, setAcademicInfo]);

  const handleCertificateChange = useCallback((exam: string, score: string) => {
    const current = academicInfo.certificates.filter(c => c.name !== exam);
    if (score) {
      setAcademicInfo({ certificates: [...current, { name: exam, score, year: new Date().getFullYear() }] });
    } else {
      setAcademicInfo({ certificates: current });
    }
  }, [academicInfo.certificates, setAcademicInfo]);

  const handlePersonalityAnswer = useCallback((questionId: string, option: string, isMulti: boolean) => {
    if (isMulti) {
      const current = (personalityAnswers[questionId] as string[]) || [];
      if (current.includes(option)) {
        setPersonalityAnswer(questionId, current.filter(o => o !== option));
      } else {
        setPersonalityAnswer(questionId, [...current, option]);
      }
    } else {
      setPersonalityAnswer(questionId, option);
    }
  }, [personalityAnswers, setPersonalityAnswer]);

  const handleNextStep = useCallback(() => {
    setStepError(null);
    if (currentStep === 1) handleStep1Next();
    else if (currentStep === 2) handleStep2Next();
    else if (currentStep === 3) handleStep3Next();
  }, [currentStep, handleStep1Next, handleStep2Next, handleStep3Next]);

  const skipPanel = (
    target: 'chat' | 'steps',
    text: string,
  ) =>
    skipAsk === target ? (
      <div
        role="dialog"
        aria-label={t('O\'tkazib yuborishni tasdiqlang')}
        className="mt-3 rounded-2xl border border-violet-200 bg-violet-50 p-4"
      >
        <p className="text-sm text-gray-700">{text}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={skipNow}
            disabled={skipping}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-700 disabled:opacity-60"
          >
            {skipping ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
            {skipping ? t('Saqlanmoqda...') : t("Ha, o'tkazib yuborish")}
          </button>
          <button
            onClick={() => setSkipAsk(null)}
            disabled={skipping}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
          >
            {t("Yo'q, davom etish")}
          </button>
        </div>
      </div>
    ) : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white flex items-center justify-center">
        <Loader2 className="animate-spin text-violet-500" size={32} />
      </div>
    );
  }

  // Bosqich sarlavhalari pastdagi bloklar bilan bir xil bo'lishi kerak.
  const onboardingSteps = ['Asosiy ma\'lumotlar', 'Akademik ma\'lumot', 'Shaxsiyat testi', 'Maqsad'];

  return (
    <div className="min-h-screen">
      <div className="grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* Chap panel — foto va nima kutayotgani */}
        <aside className="relative hidden overflow-hidden bg-keleshek-ink lg:block">
          <img
            src="/images/photos/student-boy.jpg"
            alt={t('O\'quvchi')}
            className="absolute inset-0 h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-keleshek-ink/70 via-keleshek-purple-deep/70 to-keleshek-ink/90" />
          <div className="grain absolute inset-0" />

          <div className="relative flex h-full flex-col justify-between p-10">
            <div className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="Keleshek AI" className="h-9 w-9 object-contain" />
              <span className="font-display text-lg font-extrabold text-white">
                Keleshek<span className="text-keleshek-purple-mist">AI</span>
              </span>
            </div>

            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight text-white">
                {t('Seni yaxshiroq tanishaylik')}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/70">
                {t("4 ta qisqa bosqich — shundan so'ng AI senga mos kasb, universitet va o'quv rejasini taklif qiladi.")}
              </p>

              <div className="mt-8 space-y-3">
                {[
                  "O'zing haqingda asosiy ma'lumot",
                  'Yoqtirgan fanlaring va baholaring',
                  "Shaxsiyat va ko'nikma savollari",
                  "Maqsading — kasb va universitet",
                ].map((item, i) => (
                  <motion.div
                    key={item}
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="glass-frost flex items-center gap-3 rounded-3xl border border-white/15 bg-white/10 px-4 py-3"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
                      <Check size={14} />
                    </span>
                    <span className="text-sm text-white/90">{t(item)}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <p className="text-xs text-white/85">{t('Taxminiy vaqt: 5–7 daqiqa')}</p>
          </div>
        </aside>

        {/* O'ng panel — bosqichlar va forma */}
        <div className="flex flex-col bg-keleshek-surface px-4 py-8 sm:px-8 lg:px-12">
          <div className="mb-8 flex items-center justify-between gap-4 lg:hidden">
            <div className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="Keleshek AI" className="h-8 w-8 object-contain" />
              <span className="font-display text-base font-extrabold text-keleshek-ink">
                Keleshek<span className="text-keleshek-purple-dark">AI</span>
              </span>
            </div>
            <span className="text-xs font-semibold text-keleshek-muted">{currentStep} / 4</span>
          </div>

          <div className="mb-8">
            <div className="hidden items-center justify-between lg:flex">
              {onboardingSteps.map((title, idx) => {
                const step = idx + 1;
                const isActive = currentStep === step;
                const isCompleted = currentStep > step;
                return (
                  <div key={title} className="flex flex-1 items-center gap-3 last:flex-none">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-2xl text-sm font-bold transition-all ${
                          isCompleted
                            ? 'bg-emerald-500 text-white'
                            : isActive
                              ? 'bg-keleshek-purple-dark text-white shadow-depth-sm'
                              : 'border border-keleshek-border bg-white text-keleshek-muted'
                        }`}
                      >
                        {isCompleted ? <Check size={16} /> : step}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          isActive ? 'text-keleshek-ink' : 'text-keleshek-muted'
                        }`}
                      >
                        {t(title)}
                      </span>
                    </div>
                    {idx < onboardingSteps.length - 1 && (
                      <span className={`mx-1 h-px flex-1 ${isCompleted ? 'bg-emerald-400' : 'bg-keleshek-border'}`} />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              {[1, 2, 3, 4].map(step => (
                <span
                  key={step}
                  className={`h-2 rounded-full transition-all ${
                    currentStep === step ? 'w-10 bg-keleshek-purple' : 'w-6 bg-keleshek-border'
                  }`}
                />
              ))}
              <span className="ml-auto text-xs font-semibold text-keleshek-muted">
                {t(onboardingSteps[currentStep - 1])}
              </span>
            </div>
          </div>

          <div className="clay flex-1 rounded-5xl bg-white p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <h2 className="font-display text-2xl font-extrabold text-keleshek-ink">{t('Asosiy ma\'lumotlar')}</h2>
                  <p className="mt-1.5 mb-7 text-sm text-keleshek-muted">
                    {t("O'zingiz haqingizda — buni faqat AI maslahatini yaxshilash uchun ishlatamiz.")}
                  </p>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Ism')}</label>
                      <input
                        type="text"
                        value={basicInfo.fullName.trim().split(/\s+/)[0] || ''}
                        onChange={(e) => {
                          const parts = basicInfo.fullName.trim().split(/\s+/).filter(Boolean);
                          parts[0] = e.target.value;
                          handleBasicInfoChange('fullName', parts.join(' '));
                        }}
                        placeholder={t('Ismingiz')}
                        className="w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Familiya')}</label>
                      <input
                        type="text"
                        value={basicInfo.fullName.trim().split(/\s+/).slice(1).join(' ')}
                        onChange={(e) => {
                          const first = basicInfo.fullName.trim().split(/\s+/)[0] || '';
                          handleBasicInfoChange('fullName', [first, e.target.value].filter(Boolean).join(' '));
                        }}
                        placeholder={t('Yusupova')}
                        className="w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Sinf')}</label>
                      <select
                        value={basicInfo.grade || ''}
                        onChange={(e) => handleBasicInfoChange('grade', e.target.value ? parseInt(e.target.value) : null)}
                        className="w-full appearance-none rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                      >
                        <option value="">{t('Tanlang')}</option>
                        {[9, 10, 11].map((g) => <option key={g} value={g}>{t('{g}-sinf', { g })}</option>)}
                        <option value="0">{t('Abituriyent')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Yosh')}</label>
                      <input
                        type="number"
                        min={13}
                        max={25}
                        value={basicInfo.dateOfBirth ? 2026 - parseInt(basicInfo.dateOfBirth.slice(0, 4)) : ''}
                        onChange={(e) => {
                          const age = parseInt(e.target.value);
                          handleBasicInfoChange('dateOfBirth', Number.isNaN(age) ? '' : `${2026 - age}-01-01`);
                        }}
                        placeholder="16"
                        className="w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Hudud')}</label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          value={basicInfo.region.split(',')[0]}
                          onChange={(e) => {
                            const district = basicInfo.region.split(',')[1]?.trim();
                            handleBasicInfoChange('region', district ? `${e.target.value}, ${district}` : e.target.value);
                          }}
                          className="w-full appearance-none rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                        >
                          <option value="">{t('Viloyat / respublika')}</option>
                          {REGIONS.map((r) => <option key={r} value={r}>{t(r)}</option>)}
                        </select>
                        <input
                          type="text"
                          value={basicInfo.region.split(',')[1]?.trim() || ''}
                          onChange={(e) => {
                            const region = basicInfo.region.split(',')[0];
                            handleBasicInfoChange('region', e.target.value ? `${region}, ${e.target.value}` : region);
                          }}
                          placeholder={t('Tuman yoki shahar')}
                          className="w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 text-sm outline-none transition-all focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink">{t('Jinsingiz')}</label>
                      <div className="grid grid-cols-2 gap-3">
                        {['Qiz', "O'g'il"].map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => handleBasicInfoChange('gender', g)}
                            className={cn(
                              'rounded-2xl border-2 py-3 text-sm font-semibold transition-all',
                              basicInfo.gender === g
                                ? 'border-keleshek-purple bg-keleshek-purple-glow text-keleshek-purple-dark'
                                : 'border-keleshek-border bg-white text-keleshek-muted hover:border-keleshek-purple-light'
                            )}
                          >
                            {t(g)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Academic Info */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('Akademik ma\'lumot')}</h2>
                  <p className="text-gray-500 mb-6">{t('O\'qish va baholaringiz haqida')}</p>

                  <div className="space-y-8">
                    {/* Favorite Subjects */}
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                        <BookOpen size={18} className="text-violet-500" />
                        {t('Yoqtirgan fanlar')}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SUBJECTS.map((subject) => (
                          <button
                            key={subject}
                            type="button"
                            onClick={() => handleSubjectToggle(subject)}
                            className={cn(
                              "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                              academicInfo.favoriteSubjects.includes(subject)
                                ? "bg-violet-600 text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-violet-100"
                            )}
                          >
                            {t(subject)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Current Grades */}
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                        <Award size={18} className="text-violet-500" />
                        {t('Hozirgi baholar')}
                      </label>
                      <div className="space-y-3">
                        {SUBJECTS.slice(0, 5).map((subject) => (
                          <div key={subject} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{t(subject)}</span>
                            <div className="flex gap-2">
                              {GRADES.map((grade) => (
                                <button
                                  key={grade}
                                  type="button"
                                  onClick={() => handleGradeSelect(subject, grade)}
                                  className={cn(
                                    "w-10 h-10 rounded-xl text-sm font-semibold transition-all",
                                    academicInfo.currentGrades[subject] === grade
                                      ? "bg-violet-600 text-white"
                                      : "bg-gray-100 text-gray-600 hover:bg-violet-100"
                                  )}
                                >
                                  {grade}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Languages */}
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                        <Globe size={18} className="text-violet-500" />
                        {t('Tillar')}
                      </label>
                      <div className="space-y-3">
                        {['O\'zbek', 'Rus', 'Ingliz'].map((lang) => (
                          <div key={lang} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{t(lang)}</span>
                            <select
                              value={academicInfo.languages.find(l => l.name === lang)?.level || ''}
                              onChange={(e) => handleLanguageChange(lang, e.target.value)}
                              className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500"
                            >
                              <option value="">-</option>
                              <option value="beginner">{t('Boshlang\'ich')}</option>
                              <option value="intermediate">{t('O\'rta')}</option>
                              <option value="advanced">{t('Yuqori')}</option>
                              <option value="native">{t('Ona tili')}</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Certificates */}
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                        <FileCheck size={18} className="text-violet-500" />
                        {t('Sertifikatlar (IELTS, SAT, CEFR...)')}
                      </label>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {EXAMS.map((exam) => (
                          <input
                            key={exam}
                            type="text"
                            placeholder={exam}
                            value={academicInfo.certificates.find(c => c.name === exam)?.score || ''}
                            onChange={(e) => handleCertificateChange(exam, e.target.value)}
                            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Personality Quiz */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('Shaxsiyat testi')}</h2>
                  <p className="text-gray-500 mb-6">{t('Qiziqish va xususiyatlaringizni aniqlash')}</p>

                  <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
                    {PERSONALITY_QUESTIONS.map((q, idx) => (
                      <div key={q.id} className="bg-gray-50 rounded-2xl p-5">
                        <p className="text-sm font-medium text-gray-800 mb-3">
                          {idx + 1}. {t(q.question)}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handlePersonalityAnswer(q.id, opt, q.type === 'multi')}
                              className={cn(
                                "px-4 py-2.5 rounded-xl text-sm font-medium transition-all",
                                q.type === 'single'
                                  ? personalityAnswers[q.id] === opt
                                    ? "bg-violet-600 text-white"
                                    : "bg-white text-gray-600 hover:bg-violet-100 border border-gray-200"
                                  : (personalityAnswers[q.id] as string[] || []).includes(opt)
                                    ? "bg-violet-600 text-white"
                                    : "bg-white text-gray-600 hover:bg-violet-100 border border-gray-200"
                              )}
                            >
                              {t(opt)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Step 4: AI Interview */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="h-[70vh] flex flex-col border border-gray-200 rounded-2xl overflow-hidden"
                >
                  {!interviewStarted ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mb-6">
                        <Sparkles className="text-white" size={32} />
                      </div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-3">{t('AI Kasbiy Suhbat')}</h3>
                      <p className="text-gray-500 max-w-md mb-8">
                        {t('AI mentor bilan suhbat orqali sizga eng mos kasblarni aniqlashtirib, shaxsiy hisobatingizni yaratamiz.')}
                      </p>
                      <button
                        onClick={startAIInterview}
                        className="px-8 py-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-2xl font-semibold text-lg hover:shadow-lg transition-all"
                      >
                        {t('Suhbatni boshlash')}
                        <MessageCircle className="inline ml-2" size={20} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                          <Sparkles className="text-white" size={18} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">Keleshek AI Mentor</p>
                          <p className={cn("text-xs flex items-center gap-1", interviewNote ? "text-amber-800" : "text-emerald-700")}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", interviewNote ? "bg-amber-500" : "bg-emerald-500")} />
                            {interviewNote ? t('Cheklangan rejim') : t('Faol')}
                          </p>
                        </div>
                      </div>

                      {interviewNote && (
                        <div className="mx-5 mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                          {interviewNote}
                        </div>
                      )}

                      <div ref={chatRef} className="flex-1 overflow-y-auto p-5 space-y-4">
                        {localMessages.map((msg) => (
                          <div key={msg.id} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                            <div className={cn(
                              "max-w-[80%] rounded-2xl px-4 py-3",
                              msg.role === 'user' ? "bg-violet-600 text-white rounded-br-md" : "bg-gray-100 text-gray-800 rounded-bl-md"
                            )}>
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            </div>
                          </div>
                        ))}
                        {isTyping && (
                          <div className="flex justify-start">
                            <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                              <div className="flex gap-1">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4 border-t border-gray-100">
                        <div className="flex gap-3">
                          <input
                            type="text"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                            placeholder={t('Xabar yozing...')}
                            disabled={isTyping}
                            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
                          />
                          <button
                            onClick={sendMessage}
                            disabled={!chatInput.trim() || isTyping}
                            className="px-5 py-3 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Send size={20} />
                          </button>
                        </div>
                        {localMessages.length >= 10 && (
                          <button
                            onClick={finishInterview}
                            disabled={saving}
                            className="w-full mt-3 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                          >
                            {saving ? (
                              <>
                                <Loader2 className="animate-spin" size={18} />
                                {t('Hisobot yaratilmoqda...')}
                              </>
                            ) : (
                              <>
                                <Check size={18} />
                                {t('Suhbatni tugatish va hisobot olish')}
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setSkipAsk('chat')}
                          className="w-full mt-2 px-5 py-3 text-gray-500 hover:text-gray-700 text-sm transition-colors"
                        >
                          {t("Suhbatni o'tkazib yuborish")}
                        </button>
                        {skipPanel(
                          'chat',
                          t("AI suhbatni o'tkazib yubormoqchimisiz? Hisobotni keyin «AI tahlil» bo'limidan olishingiz mumkin."),
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation */}
            {currentStep < 4 && (
              <>
              {stepError && (
                <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {t('Saqlanmadi: {error}', { error: stepError })}
                </p>
              )}
              <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
                {currentStep > 1 ? (
                  <button
                    onClick={() => setStep(currentStep - 1)}
                    className="flex items-center gap-2 px-5 py-3 text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    <ChevronLeft size={18} />
                    {t('Ortga')}
                  </button>
                ) : (
                  <button
                    onClick={() => setSkipAsk('steps')}
                    className="flex items-center gap-2 px-5 py-3 text-gray-600 hover:text-gray-900 transition-colors text-sm"
                  >
                    {t("O'tkazib yuborish")}
                  </button>
                )}

                <button
                  onClick={handleNextStep}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 font-medium transition-all"
                >
                  {saving ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <>
                      {t('Davom etish')}
                      <ChevronRight size={18} />
                    </>
                  )}
                </button>
              </div>
                {skipPanel(
                  'steps',
                  t("Savollarni o'tkazib yubormoqchimisiz? Keyin dashboardga o'tasiz — savollarni «AI tahlil» bo'limidan to'ldirish mumkin."),
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
