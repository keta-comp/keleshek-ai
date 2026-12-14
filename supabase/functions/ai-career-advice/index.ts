// KELESHEK AI — AI yordamchisi (Edge Function).
//
// Eski holat: funksiya hech qanday autentifikatsiyasiz ishlaydi, GEMINI kaliti
// so'rov URL'iga (?key=) yozilardi (loglarga tushadi), limit va token hisobi
// yo'q edi, "generate_report" esa javoblarga aloqasi bo'lmagan soxta ballarni
// qaytarardi. Hozir:
//   1. Foydalanuvchi JWT'si bo'lsa: kunlik limit DB'dagi ai_rate_limit_remaining()
//      orqali tekshiriladi, so'rov ai_usage jadvaliga tokenlar bilan yoziladi.
//   2. JWT'siz mehmon so'rovi ham qabul qilinadi — landingdagi AI yordamchini
//      tizimga kirmagan o'quvchi ham sinab ko'rsin. Mehmon limiti ikki qatlam:
//      IP bo'yicha izolyat xotira (qulaylik) + ai_usage'dan sanaladigan umumiy
//      kunlik kvota (almashtirib bo'lmaydigan to'siq). Hisoblagich nusxalar
//      orasida bo'lingani uchun mehmonga qolgan son ko'rsatilmaydi
//      (remaining: null); ai_usage'user_id'siz yoziladi.
//   3. Kalit header'da uzatiladi (URL'da emas).
//   4. AI kaliti bo'lmasa — ma'lumotga asoslangan qoidali javob qaytadi va
//      javobda "AI sozlanmagan" e'lon qilinadi (soxta hisobot yozilmaydi).
import { createClient } from "npm:@supabase/supabase-js@2";

type Action = "career_advice" | "mentor_chat" | "generate_report";
/** Onboarding intervyusi eski versiyada 'chat_message' deb yuritilgani uchun qabul qilinadi. */
type IncomingAction = Action | "chat_message";
type Provider = "gemini" | "openai";

interface CareerInput {
  title: string;
  score: number;
  category?: string;
  reasons?: string[];
}

interface AnswerInput {
  question: string;
  category: string;
  selectedOptions?: string[];
}

interface CareerEvidenceInput {
  slug?: string;
  title?: string;
  score?: number;
  coverage?: number;
  supporting?: { question?: string; answer?: string; weight?: number }[];
  against?: { question?: string; answer?: string; weight?: number }[];
}

interface ReportInput {
  riasec?: string[];
  domainScores?: Record<string, number>;
  strengths?: string[];
  improvements?: string[];
  /** Test necha savoliga javob berilgani. Komil bo'lmasa — natija emas, taxmin. */
  answeredCount?: number;
  totalQuestions?: number;
  completeness?: number;
  /** Dvigatel hisoblagan ishonchlilik (yuqori | o'rtacha | past). */
  confidence?: { level?: string; score?: number; reasons?: string[] };
  /** Birinchi yo'nalishni ikkinchisidan farqlovchi haqiqiy javoblar. */
  rival?: { title?: string; gap?: number; onlyForTop?: string[]; onlyForRival?: string[] } | null;
  /** Kasb bo'yicha dalillar — izohlar aynan shu javoblarga tayanishi kerak. */
  evidence?: CareerEvidenceInput[];
}

// SITE_ORIGIN sozlanmasa `*` qaytmasligi kerak (lokal stack `*` ni o'zi
// beradi — local-stack/server.mjs), aks holda production'da istalgan sayt
// funksiya javobini o'qiy oladi.
const corsOrigin = Deno.env.get("SITE_ORIGIN") || "https://keleshek-ai.uz";
const baseHeaders: Record<string, string> = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...baseHeaders, "Content-Type": "application/json", "Access-Control-Allow-Origin": corsOrigin },
  });
}

/**
 * Qoidali (AI sozlanmagan) javoblar — interfeys tili bilan kelishishi kerak,
 * aks holda rus/ingliz sahifasida o'zbekcha izoh chiqadi. Kontent (kasb nomi,
 * testdan olingan dalillar) o'z tilida qoladi; faqat bog'lovchi gaplar tarjima
 * qilinadi.
 */
type Lang = "uz" | "kaa" | "ru" | "en";
const LANGS: string[] = ["uz", "kaa", "ru", "en"];

