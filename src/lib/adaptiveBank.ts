import type { QuestionCategory, QuestionCondition, QuestionDef } from '../data/assessmentBank';
import type { AnswerMap, AnswerValue } from './assessmentScoring';
import { BASIC_CATEGORIES } from './assessmentBankMapper.ts';

export type { QuestionCondition };

function selectedKeys(value: AnswerValue | undefined): string[] {
  return Array.isArray(value) ? value : [];
}

function sliderValue(value: AnswerValue | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function isQuestionVisible(question: QuestionDef, answers: AnswerMap): boolean {
  const conditions = question.followUp;
  if (!conditions || conditions.length === 0) return true;
  return conditions.some(condition => conditionMet(condition, answers[condition.when]));
}

function conditionMet(condition: QuestionCondition, answer: AnswerValue | undefined): boolean {
  if (answer === undefined) return false;
  if (condition.options?.length) {
    const selected = new Set(condition.options);
    if (selectedKeys(answer).some(key => selected.has(key))) return true;
  }
  if (typeof condition.min === 'number') {
    const value = sliderValue(answer);
    if (value !== null && value >= condition.min) return true;
  }
  return false;
}

/** Javoblarga qarab haqiqatan ko'rinadigan savollar (bank tartibi saqlanadi). */
export function visibleQuestions(all: QuestionDef[], answers: AnswerMap): QuestionDef[] {
  return all.filter(question => isQuestionVisible(question, answers));
}

const BASIC_SET = new Set<QuestionCategory>(BASIC_CATEGORIES);

/**
 * Tarifga ko'ra savollar ro'yxati. Bepul tarifda asosiy bo'limlar
 * topshiriladi; kengaytirilgan bo'limlar Premiumda ochiladi.
 */
export function tierQuestions(all: QuestionDef[], premium: boolean): QuestionDef[] {
  return premium ? all : all.filter(question => BASIC_SET.has(question.category));
}

/** Hozircha yashirin shoxlar soni — «sizga mos qo'shimcha savollar» matni uchun. */
export function hiddenQuestionCount(all: QuestionDef[], answers: AnswerMap): number {
  let hidden = 0;
  for (const question of all) if (!isQuestionVisible(question, answers)) hidden += 1;
  return hidden;
}

/**
 * Bank sinchi (verify:bank): trigger mavjudmi, variant kaliti unda bormi,
 * `min` sliderda ishlatilganmi, shart bo'sh qolmaganmi.
 */
export function branchIssues(all: QuestionDef[]): string[] {
  const byCode = new Map(all.map(question => [question.code, question]));
  const issues: string[] = [];
  for (const question of all) {
    for (const condition of question.followUp ?? []) {
      const trigger = byCode.get(condition.when);
      if (!trigger) {
        issues.push(`${question.code}: nomaʼlum trigger «${condition.when}»`);
        continue;
      }
      if (trigger.code === question.code) {
        issues.push(`${question.code}: oʻzini shart qilib olgan`);
        continue;
      }
      const hasOptions = Boolean(condition.options?.length);
      if (!hasOptions && typeof condition.min !== 'number') {
        issues.push(`${question.code}: shartda ne options ne min yoʻq`);
      }
      if (hasOptions) {
        const keys = new Set(trigger.options.map(option => option.key));
        for (const key of condition.options ?? []) {
          if (!keys.has(key)) issues.push(`${question.code}: «${condition.when}» da «${key}» varianti yoʻq`);
        }
      } else if (typeof condition.min === 'number' && trigger.type !== 'slider') {
        issues.push(`${question.code}: «${condition.when}» slider emas, min ishlamaydi`);
      }
    }
  }
  return issues;
}

/** Shox faqat o'zidan oldingi savolga tayanadi — progress siljishi chiziq bo'ylab boradi. */
export function branchOrderIssues(all: QuestionDef[]): string[] {
  const order = new Map(all.map((question, index) => [question.code, index]));
  const issues: string[] = [];
  for (const [index, question] of all.entries()) {
    for (const condition of question.followUp ?? []) {
      const at = order.get(condition.when);
      if (at === undefined) continue;
      if (at >= index) issues.push(`${question.code}: trigger «${condition.when}» keyinroq turibdi`);
    }
  }
  return issues;
}
