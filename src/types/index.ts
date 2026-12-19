// User types
export type UserRole = 'student' | 'teacher' | 'mentor' | 'admin' | 'super_admin' | 'parent';

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole | null;
  avatar_url: string | null;
  city: string | null;
  grade: string | null;
  onboarding_completed: boolean;
  onboarding_step: number;
  date_of_birth: string | null;
  gender: string | null;
  school: string | null;
  region: string | null;
  phone: string | null;
  /** NULL — hisob o'zi ro'yxatdan o'tgan; else — guruh importi partiyasi kodi. */
  import_batch: string | null;
}

// Onboarding types
export interface OnboardingProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  region: string | null;
  school: string | null;
  grade: number | null;
  favorite_subjects: string[];
  current_grades: Record<string, string>;
  olympiads: Olympiad[];
  languages: Language[];
  certificates: Certificate[];
  personality_answers: Record<string, string | string[]>;
  personality_quiz_completed: boolean;
  interview_completed: boolean;
  interview_messages: ChatMessage[];
  current_step: number;
}

export interface Olympiad {
  name: string;
  year: number;
  level: 'school' | 'district' | 'region' | 'republic' | 'international';
  result: 'winner' | 'prize' | 'participant';
}

export interface Language {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'native';
}

export interface Certificate {
  name: string;
  score?: string;
  year: number;
  organization?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// AI Career Report types
export interface AICareerReport {
  id: string;
  user_id: string;
  personality_type: string;
  personality_summary: string;
  strengths: string[];
  weaknesses: string[];
  learning_style: string;
  soft_skills: string[];
  technical_potential: number;
  communication_score: number;
  leadership_score: number;
  creativity_score: number;
  analytical_score: number;
  career_recommendations: CareerRecommendation[];
  roadmap: RoadmapStep[];
  recommended_universities: RecommendedUniversity[];
  recommended_exams: RecommendedExam[];
  recommended_subjects: string[];
  recommended_certifications: string[];
  recommended_scholarships: string[];
  recommended_courses: RecommendedCourse[];
  interview_transcript: ChatMessage[];
  generated_at: string;
}

export interface CareerRecommendation {
  career: string;
  match_score: number;
  explanation: string;
  pros: string[];
  cons: string[];
}

export interface RoadmapStep {
  step: number;
  title: string;
  description: string;
  timeframe: string;
  is_completed?: boolean;
  is_current?: boolean;
}

export interface RecommendedUniversity {
  name: string;
  country: string;
  program: string;
  admission_requirements: string[];
  match_reason: string;
}

export interface RecommendedExam {
  name: string;
  score_required: string;
  preparation_tips: string[];
}

export interface RecommendedCourse {
  title: string;
  platform: string;
  url?: string;
  reason: string;
}

// Course types

/** public_profiles view'idan olinadigan ochiq ta'lim beruvchi ma'lumotlari. */
export interface PublicTeacher {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string | null;
  headline?: string | null;
  specialty?: string | null;
  bio?: string | null;
  experience_years?: number | null;
  rating?: number | null;
  review_count?: number | null;
}

export interface Course {
  id: string;
  teacher_id: string;
  title: string;
  description: string;
  category: string;
  thumbnail_url: string;
  price: number;
  is_free: boolean;
  enrollment_count: number;
  rating: number;
  review_count: number;
  has_certificate: boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
  published_at: string | null;
  teacher?: PublicTeacher | null;
  modules?: CourseModule[];
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description: string;
  order_index: number;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  description: string;
  order_index: number;
  content_type: 'video' | 'text' | 'quiz' | 'assignment';
  text_content: string;
  video_url: string;
  video_duration: number;
  attachments: Attachment[];
  is_preview: boolean;
}

export interface Attachment {
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface LessonProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  progress: number;
  playback_position: number;
  completed: boolean;
  completed_at: string | null;
}

export interface CourseEnrollment {
  id: string;
  user_id: string;
  course_id: string;
  amount_paid: number;
  payment_status: 'pending' | 'completed' | 'refunded';
  progress: number;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  course?: Course;
}

export interface CourseReview {
  id: string;
  user_id: string;
  course_id: string;
  rating: number;
  review_text: string;
  created_at: string;
  user?: Profile;
}

/**
 * O'quvchi ko'radigan qism. `correct_answer` va izoh alohida, RLS bilan
 * himoyalangan `quiz_answer_keys` jadvalida turadi.
 */
export interface QuizQuestion {
  id: string;
  lesson_id: string;
  question: string;
  options: QuizOption[];
  order_index: number;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  quiz_question_id: string;
  answer: string;
  is_correct: boolean;
  created_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  course_id: string;
  certificate_url: string;
  certificate_number: string;
  issued_at: string;
}

export interface TeacherPayout {
  id: string;
  teacher_id: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  payment_method: string;
  transaction_id: string;
  processed_at: string | null;
  created_at: string;
}

// Previous types
export interface Career {
  id: string;
  slug: string;
  title: string;
  category: string;
  icon: string;
  description: string;
  longDescription: string;
  salary: { min: number | null; max: number | null };
  /**
   * `null` — bozor talabi rasmiy manbada keltirilmagan. Kartalar bo'yicha
   * ochiq ko'rsatkich yo'q, shuning uchun «o'rta» deb uylamaymiz.
   */
  demand: 'yuqori' | 'o\'rta' | 'past' | null;
  studyYears: number | null;
  educationLevel: string;
  type: string;
  skills: { name: string; level: number }[];
  subjects: { name: string; importance: 'yuqori' | 'o\'rta' | 'asosiy'; fanKey?: string | null }[];
  universities: string[];
  opportunities: string[];
  roadmap: { step: number; title: string; duration: string; description: string }[];
  tags: string[];
  image: string;
  matchScore?: number;
}

export interface University {
  id: string;
  name: string;
  shortName: string;
  city: string;
  /** null — mulkchilik shakli rasmiy manbada ko'rsatilmagan. */
  type: 'davlat' | 'xususiy' | 'xorijiy' | null;
  logo: string;
  /** Muassasa binosining haqiqiy fotosi (bazada, erkin litsenziya). Stok rasm qoʻyilmaydi. */
  image: string;
  rating: number;
  reviewCount: number;
  programs: string[];
  programCount: number;
  tuitionMin: number;
  tuitionMax: number;
  hasGrant: boolean;
  admissionSubjects: string[];
  description: string;
  established: number;
  website: string;
  language: string[];
  ranking?: number;
}

export interface TestQuestion {
  id: number;
  category: string;
  title: string;
  subtitle: string;
  type: 'multi-select' | 'single-select' | 'slider';
  options?: {
    id: string;
    label: string;
    description?: string;
    icon?: string;
    image?: string;
    careerWeights?: Record<string, number>;
    domainWeights?: Record<string, number>;
  }[];
  sliderConfig?: {
    min: number;
    max: number;
    step: number;
    labels: string[];
  };
  maxSelect?: number;
}

export interface TestAnswers {
  [questionId: number]: string[] | number;
}

export interface CareerMatch {
  career: Career;
  score: number;
  matchReasons: string[];
  /** Natijaga hissa qo'shgan savol kodlari (dvigatel izohi). */
  evidence?: string[];
  /** `null` — bu kasb bo'yicha savol javoblanmagan, foiz faqat umumiy profildan. */
  directScore?: number | null;
  affinityScore?: number;
  /** Kasbga oid savollarning necha foizi javoblangani (0..1). */
  coverage?: number;
}