const PHRASES: Record<Lang, Record<string, string>> = {
  uz: {
    label: "o'zbek tilida",
    sections: "**Tahlil**, **Tavsiya**, **Ilhom**",
    not_configured: "AI xizmati kaliti sozlanmagan — quyidagi xulosa javoblaringizdan bevosita hisoblangan.",
    no_json: "Model JSON qaytarmadi — javoblaringizdan hisoblangan tahlil ko'rsatildi.",
    provider_error: "AI provayderiga ulnib bo'lmadi — javoblaringiz asosidagi qoidali tahlil ko'rsatildi.",
    rate_limited: "Kunlik limit tugadi. Ertaga qayta urinib ko'ring.",
    greeting: "Salom! Men Keleshek AI mentormani. Kasbingiz, fanlar yoki universitet haqida savol bering.",
    no_results: "Test natijalari topilmadi. Avval kasb testini yakunlang — shundan keyin tahlil tayyorlanadi.",
    basis_full: "test javoblaringiz",
    basis_partial: "hozirgi javoblaringiz (test yakunlanmagan)",
    ack: 'Savolingizni qayd etdim: "{q}". Hozir AI xizmati kaliti sozlanmagan, shuning uchun {basis} asosida javob beraman: {detail}. {hint}',
    match_line: "{title} yo'nalishi {score}% mos keladi",
    no_result: "test natijangiz hali hisoblanmagan",
    finish_hint: "Kasb testini yakunlasangiz bu taxmin aniqlashadi.",
    top_full: "Test javoblaringiz bo'yicha eng mos yo'nalish — {title} ({score}%).",
    top_partial: "Hozirgi ma'lumotlaringizga ko'ra dastlabki yo'nalish — {title} ({score}%). Kasb testi to'liq yakunlanmagan, shuning uchun bu — taxmin.",
    next_option: "Keyingi variantlar: {title} ({score}%).",
    riasec_line: "RIASEC profilingiz: {list}.",
    because: "Buning sababi: {evidence}",
    first_step: "{category} sohasida birinchi qadam — tanlagan kasbning asosiy fanlarini mustahkamlash va amaliy kichik loyiha bajarish.",
    rules_note: "Bu xulosa javoblaringizdan bevosita hisoblangan; AI izohi kalit sozlangach chuqurlashadi.",
    factor: "{code} omili {value}%",
    and: "va",
    type_suffix: "{list} tipi",
    insufficient: "Ma'lumot yetarli emas",
    summary_full: "Test natijangizda {leading} yetakchi bo'ldi; eng mos yo'nalish — {title}.",
    summary_partial: "Test yakunlanmagan ({answered}/{total} savol). Mavjud javoblarga ko'ra {leading} ustun turibdi, birinchi taxmin — {title}.",
    need_test: "Hisobot uchun kamida bitta tugatilgan test talab qilinadi.",
    style_unknown: "Testda aniqlanmagan",
    note_full: "AI kaliti sozlanmagan — raqamlar ixtiro qilinmadi, faqat test natijalari keltirildi.",
    note_partial: "AI kaliti sozlanmagan va test yakunlanmagan — bu ro'yxat natija emas, qisman javoblar asosidagi taxmin.",
  },
  ru: {
    label: "на русском языке",
    sections: "**Анализ**, **Совет**, **Мотивация**",
    not_configured: "Ключ AI-сервиса не настроен — вывод ниже рассчитан напрямую по вашим ответам.",
    no_json: "Модель не вернула JSON — показан анализ, рассчитанный по вашим ответам.",
    provider_error: "Не удалось подключиться к AI-провайдеру — показан расчёт по правилам на основе ваших ответов.",
    rate_limited: "Дневной лимит исчерпан. Попробуйте завтра.",
    greeting: "Привет! Я AI-наставник Keleshek. Спрашивайте о профессии, предметах или университетах.",
    no_results: "Результаты теста не найдены. Сначала завершите тест по профессиям — после этого будет готов анализ.",
    basis_full: "ваших ответов в тесте",
    basis_partial: "ваших текущих ответов (тест не завершён)",
    ack: 'Я записал ваш вопрос: "{q}". Ключ AI-сервиса сейчас не настроен, поэтому отвечаю на основе {basis}: {detail}. {hint}',
    match_line: "направление «{title}» подходит на {score}%",
    no_result: "результат теста ещё не рассчитан",
    finish_hint: "Завершите тест по профессиям — тогда оценка уточнится.",
    top_full: "По вашим ответам в тесте самое подходящее направление — {title} ({score}%).",
    top_partial: "По имеющимся данным предварительное направление — {title} ({score}%). Тест не завершён, поэтому это оценка, а не результат.",
    next_option: "Следующий вариант: {title} ({score}%).",
    riasec_line: "Ваш RIASEC-профиль: {list}.",
    because: "Причина: {evidence}",
    first_step: "Первый шаг в сфере «{category}» — укрепить основные предметы выбранной профессии и сделать небольшой практический проект.",
    rules_note: "Этот вывод рассчитан напрямую по вашим ответам; AI-комментарий станет глубже, когда будет настроен ключ.",
    factor: "{code} — {value}%",
    and: "и",
    type_suffix: "тип {list}",
    insufficient: "Данных недостаточно",
    summary_full: "Лидирующие факторы в ваших результатах — {leading}; самое подходящее направление — {title}.",
    summary_partial: "Тест не завершён ({answered} из {total} вопросов). По имеющимся ответам лидирующие факторы — {leading}, первая оценка — {title}.",
    need_test: "Для отчёта нужен хотя бы один завершённый тест.",
    style_unknown: "Тестом не определён",
    note_full: "Ключ AI не настроен — цифры не придуманы, приведены только результаты теста.",
    note_partial: "Ключ AI не настроен и тест не завершён — этот список не результат, а оценка по частичным ответам.",
  },
  en: {
    label: "in English",
    sections: "**Analysis**, **Advice**, **Motivation**",
    not_configured: 'The AI service key is not set — the summary below is calculated directly from your answers.',
    no_json: "The model did not return JSON — the analysis computed from your answers is shown instead.",
    provider_error: "The AI provider could not be reached — a rule-based analysis from your answers is shown instead.",
    rate_limited: "Daily limit reached. Try again tomorrow.",
    greeting: "Hi! I am the Keleshek AI mentor. Ask me about careers, school subjects or universities.",
    no_results: "No test results found. Finish the career test first — the analysis is prepared after that.",
    basis_full: "your test answers",
    basis_partial: "your current answers (test not completed)",
    ack: 'I noted your question: "{q}". The AI service key is not set, so I answer based on {basis}: {detail}. {hint}',
    match_line: "the {title} path matches at {score}%",
    no_result: "your test result has not been calculated yet",
    finish_hint: "Finish the career test to make this estimate precise.",
    top_full: "Based on your test answers, the closest path is {title} ({score}%).",
    top_partial: "From the data we have, the starting estimate is {title} ({score}%). The career test is not completed, so this is an estimate.",
    next_option: "Next option: {title} ({score}%).",
    riasec_line: "Your RIASEC profile: {list}.",
    because: "Reason: {evidence}",
    first_step: "A first step in the {category} field is to strengthen the core subjects of the chosen career and complete a small practical project.",
    rules_note: "This summary was calculated directly from your answers; the AI commentary deepens once a key is configured.",
    factor: "{code} at {value}%",
    and: "and",
    type_suffix: "{list} type",
    insufficient: "Not enough data",
    summary_full: "The strongest factors in your results were {leading}; the closest path is {title}.",
    summary_partial: "The test is not completed ({answered}/{total} questions). From the answers we have, the strongest factors are {leading}; the first estimate is {title}.",
    need_test: "At least one completed test is required to build the report.",
    style_unknown: "Not determined by the test",
    note_full: "The AI key is not set — no numbers were invented, only test results are listed.",
    note_partial: "The AI key is not set and the test is not completed — this list is not a result, it is an estimate from partial answers.",
  },
  // Qaraqalpoqcha matnlar milliy tahrirdan o'tkazelgan.
  kaa: {
    label: "qaraqalpaq tilida",
    sections: "**Taldaw**, **Keńes**, **Ilham**",
    not_configured: "AI xizmeti kaliti sozlanbaǵan — tómendegi xulosa juwablaryńızdan tikkeley esaplanǵan.",
    no_json: "Model JSON qaytarmadı — juwablaryńızdan esaplanǵan taldaw kórsetildi.",
    provider_error: "AI provayderine ulanıwǵa bolmadı — juwablaryńız tiykarındaǵı qaidalı taldaw kórsetildi.",
    rate_limited: "Kúnlik limit bitken. Ertage qayta urınıp kóriń.",
    greeting: "Sálem! Men Keleshek AI mentormın. Kásibińiz, pánder yamasa unibersitetler haqqında soraw beriń.",
    no_results: "Test nátiyjeleri tabılmadı. Aldın kásip testin juwmaqlań — sonnan keyin taldaw tayarlanadı.",
    basis_full: "test juwablaryńa",
    basis_partial: "házirgi juwablaryńa (test juwmaqlanbaǵan)",
    ack: 'Sawalıńızdı qayd ettim: "{q}". Házir AI xizmeti kaliti sozlanbaǵan, sonlıqtan {basis} tiykarında juwap beremen: {detail}. {hint}',
    match_line: "{title} baǵdarı {score}% sáykes",
    no_result: "test nátiyjeńiz házirge esaplanbaǵan",
    finish_hint: "Kásip testin juwmaqlasańız, bul boljaw anıqlanadı.",
    top_full: "Test juwablaryńız boyınsha eń sáykes baǵdar — {title} ({score}%).",
    top_partial: "Házirgi maǵlıwmatlarıńızǵa kóre alǵashqı baǵdar — {title} ({score}%). Kásip testi tolıq juwmaqlanbaǵan, sonlıqtan bul — boljaw.",
    next_option: "Keleshegi variant: {title} ({score}%).",
    riasec_line: "RIASEC profilińiz: {list}.",
    because: "Buniń sebebi: {evidence}",
    first_step: "{category} tarawında birinshi qádem — tanlaǵan kásiptiń tiykarǵı pánderin bekkemlew hám kishi ámeliy joybar orınlaw.",
    rules_note: "Bul xulosa juwablaryńızdan tikkeley esaplanǵan; AI izohi kalit sozlangan sonan tereńlesedi.",
    factor: "{code} ámili {value}%",
    and: "hám",
    type_suffix: "{list} tipi",
    insufficient: "Maǵlıwmat jetarli emes",
    summary_full: "Test nátiyjeńizde {leading} jetekshi boldı; eń sáykes baǵdar — {title}.",
    summary_partial: "Test juwmaqlanbaǵan ({answered}/{total} soraw). Bar juwablargha kóre {leading} ústem, birinshi boljaw — {title}.",
    need_test: "Hisobot ushın kemde-kemde bir juwmaqlanǵan test kerek.",
    style_unknown: "Testte anıqlanbaǵan",
    note_full: "AI kaliti sozlanbaǵan — sanlar uydırılmadı, tek ǵana test nátiyjeleri keltirildi.",
    note_partial: "AI kaliti sozlanbaǵan hám test juwmaqlanbaǵan — bul dizim nátiyje emes, qismiy juwablaryńız tiykarındaǵı boljaw.",
  },
};

