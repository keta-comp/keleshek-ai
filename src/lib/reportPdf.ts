/**
 * AI kasb tahlili hisobotini chiroyli PDF qilib yuklab berish.
 *
 * Muhim nüanslar:
 * - pdfmake + Noto Sans (latin-greek-cyrillic) lazy yuklanadi — faqat
 *   foydalanuvchi «Yuklab olish»ni bossa, chunk brauzerga tushadi
 *   (shriftsiz standart Roboto oʻzbek/qoraqalpoq ʻ ń ı ǵ va kirillni
 *   PDF ichida koʻrsata olmaydi).
 * - Barcha matnlar chaqiruv joyida `t()` bilan tarjima qilingan holda
 *   keladi — bu modul tilni bilmaydi, faqat teradi.
 * - Halollik: `ai.sourceLabel` hisobotning kim tomonidan yozilganini
 *   (Gemini yoki qoidalar) ochiq koʻrsatadi, bu yashirilmaydi.
 */


const PRIMARY = '#5B3DF5';
const DARK = '#4B2FD6';
const INK = '#0B0B12';
const MUTED = '#6B6580';
const BAR_BG = '#EEEBFA';
const RULE = '#E4DFF8';

export interface AnalysisPdfRiasec {
  label: string;
  score: number;
}

export interface AnalysisPdfCareer {
  title: string;
  score: number;
  category: string;
  reasons: string[];
}

export interface AnalysisPdfUniversity {
  name: string;
  note: string | null;
}

export interface AnalysisPdfExam {
  name: string;
  scoreRequired?: string;
}

export interface AnalysisPdfData {
  userName: string | null;
  generatedAtLabel: string;
  engineVersion: string | null;
  answeredCount: number;
  totalQuestions: number;
  isTestDone: boolean;
  /** Test tugallanmaganda sahifadagi ogohlantirish matni (t() bilan). */
  incompleteWarning: string | null;
  riasec: AnalysisPdfRiasec[];
  careers: AnalysisPdfCareer[];
  strengths: string[];
  improvements: string[];
  topSalary: string | null;
  topDemand: string | null;
  topSubjects: string[];
  universities: AnalysisPdfUniversity[];
  ai: {
    sourceLabel: string;
    personalityType: string | null;
    personalitySummary: string | null;
    strengths: string[];
    weaknesses: string[];
    softSkills: string[];
    learningStyle: string | null;
    subjects: string[];
    exams: AnalysisPdfExam[];
  } | null;
  labels: AnalysisPdfLabels;
}

export interface AnalysisPdfLabels {
  brand: string;
  docTitle: string;
  preparedFor: string;
  engineLine: string;
  answeredLine: string;
  matchCaption: string;
  whyTitle: string;
  riasecTitle: string;
  careersTitle: string;
  strengthsTitle: string;
  improvementsTitle: string;
  factsTitle: string;
  salaryLabel: string;
  demandLabel: string;
  subjectsLabel: string;
  universitiesTitle: string;
  aiTitle: string;
  aiPersonalityLabel: string;
  aiStrengthsLabel: string;
  aiWeaknessesLabel: string;
  aiSoftSkillsLabel: string;
  aiLearningStyleLabel: string;
  aiSubjectsLabel: string;
  aiExamsLabel: string;
  disclaimer: string;
  footerSite: string;
}

type DocNode = unknown;

function kv(value: unknown, label: string, fallback: string, margin?: number[]): DocNode {
  return { text: [{ text: `${label}: `, color: MUTED, fontSize: 9.5 }, { text: value ?? fallback, color: INK, fontSize: 9.5, bold: true }], margin: margin ?? [0, 0, 0, 2] };
}

function sectionTitle(title: string): DocNode {
  return {
    stack: [
      {
        text: title.toUpperCase(),
        fontSize: 11.5,
        bold: true,
        color: DARK,
        characterSpacing: 1.2,
        margin: [0, 16, 0, 4],
      },
      {
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.2, color: RULE }],
      },
    ],
  };
}

function bulletList(items: string[]): DocNode[] {
  return items.map(item => ({
    text: [
      { text: '•  ', color: PRIMARY, bold: true },
      { text: item, color: INK },
    ],
    fontSize: 10.5,
    lineHeight: 1.4,
    margin: [0, 1.5, 0, 1.5],
  }));
}

function scoreBar(score: number, width = 180): Record<string, unknown> {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const filled = Math.max(3, Math.round((clamped / 100) * width));
  const r = 4.5;
  return {
    canvas: [
      { type: 'rect', x: 0, y: 2, w: width, h: 9, r, color: BAR_BG },
      { type: 'rect', x: 0, y: 2, w: filled, h: 9, r, color: PRIMARY },
    ],
  };
}

const NO_BORDERS = {
  hLineWidth: () => 0,
  vLineWidth: () => 0,
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 0,
  paddingBottom: () => 0,
};