/**
 * Katalog bo'limi matnlari — AI ixtiro qilmasligi uchun "ma'lumot yo'q"
 * ekanligini tilga moslab aniq aytish kerak.
 */
const CATALOG_PHRASES: Record<Lang, Record<string, string>> = {
  uz: {
    no_catalog: "KASB KATALOGIDAN MA'LUMOT O'QIB BO'LMADI — universitet, maosh va fan nomlarini yozmang.",
    no_salary: "katalogda ko'rsatilmagan",
    unverified: "tekshirilmagan",
    years: "yil",
    none: "katalogda yo'q",
  },
  ru: {
    no_catalog: "ДАННЫЕ КАТАЛОГА ПРОЧИТАТЬ НЕ УДАЛОСЬ — не указывайте вузы, зарплаты и предметы.",
    no_salary: "в каталоге не указано",
    unverified: "не проверено",
    years: "лет",
    none: "нет в каталоге",
  },
  en: {
    no_catalog: "CATALOG DATA COULD NOT BE READ — do not list universities, salaries or subjects.",
    no_salary: "not listed in the catalog",
    unverified: "unverified",
    years: "years",
    none: "none in the catalog",
  },
  // Qaraqalpoqcha matnlar milliy tahrirdan o'tkazelgan.
  kaa: {
    no_catalog: "Katalogdan maǵlıwmatdı oqıp alıw múmkin emes — universitet, aqlıq hám páner atların jazbań.",
    no_salary: "katalogda kórsetilgen joq",
    unverified: "tekserilmegen",
    years: "jıl",
    none: "katalogda joq",
  },
};

function phrases(lang?: string): Record<string, string> {
  const code = LANGS.includes(lang ?? "") ? (lang as Lang) : "uz";
  return { ...PHRASES[code], ...CATALOG_PHRASES[code] };
}

function fmt(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (_all, key) => String(vars[key] ?? ""));
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const OPENAI_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const PROVIDER: Provider = OPENAI_KEY && !GEMINI_KEY ? "openai" : "gemini";
// gemini-flash-lite-latest: flash'ning "thinking" yoq versiyalari 500+
// fikrlash tokenini maxOutputTokens'dan yeyib, javobni kesadi va 60-80s
// kechikish beradi (tekshirildi: 2026-12-11). Lite alias — tez, thinking'siz
// va Google uni yangi avlodia yangilab turadi.
const MODEL = Deno.env.get("AI_MODEL") ??
  (PROVIDER === "openai" ? "gpt-4o-mini" : "gemini-flash-lite-latest");
const AI_CONFIGURED = PROVIDER === "openai" ? Boolean(OPENAI_KEY) : Boolean(GEMINI_KEY);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...baseHeaders, "Access-Control-Allow-Origin": corsOrigin, "Access-Control-Max-Age": "86400" },
    });
  }
  if (req.method !== "POST") return json({ error: "Faqat POST qo'llab-quvvatlanadi" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return json({ error: "Server konfiguratsiyasi tugallanmagan", code: "not_configured" }, 503);
  }

  // Mehmon: supabase-js sessiyasiz invoke anon kalitni Bearer qilib yuboradi —
  // u ham, header umuman bo'lmasa ham mehmon yo'li. Boshqa token haqiqiy JWT
  // bo'lsa foydalanuvchi sifatida o'qiladi; yaroqsiz token ham mehmon deb
  // o'tadi (mehmon yo'li IP bo'yicha cheklangan — xavfsizlik pasaymaydi).
  let verify: ReturnType<typeof createClient> | null = null;
  let userId: string | null = null;
  if (token && token !== SUPABASE_ANON_KEY) {
    verify = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: authData, error: authError } = await verify.auth.getUser();
    if (!authError && authData.user) {
      userId = authData.user.id;
    }
  }

  let payload: RequestPayload;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "JSON formatida emas" }, 400);
  }
  // Ikkala nom ham mentor suhbatimiz: 'chat_message' eski versiya,
  // 'mentor_chat' — hozirgi interfeys yuboradigan qiymat.
  const action: Action = payload.action === "chat_message" || payload.action === "mentor_chat"
    ? "mentor_chat"
    : payload.action === "generate_report"
    ? "generate_report"
    : "career_advice";

  // --- kunlik limit ---------------------------------------------------------
  let limited = false;
  let remaining: number | null = null;
  if (verify && userId) {
    const { data: remainingRaw } = await rpcCall(verify, "ai_rate_limit_remaining", {
      p_user_id: userId,
    });
    remaining = typeof remainingRaw === "number" ? remainingRaw : null;
    if (remaining !== null && remaining <= 0) limited = true;
  } else if (!guestAllowed(lastIp(req)) || (await guestQuotaExhausted())) {
    limited = true;
  }
  if (limited) {
    await logUsage(userId, action, "rate_limited", null, null, null, "daily_limit");
    return json(
      { error: phrases(payload.lang).rate_limited, code: "rate_limited", retryAt: nextMidnight() },
      429,
    );
  }

  const started = Date.now();
  const P = phrases(payload.lang);
  /**
   * AI universitet, maosh va fan nomlarini uydirmasligi uchun kataloq
   * oldindan bazadan o'qiladi. Suhbatda kerak emas — javob tezligi uchun
   * faqat maslahat/ hisobot yo'llarida so'raladi.
   */
  const catalogTitles = action === "mentor_chat"
    ? []
    : (payload.topCareers ?? []).slice(0, 4).map(c => c.title).filter(Boolean);
  const readClient = verify ??
    createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const facts = catalogTitles.length === 0
    ? []
    : await fetchCatalogFacts(readClient, catalogTitles);
  const catalog = catalogTitles.length === 0 ? "" : catalogBlock(facts, P);
  const prompt = buildPrompt(action, payload, catalog);
  // Mehmon uchun remaining null — -1 ni uydirmaslik uchun alohida hisoblanadi.
  const nextRemaining = remaining === null ? null : Math.max(0, remaining - 1);

  if (!AI_CONFIGURED) {
    const advice = ruleBased(action, payload, P);
    await logUsage(userId, action, "unconfigured", null, null, Date.now() - started, null);
    return json({
      advice,
      reply: advice,
      report: action === "generate_report" ? structuredFallback(payload, P) : undefined,
      source: "rules",
      configured: false,
      message: P.not_configured,
      remaining,
    });
  }

  try {
    const result = await callProvider(prompt, action === "generate_report" ? 2400 : 520);
    const latency = Date.now() - started;
    await logUsage(userId, action, "ok", result.promptTokens, result.completionTokens, latency, null);

    if (action === "generate_report") {
      const parsed = parseJsonBlock(result.text);
      if (parsed) {
        return json({
          report: groundReport(parsed, payload, facts),
          source: PROVIDER,
          configured: true,
          remaining: nextRemaining,
        });
      }
      return json({
        report: structuredFallback(payload, P),
        advice: result.text,
        source: "rules",
        configured: true,
        message: P.no_json,
        remaining: nextRemaining,
      });
    }
    return json({
      advice: result.text,
      reply: result.text,
      source: PROVIDER,
      configured: true,
      remaining: nextRemaining,
    });
  } catch (err) {
    await logUsage(userId, action, "error", null, null, Date.now() - started, "provider_error");
    console.error("provider error", err);
    const fallback = ruleBased(action, payload, P);
    return json({
      advice: fallback,
      reply: fallback,
      report: action === "generate_report" ? structuredFallback(payload, P) : undefined,
      source: "rules",
      configured: true,
      degraded: true,
      message: P.provider_error,
      remaining,
    });
  }
});

function nextMidnight(): string {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.toISOString();
}

// --- mehmon (JWT'siz) limit -------------------------------------------------
// Ikki qatlam:
//   1) IP bo'yicha — izolyat xotira, har kunga GUEST_DAILY_LIMIT. Qulaylik
//      uchun: bitta brauzer boshqalarni siqib chiqarmasin. Hisoblagich
//      nusxalar (cold start) orasida bo'linadi va `x-forwarded-for`ni
//      almashtirib uni aylanib o'tish mumkin — shuning uchun u yagona
//      to'siq emas.
//   2) Umumiy kunlik kvota — ai_usage'dagi `user_id`-siz yozuvlar soni.
//      Yozuvni faqat server (service_role) qo'yadi, mijoz uni sho'rlay olmaydi,
//      shuning uchun bu qatlam almashtirib bo'lmaydigan hisob-kitob hisoblanadi
//      va to'lovli API hisobiga tushadigan xarajatni cheklaydi.
//      Tekshiruv GUEST_QUOTA_REFRESH_MS davomati bilan sahifalanadi: bir
//      daqiqadan ko'p og'ish (overshoot) shu oralikda yuz berishi mumkin.
const GUEST_DAILY_LIMIT = 20;
const GUEST_DAILY_TOTAL = 200;
const GUEST_QUOTA_REFRESH_MS = 60_000;
const guestHits = new Map<string, { day: string; count: number }>();
let guestQuota: { checkedAt: number; exhausted: boolean } = { checkedAt: 0, exhausted: false };