export function buildDoc(data: AnalysisPdfData): DocNode {
  const { labels, ai } = data;
  const top = data.careers[0];

  const content: DocNode[] = [];

  // Sarlavha lentasi
  content.push({
    table: {
      widths: ['*', 'auto'],
      body: [
        [
          {
            stack: [
              { text: labels.brand, fontSize: 21, bold: true, color: '#FFFFFF', characterSpacing: 1.5 },
              { text: labels.docTitle, fontSize: 10.5, color: '#E6E1FF', margin: [0, 4, 0, 0] },
            ],
            margin: [22, 14, 0, 14],
          },
          {
            stack: [
              { text: data.generatedAtLabel, fontSize: 8.5, color: '#E6E1FF', alignment: 'right' },
              {
                text: ai ? ai.sourceLabel : '',
                fontSize: 8.5,
                color: '#C9BFFF',
                alignment: 'right',
                margin: [0, 3, 0, 0],
              },
            ],
            margin: [0, 14, 22, 14],
          },
        ],
      ],
    },
    layout: {
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 0,
      fillColor: () => DARK,
    },
  });

  // Kim uchun / dvigatel / javoblar
  const meta: DocNode[] = [];
  if (data.userName) meta.push(kv(data.userName, labels.preparedFor, ''));
  meta.push(kv(`${data.answeredCount} / ${data.totalQuestions}`, labels.answeredLine, ''));
  if (data.engineVersion) meta.push(kv(data.engineVersion, labels.engineLine, ''));
  content.push({ stack: meta, margin: [0, 12, 0, 0] });

  if (!data.isTestDone && data.incompleteWarning) {
    content.push({
      text: data.incompleteWarning,
      fontSize: 9.5,
      color: '#9A6B00',
      margin: [0, 8, 0, 0],
    });
  }

  // Eng mos kasb
  if (top) {
    content.push(sectionTitle(labels.matchCaption.toUpperCase()));
    content.push({
      columns: [
        {
          text: `${top.score}%`,
          fontSize: 32,
          bold: true,
          color: PRIMARY,
          width: 96,
          alignment: 'left',
        },
        {
          stack: [
            { text: top.title, fontSize: 16, bold: true, color: INK, margin: [0, 6, 0, 0] },
            { text: top.category, fontSize: 9.5, color: MUTED, margin: [0, 2, 0, 0] },
          ],
        },
      ],
      margin: [0, 6, 0, 6],
    });
    content.push(scoreBar(top.score, 515));

    if (top.reasons.length > 0) {
      content.push(sectionTitle(labels.whyTitle));
      content.push({ stack: bulletList(top.reasons.slice(0, 5)), margin: [0, 2, 0, 0] });
    }
  }

  // RIASEC balansi
  content.push(sectionTitle(labels.riasecTitle));
  content.push({
    table: {
      widths: [150, 30, 200],
      body: data.riasec.map(d => [
        { text: d.label, fontSize: 10, color: INK, margin: [0, 4, 0, 4] },
        { text: `${Math.round(d.score)}`, fontSize: 10, bold: true, color: PRIMARY, alignment: 'right', margin: [0, 4, 0, 4] },
        { ...scoreBar(d.score, 180), margin: [0, 4, 0, 4] },
      ]),
    },
    layout: NO_BORDERS,
  });

  // Keyingi yo'nalishlar
  const other = data.careers.slice(1, 5);
  if (other.length > 0) {
    content.push(sectionTitle(labels.careersTitle));
    content.push({
      table: {
        widths: ['*', 46],
        body: other.map(c => [
          {
            stack: [
              { text: c.title, fontSize: 10.5, bold: true, color: INK },
              { text: c.category, fontSize: 8.5, color: MUTED, margin: [0, 1, 0, 0] },
            ],
            margin: [0, 3, 6, 3],
          },
          { text: `${c.score}%`, fontSize: 10.5, bold: true, color: PRIMARY, alignment: 'right', margin: [0, 3, 0, 3] },
        ]),
      },
      layout: NO_BORDERS,
    });
  }

  // Kuchli / o'sish nuqtalari
  if (data.strengths.length > 0 || data.improvements.length > 0) {
    content.push(sectionTitle(labels.strengthsTitle));
    content.push({
      columns: [
        {
          stack: [
            ...bulletList(data.strengths.slice(0, 6)),
            ...(data.improvements.length > 0
              ? [
                  {
                    text: labels.improvementsTitle.toUpperCase(),
                    fontSize: 10.5,
                    bold: true,
                    color: DARK,
                    margin: [0, 12, 0, 4],
                  },
                  ...bulletList(data.improvements.slice(0, 6)),
                ]
              : []),
          ],
          width: '*',
        },
      ],
    });
  }

  // Kasb faktlari
  if (top) {
    content.push(sectionTitle(labels.factsTitle));
    const facts: DocNode[] = [];
    if (data.topSalary) facts.push(kv(data.topSalary, labels.salaryLabel, ''));
    if (data.topDemand) facts.push(kv(data.topDemand, labels.demandLabel, ''));
    content.push({ stack: facts, margin: [0, 2, 0, 4] });
    if (data.topSubjects.length > 0) {
      content.push({ text: labels.subjectsLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 6, 0, 4] });
      content.push({ stack: bulletList(data.topSubjects.slice(0, 8)) });
    }
  }

  // Universitetlar
  if (data.universities.length > 0) {
    content.push(sectionTitle(labels.universitiesTitle));
    content.push({
      stack: data.universities.map(u => ({
        text: [
          { text: '•  ', color: PRIMARY, bold: true },
          { text: u.name, color: INK, bold: true },
          u.note ? { text: `  —  ${u.note}`, color: MUTED, fontSize: 9.5 } : null,
        ].filter(Boolean),
        fontSize: 10.5,
        lineHeight: 1.4,
        margin: [0, 1.5, 0, 1.5],
      })),
    });
  }

  // AI hisoboti
  if (ai) {
    content.push(sectionTitle(labels.aiTitle));
    if (ai.personalityType || ai.personalitySummary) {
      if (ai.personalityType) content.push(kv(ai.personalityType, labels.aiPersonalityLabel, ''));
      if (ai.personalitySummary) {
        content.push({ text: ai.personalitySummary, fontSize: 10.5, color: INK, lineHeight: 1.45, margin: [0, 4, 0, 0] });
      }
    }
    if (ai.learningStyle) content.push(kv(ai.learningStyle, labels.aiLearningStyleLabel, '', [0, 6, 0, 0]));
    if (ai.strengths.length > 0) {
      content.push({ text: labels.aiStrengthsLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 10, 0, 4] });
      content.push({ stack: bulletList(ai.strengths.slice(0, 8)) });
    }
    if (ai.weaknesses.length > 0) {
      content.push({ text: labels.aiWeaknessesLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 10, 0, 4] });
      content.push({ stack: bulletList(ai.weaknesses.slice(0, 8)) });
    }
    if (ai.softSkills.length > 0) {
      content.push({ text: labels.aiSoftSkillsLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 10, 0, 4] });
      content.push({ stack: bulletList(ai.softSkills.slice(0, 8)) });
    }
    if (ai.subjects.length > 0) {
      content.push({ text: labels.aiSubjectsLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 10, 0, 4] });
      content.push({ stack: bulletList(ai.subjects.slice(0, 8)) });
    }
    if (ai.exams.length > 0) {
      content.push({ text: labels.aiExamsLabel.toUpperCase(), fontSize: 10, bold: true, color: DARK, margin: [0, 10, 0, 4] });
      content.push({
        stack: ai.exams.slice(0, 8).map(exam => ({
          text: [
            { text: '•  ', color: PRIMARY, bold: true },
            { text: exam.name, color: INK, bold: true },
            exam.scoreRequired ? { text: `  —  ${exam.scoreRequired}`, color: MUTED, fontSize: 9.5 } : null,
          ].filter(Boolean),
          fontSize: 10.5,
          lineHeight: 1.4,
          margin: [0, 1.5, 0, 1.5],
        })),
      });
    }
  }

  // Halollik va ogohlantirish
  content.push({
    text: labels.disclaimer,
    fontSize: 8.5,
    italics: true,
    color: MUTED,
    lineHeight: 1.4,
    margin: [0, 18, 0, 0],
  });

  return {
    content,
    defaultStyle: { font: 'Noto', fontSize: 10.5, color: INK, lineHeight: 1.4 },
    pageSize: 'A4',
    pageMargins: [40, 36, 40, 48],
    footer: (current: number, total: number) => ({
      columns: [
        { text: labels.footerSite, fontSize: 8.5, color: MUTED },
        { text: `${current} / ${total}`, fontSize: 8.5, color: MUTED, alignment: 'right' },
      ],
      margin: [40, 12, 40, 0],
    }),
    info: {
      title: `${labels.brand} — ${labels.docTitle}`,
      author: labels.brand,
    },
  };
}

export async function downloadAnalysisPdf(data: AnalysisPdfData): Promise<void> {
  const [{ default: pdfMake }, { NOTO_SANS_REGULAR_B64, NOTO_SANS_BOLD_B64 }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('./pdfVfs'),
  ]);
  pdfMake.vfs = {
    'NotoSans-Regular.ttf': NOTO_SANS_REGULAR_B64,
    'NotoSans-Bold.ttf': NOTO_SANS_BOLD_B64,
  };
  pdfMake.fonts = {
    Noto: {
      normal: 'NotoSans-Regular.ttf',
      bold: 'NotoSans-Bold.ttf',
      italics: 'NotoSans-Regular.ttf',
      bolditalics: 'NotoSans-Bold.ttf',
    },
  };
  const doc = buildDoc(data);
  pdfMake.createPdf(doc).download('keleshek-ai-tahlili.pdf');
}