function lastIp(req: Request): string {
  // Cloudflare qo'yadigan header mijoz tomonidan soxtalashtirilmaydi;
  // bo'lmasa proksining qo'shgan oxirgi manziliga tushamiz.
  const direct = (req.headers.get("cf-connecting-ip") ?? "").trim();
  if (direct) return direct;
  const parts = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
  // Proxy o'z kuzatuvchi IP'sini oxirga qo'shadi — birinchi (mijoz yuborilgan)
  // ishonchsiz, shuning uchun oxirgisi olinadi.
  return parts[parts.length - 1] ?? "unknown";
}

function guestAllowed(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const rec = guestHits.get(ip);
  if (!rec || rec.day !== day) {
    if (guestHits.size > 10_000) {
      for (const [key, value] of guestHits) if (value.day !== day) guestHits.delete(key);
    }
    guestHits.set(ip, { day, count: 1 });
    return true;
  }
  rec.count += 1;
  return rec.count <= GUEST_DAILY_LIMIT;
}

/**
 * Bugun (UTC) JWT'siz yozilgan ai_usage qatorlari umumiy kunlik kvotadan
 * oshganmi. SERVICE_KEY sozlanmagan yoki so'rov yengilsa — hisoblanmaydi,
 * IP qatlami baribir ishlaydi.
 */
async function guestQuotaExhausted(): Promise<boolean> {
  if (!SUPABASE_URL || !SERVICE_KEY) return false;
  const now = Date.now();
  if (now - guestQuota.checkedAt < GUEST_QUOTA_REFRESH_MS) return guestQuota.exhausted;
  const day = new Date().toISOString().slice(0, 10);
  let exhausted = guestQuota.exhausted;
  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const { count, error } = await admin
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .is("user_id", null)
      .gte("created_at", `${day}T00:00:00Z`);
    if (!error) exhausted = (count ?? 0) >= GUEST_DAILY_TOTAL;
  } catch (err) {
    console.error("mehmon kvotasini sanab bo'lmadi", err);
  }
  guestQuota = { checkedAt: now, exhausted };
  return exhausted;
}

/**
 * RPC chaqiruvi. Deno tomonida generatsiya qilingan Supabase sxema tiplari
 * yo'q, shuning uchun `client.rpc` ikkinchi argumentni `undefined` deb
 * kutadi — imzo shu yerda qo'lda ochiladi (`deno check` shartini bajaradi).
 */
async function rpcCall(
  client: ReturnType<typeof createClient>,
  fn: string,
  args: Record<string, unknown>,
): Promise<{ data: unknown; error: { message: string } | null }> {
  // Diqqat: `client.rpc` ni alohida o'zgaruvchiga olish `this`ni yo'qotadi —
  // supabase-js `rpc` ichida `this.rest`ga tayanadi, shuning uchun chaqiruv
  // `call(client, ...)` bilan birga beriladi.
  const rpc = client.rpc as unknown as (
    this: unknown,
    name: string,
    params?: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  return rpc.call(client, fn, args);
}

async function logUsage(
  userId: string | null,
  functionName: string,
  status: "ok" | "rate_limited" | "unconfigured" | "error",
  promptTokens: number | null,
  completionTokens: number | null,
  latencyMs: number | null,
  errorCode: string | null,
) {
  if (!SUPABASE_URL || !SERVICE_KEY) return;
  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    await admin.from("ai_usage").insert({
      user_id: userId,
      function_name: `ai-career-advice:${functionName}`,
      model: AI_CONFIGURED ? `${PROVIDER}:${MODEL}` : null,
      status,
      error_code: errorCode,
      prompt_tokens: promptTokens ?? 0,
      completion_tokens: completionTokens ?? 0,
      latency_ms: latencyMs,
    });
  } catch (err) {
    console.error("ai_usage yozib bo'lmadi", err);
  }
}

// ------------------------------------------------------------------ provayder
async function callProvider(
  prompt: string,
  maxOutputTokens: number,
): Promise<{ text: string; promptTokens: number | null; completionTokens: number | null }> {
  if (PROVIDER === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.6,
        max_tokens: maxOutputTokens,
      }),
    });
    if (!res.ok) throw new Error(`openai ${res.status}`);
    const data = await res.json();
    return {
      text: (data?.choices?.[0]?.message?.content ?? "").trim(),
      promptTokens: data?.usage?.prompt_tokens ?? null,
      completionTokens: data?.usage?.completion_tokens ?? null,
    };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  // Kalit URL'da emas — header'da uzatiladi (loglar va history'da qolmaydi).
  const headers = { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY };
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.6, maxOutputTokens },
  });
  let res = await fetch(url, { method: "POST", headers, body });
  // Google'ning bepul sig'imida 503/429 vaqti-vaqti bilan qaytadi (model band) —
  // bir marta qayta urinamiz, aks holda javob qoidali tahlilga tushib qoladi.
  if (!res.ok && (res.status === 503 || res.status === 429)) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await fetch(url, { method: "POST", headers, body });
  }
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  return {
    text: (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("\n").trim(),
    promptTokens: data?.usageMetadata?.promptTokenCount ?? null,
    completionTokens: data?.usageMetadata?.candidatesTokenCount ?? null,
  };
}

interface RequestPayload {
  action?: IncomingAction;
  /** Interfeys tili — qoidali (AI'siz) javoblarning tili shundan tanlanadi. */
  lang?: string;
  topCareers?: CareerInput[];
  answers?: AnswerInput[];
  report?: ReportInput;
  messages?: { role: "user" | "assistant"; content: string }[];
  context?: Record<string, unknown>;
  basic_info?: { fullName?: string; grade?: string; region?: string; school?: string };
  academic_info?: { favoriteSubjects?: string[]; languages?: { name: string; level: string }[] };
}

/**
 * Test komilmi — yoki bizda faqat qisman javoblar bormi.
 * 80% chegarasi interfeysdagi `hasResult` bilan bir xil, aks holda sahifa
 * "natija bor" deydi, AI esa "test yakunlanmagan" deb javob beradi.
 */
function isTestComplete(report?: ReportInput, answers?: unknown[]): boolean {
  if (typeof report?.completeness === "number") return report.completeness >= 0.8;
  if (typeof report?.answeredCount === "number" && typeof report?.totalQuestions === "number" && report.totalQuestions > 0) {
    return report.answeredCount / report.totalQuestions >= 0.8;
  }
  return (answers?.length ?? 0) >= 10;
}

interface CatalogFact {
  name: string;
  demand?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  studyYears?: number | null;
  educationLevel?: string | null;
  subjects: string[];
  universities: string[];
  verification?: string | null;
}

interface SupabaseClientish {
  from: (table: string) => {
    select: (cols: string) => {
      in: (col: string, values: string[]) => { limit: (n: number) => Promise<{ data: unknown; error: { message: string } | null }> };
    };
  };
}

/**
 * Kasb katalogidagi HAQIQIY ma'lumot. AI universitet, fan va maoshni
 * ixtiro qilmasligi uchun funksiya ularni bazadan o'qib prompt'ga qo'yadi.
 * Kataloq saqlangan joyni interfeys kaliti orqali o'qiy olamiz — yozuv yo'q.
 */
async function fetchCatalogFacts(client: unknown, titles: string[]): Promise<CatalogFact[]> {
  if (!client || titles.length === 0) return [];
  const q = client as SupabaseClientish;
  const { data, error } = await q
    .from("careers")
    .select(
      "name, demand, salary_min, salary_max, study_years, education_level, verification_status, " +
        "career_subjects(subject, importance), career_universities(universities(name))",
    )
    .in("name", titles)
    .limit(titles.length);
  if (error || !Array.isArray(data)) return [];
  return (data as Record<string, unknown>[]).map(row => {
    const subjects = (row.career_subjects ?? []) as { subject?: string; importance?: string }[];
    const unis = (row.career_universities ?? []) as { universities?: { name?: string } }[];
    return {
      name: String(row.name ?? ""),
      demand: (row.demand as string) ?? null,
      salaryMin: (row.salary_min as number) ?? null,
      salaryMax: (row.salary_max as number) ?? null,
      studyYears: (row.study_years as number) ?? null,
      educationLevel: (row.education_level as string) ?? null,
      verification: (row.verification_status as string) ?? null,
      subjects: subjects.map(s => s?.subject).filter((x): x is string => Boolean(x)).slice(0, 6),
      universities: unis.map(u => u?.universities?.name).filter((x): x is string => Boolean(x)).slice(0, 8),
    };
  }).filter(f => f.name);
}

function catalogBlock(facts: CatalogFact[], P: Record<string, string>): string {
  if (facts.length === 0) {
    return `KASB KATALOGIDAN O'QILGAN MA'LUMOT: ${P.no_catalog}`;
  }
  const lines = facts.map(f => {
    const salary = f.salaryMin || f.salaryMax
      ? `${f.salaryMin?.toLocaleString("ru-RU") ?? "?"}–${f.salaryMax?.toLocaleString("ru-RU") ?? "?"} so'm`
      : P.no_salary;
    return [
      `- ${f.name}`,
      `talab: ${f.demand ?? "?"}`,
      `oylik: ${salary}${f.verification && f.verification !== "verified" ? ` (${P.unverified})` : ""}`,
      `o'qish: ${f.studyYears ? `${f.studyYears} ${P.years}` : "?"}${f.educationLevel ? ` / ${f.educationLevel}` : ""}`,
      `fanlar: ${f.subjects.length ? f.subjects.join(", ") : P.none}`,
      `universitetlar (katalog): ${f.universities.length ? f.universities.join("; ") : P.none}`,
    ].join(" | ");
  });
  return `KASB KATALOGIDAN HAQIQIY MA'LUMOT (bazadan o'qildi — boshqa universitet, fan yoki raqam IXTIRO QILMANG):
${lines.join("\n")}`;
}

function evidenceBlock(report: ReportInput | undefined): string {
  const items = (report?.evidence ?? []).filter(e => e.title);
  if (items.length === 0) return "";
  const lines = items.map(e => {
    const forItems = (e.supporting ?? [])
      .map(s => {
        const w = Number(s.weight ?? 0);
        return `“${s.answer}” (${w > 0 ? "+" : ""}${w}) — ${s.question ?? ""}`;
      })
      .join("; ");
    const againstItems = (e.against ?? []).map(s => `“${s.answer}” (${s.weight})`).join("; ");
    return [
      `- ${e.title} (${e.score}%):`,
      forItems ? `kuchaytiruvchi javoblar: ${forItems}` : "",
      againstItems ? `zid javoblar: ${againstItems}` : "",
      `o'lchangan qism: ${Math.round((e.coverage ?? 0) * 100)}%`,
    ].filter(Boolean).join(" ");
  });
  const conf = report?.confidence;
  const rival = report?.rival;
  const rivalLine = rival?.title
    ? `\nRaqobatchi yo'nalish ${rival.title}: farq ${rival.gap ?? 0} ball. Faqat birinchisini kuchaytirgan javoblar: ${(
      rival.onlyForTop ?? []).join("; ") || "—"}; faqat ikkinchisini kuchaytirganlari: ${(
      rival.onlyForRival ?? []).join("; ") || "—"}.`
    : "";
  return `ISHONCH DARAJASI: ${conf?.level ?? "ma'lum emas"} (${conf?.score ?? "?"}/100)${
    conf?.reasons?.length ? ` — ${conf.reasons.join(" ")}` : ""
  }.${rivalLine}
DALILLAR (har bir xulosani shu javoblardan biriga bog'lang):
${lines.join("\n")}`;
}

function buildPrompt(action: Action, payload: RequestPayload, catalog: string): string {
  const P = phrases(payload.lang);
  const careers = (payload.topCareers ?? []).map((c, i) =>
    `${i + 1}. ${c.title} — ${c.score}%${c.category ? ` (${c.category})` : ""}${
      c.reasons?.length ? `; asos: ${c.reasons.slice(0, 2).join(" ")}` : ""
    }`
  ).join("\n");
  const answers = (payload.answers ?? [])
    .map(a => `• [${a.category}] ${a.question} → ${(a.selectedOptions ?? []).join(", ")}`)
    .join("\n");
  const riasec = payload.report?.riasec?.join("") ?? "";
  const testComplete = isTestComplete(payload.report, payload.answers);
  const domains = Object.entries(payload.report?.domainScores ?? {})
    .map(([k, v]) => `${k}:${v}`)
    .join(" ");

  const interview = [
    payload.basic_info?.fullName ? `Ism: ${payload.basic_info.fullName}` : "",
    payload.basic_info?.grade ? `Sinf: ${payload.basic_info.grade}` : "",
    payload.basic_info?.region ? `Hudud: ${payload.basic_info.region}` : "",
    payload.academic_info?.favoriteSubjects?.length
      ? `Yoqtirgan fanlar: ${payload.academic_info.favoriteSubjects.join(", ")}`
      : "",
    payload.academic_info?.languages?.length
      ? `Tillar: ${payload.academic_info.languages.map(l => `${l.name} (${l.level})`).join(", ")}`
      : "",
  ].filter(Boolean).join("\n");

  const shared = `FOYDALANUVCHINING HAQIQIY MA'LUMOTI (boshqasini ixtiro qilmang):
Test holati: ${testComplete
    ? `yakunlangan (${payload.report?.answeredCount ?? "?"}/${payload.report?.totalQuestions ?? "?"} savol)`
    : `yakunlanmagan (${payload.report?.answeredCount ?? 0}/${payload.report?.totalQuestions ?? "?"} savol) — kasb taxminini "aniq natija" kabi taqdim etmang`}
RIASEC tipi: ${riasec || "ma'lum emas"}
Omillar bo'yicha ballar (0-100): ${domains || "ma'lum emas"}
Kasb mosliklari:
${careers || "ma'lum emas"}
Tanlangan javoblar:
${answers || "ma'lum emas"}
${evidenceBlock(payload.report)}
${catalog}
${interview ? `Anketa ma'lumotlari:\n${interview}` : ""}`;

  if (action === "mentor_chat") {
    const history = (payload.messages ?? [])
      .map(m => (m.role === "user" ? `O'quvchi: ${m.content}` : `Mentor: ${m.content}`))
      .join("\n");
    return `Sen O'zbekistondagi yoshlar uchun karyera mentorsan. Javob 2-4 jumla, ${P.label}, aniq va amaliy bo'lsin, yakunida bitta savol bering.
${shared}

SUHBAT TARIXI:
${history || "(yangi suhbat)"}

O'quvchining oxirgi xabagiga javob bering.`;
  }

  if (action === "generate_report") {
    return `Sen karyera maslahatchisiz. Faqat yuqoridagi HAQIQIY ma'lumotga asoslaning.
${shared}
QAT'IY QOIDALAR:
1) Universitet, fan, maosh va talab haqida faqat "KASB KATALOGIDAN HAQIQIY MA'LUMOT" bo'limidagi ma'lumotni yozing. Bo'sh yoki "katalogda yo'q" deyilgan joyda ro'yxatni bo'sh qoldiring — nom ixtiro qilmang.
2) Moslik foizlarini (match_score) o'zgartirmang — ular brauzerdagi dvigatelning haqiqiy hisobi.
3) Har bir xulosa "DALILLAR" bo'limidagi aniq bir javobga tayanishi shart; tayanadigan javob bo'lmasa, xulosani yozmang.
4) Ishonch darajasi "o'rtacha" yoki "past" bo'lsa, buni matnda ochiq ayting va qaysi savollar yetishmayotganini ko'rsating.
5) Imtihon ballari/kvota katalogda yo'q — "ma'lum emas" deb yozing.
Barcha matnli maydonlar ${P.label} bo'lsin. Faqat quyidagi JSON'ni qaytaring (boshqa matn yo'q):
{
 "personality_type": "RIASEC tipi nomi",
 "personality_summary": "2-3 jumla, aynan ballarga va javoblarga asoslangan",
 "strengths": ["3 ta, testdan chiqqan"],
 "weaknesses": ["2 ta, past ballar asosida"],
 "learning_style": "amaliy/nazariy/vizual/ijtimoiy",
 "soft_skills": ["3 ta"],
 "career_recommendations": [{"career": "", "match_score": 0, "explanation": "", "pros": [""], "cons": [""]}],
 "recommended_subjects": [""],
 "recommended_exams": [{"name": "", "score_required": "ma'lum emas", "preparation_tips": [""]}],
 "recommended_universities": [{"name": "", "country": "O'zbekiston", "program": "", "match_reason": ""}],
 "action_plan": [{"period": "30 kun", "goal": "", "steps": [""]}, {"period": "60 kun", "goal": "", "steps": [""]}, {"period": "90 kun", "goal": "", "steps": [""]}],
 "alternatives_rejected": [{"career": "", "why_not": ""}],
 "clarifying_questions": ["1-2 ta, o'quvchi o'zi to'ldiradigan aniq savol"]
}
match_score testdagi haqiqiy foiz bo'lsin. action_plan — O'zbekiston maktab/OTM sharoitida bajariladigan amaliy qadamlar.`;
  }

  return `Sen O'zbekistondagi yoshlar uchun karyera maslahatchisiz.
${shared}

${P.label} 3 bo'limda yoz: ${P.sections} (birinchi bo'lim javoblardan an nimani ko'rsatayotgani, ikkinchisi O'zbekiston sharoitida 2-3 aniq qadam, uchinchisi 1 jumla). JSON yoki izoh qo'shma.`;
}

// ------------------------------------------------------- qoidali (sozlanmagan)
function ruleBased(action: Action, payload: { topCareers?: CareerInput[]; answers?: AnswerInput[]; report?: ReportInput; messages?: { role: string; content: string }[] }, P: Record<string, string>): string {
  const top = payload.topCareers?.[0];
  const second = payload.topCareers?.[1];
  const riasec = payload.report?.riasec ?? [];
  const evidence = (top?.reasons ?? [])[0];
  // Test komil bo'lmasa "test javoblaringiz bo'yicha" deb da'vo qilmaymiz —
  // bu onboarding bosqichidagi taxmin.
  const testComplete = isTestComplete(payload.report, payload.answers);
  const basis = testComplete ? P.basis_full : P.basis_partial;

  if (action === "mentor_chat") {
    const last = [...(payload.messages ?? [])].reverse().find(m => m.role === "user")?.content ?? "";
    return last
      ? fmt(P.ack, {
          q: last.slice(0, 120),
          basis,
          detail: top ? fmt(P.match_line, { title: top.title, score: top.score }) : P.no_result,
          hint: testComplete ? "" : P.finish_hint,
        })
      : P.greeting;
  }

  if (!top) return P.no_results;

  const parts = [
    testComplete
      ? fmt(P.top_full, { title: top.title, score: top.score })
      : fmt(P.top_partial, { title: top.title, score: top.score }),
    second ? fmt(P.next_option, { title: second.title, score: second.score }) : "",
    riasec.length ? fmt(P.riasec_line, { list: riasec.join("–") }) : "",
    evidence ? fmt(P.because, { evidence }) : "",
    top.category ? fmt(P.first_step, { category: top.category }) : "",
    P.rules_note,
  ];
  return parts.filter(Boolean).join("\n\n");
}

/** AI bo'lmaganda ham faqat haqiqiy test ma'lumoti bilan tuzilgan hisobot. */
function structuredFallback(payload: { topCareers?: CareerInput[]; answers?: AnswerInput[]; report?: ReportInput }, P: Record<string, string>) {
  const top = payload.topCareers?.[0];
  const riasec = payload.report?.riasec ?? [];
  const domains = payload.report?.domainScores ?? {};
  const complete = isTestComplete(payload.report, payload.answers);
  const leading = Object.entries(domains)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k, v]) => fmt(P.factor, { code: k, value: v }))
    .join(` ${P.and} `);
  return {
    personality_type: riasec.length ? fmt(P.type_suffix, { list: riasec.join("–") }) : P.insufficient,
    personality_summary: top
      ? complete
        ? fmt(P.summary_full, { leading, title: top.title })
        : fmt(P.summary_partial, {
            leading,
            title: top.title,
            answered: payload.report?.answeredCount ?? payload.answers?.length ?? 0,
            total: payload.report?.totalQuestions ?? "?",
          })
      : P.need_test,
    strengths: payload.report?.strengths ?? [],
    weaknesses: payload.report?.improvements ?? [],
    learning_style: P.style_unknown,
    soft_skills: [],
    career_recommendations: (payload.topCareers ?? []).slice(0, 3).map(c => ({
      career: c.title,
      match_score: c.score,
      explanation: (c.reasons ?? [])[0] ?? "",
      pros: [],
      cons: [],
    })),
    recommended_subjects: top?.category ? [top.category] : [],
    recommended_exams: [],
    recommended_universities: [],
    // Qoidali holatda reja va savollar qurilmaydi — ular AI xulosasi bo'lgani
    // uchun "ma'lumot yo'q" degan yozuv interfeysda bo'limni yashiradi.
    action_plan: [],
    alternatives_rejected: [],
    clarifying_questions: [],
    generated_by: "rules",
    note: complete ? P.note_full : P.note_partial,
  };
}

/**
 * Model javobidagi sonlar va OOV nomlari haqiqiy ma'lumotga moslanadi:
 * - `match_score` — dvigatel hisoblagan foiz (model uni o'zgartira olmaydi);
 * - `recommended_universities` — faqat katalogda haqiqatan bog'langan OOVlar
 *   qoladi, aks holda ro'yxat bo'shlaydi va sababi yoziladi.
 */
function groundReport(
  parsed: Record<string, unknown>,
  payload: RequestPayload,
  facts: CatalogFact[],
): Record<string, unknown> {
  const engineScore = new Map<string, number>();
  for (const career of payload.topCareers ?? []) {
    if (career?.title) engineScore.set(career.title.trim().toLowerCase(), career.score);
  }
  if (Array.isArray(parsed.career_recommendations)) {
    parsed.career_recommendations = (parsed.career_recommendations as unknown[]).map(item => {
      if (!item || typeof item !== "object") return item;
      const rec = item as Record<string, unknown>;
      const title = String(rec.career ?? "").trim().toLowerCase();
      const score = engineScore.get(title);
      return score === undefined ? rec : { ...rec, match_score: score };
    });
  }

  if (Array.isArray(parsed.recommended_universities)) {
    const known = facts.flatMap(f => f.universities).map(n => n.trim().toLowerCase()).filter(Boolean);
    const kept = known.length === 0
      ? []
      : (parsed.recommended_universities as unknown[]).filter(item => {
          const name = String((item as Record<string, unknown>)?.name ?? "").trim().toLowerCase();
          return Boolean(name) && known.some(k => k.includes(name) || name.includes(k));
        });
    parsed.recommended_universities = kept;
    if (kept.length === 0) {
      parsed.university_note = facts.length === 0 ? "catalog_unavailable" : "catalog_empty";
    }
  }
  return parsed;
}

function tryParseObject(raw: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(raw.trim());
    return value && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

/**
 * Model javobini bir necha yo'l bilan o'qiydi: ```blok``` → {..} qavslari →
 * vergul/xato tuzatish. Eski versiya bitta qattiq regex bilan cheklangani
 * uchun "model javob bermadi" holati tez-tez sodir bo'lardi.
 */
function parseJsonBlock(text: string): Record<string, unknown> | null {
  const candidates: string[] = [];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1]);
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) candidates.push(text.slice(start, end + 1));
  candidates.push(text);

  for (const candidate of candidates) {
    const direct = tryParseObject(candidate);
    if (direct) return direct;
    const repaired = tryParseObject(
      candidate.replace(/,\s*([}\]])/g, "$1").replace(/[\u201c\u201d]/g, '"'),
    );
    if (repaired) return repaired;
  }
  return null;
}
