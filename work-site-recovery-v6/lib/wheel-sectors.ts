/**
 * Wheel sector copy.
 *
 * The owner's rule: every wheel sector carries a question or a task, and the
 * points are a bonus on top of it. Sectors authored before that rule (or
 * authored with nothing but a number) must still read as a mission on the
 * stage, on the phone and in the trainer legend, never as "1" or "2".
 */
export type WheelSector = {
  label?: string;
  kind?: string;
  detail?: string;
  points?: number;
  multiplier?: number;
  questions?: any[];
};

const defaults: Record<string, { title: { ar: string; en: string }; task: { ar: string; en: string } }> = {
  question: {
    title: { ar: 'سؤال القطاع', en: 'Sector question' },
    task: { ar: 'أجب عن سؤال القطاع قبل ما يروح الدور لغيرك.', en: 'Answer the sector question before the turn moves on.' },
  },
  prize: {
    title: { ar: 'نجمة مشاركة', en: 'Participation star' },
    task: { ar: 'شارك معلومة أو تقدير سريع قدام الفريق.', en: 'Share one insight with the room.' },
  },
  penalty: {
    title: { ar: 'تحدّي شرح', en: 'Explain it' },
    task: { ar: 'اشرح الفكرة اللي أمامك في جملة واحدة.', en: 'Explain the idea in one sentence.' },
  },
  mystery: {
    title: { ar: 'مفاجأة', en: 'Mystery' },
    task: { ar: 'شارك نصيحة عملية من خبرتك.', en: 'Share one practical tip from your experience.' },
  },
  challenge: {
    title: { ar: 'مهمة تطبيقية', en: 'Practical task' },
    task: { ar: 'نفّذ المهمة قدام الفريق.', en: 'Complete the task in front of the room.' },
  },
};

const fallback = { title: { ar: 'مهمة', en: 'Mission' }, task: { ar: 'نفّذ مهمة القطاع قدام الفريق.', en: 'Complete the sector mission in front of the room.' } };

const bareNumber = /^[\s#.:\-\u0660-\u0669\u06f0-\u06f9\d]*$/;

function clean(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function firstQuestionPrompt(sector: WheelSector): string {
  const list = Array.isArray(sector.questions) ? sector.questions : [];
  for (const q of list) {
    const prompt = clean(q?.prompt);
    if (prompt) return prompt;
  }
  return '';
}

function kindDefault(sector: WheelSector) {
  return defaults[String(sector.kind || '')] || fallback;
}

/** Short heading for the sector face, the legend and the reveal card. */
export function sectorTitle(sector: WheelSector | undefined | null, ar: boolean): string {
  if (!sector) return ar ? fallback.title.ar : fallback.title.en;
  const label = clean(sector.label);
  if (label && !bareNumber.test(label)) return label;
  const prompt = firstQuestionPrompt(sector);
  if (prompt) return prompt;
  const detail = clean(sector.detail);
  if (detail) return detail;
  const d = kindDefault(sector);
  return ar ? d.title.ar : d.title.en;
}

/** The question or task the sector asks for. Never empty. */
export function sectorTask(sector: WheelSector | undefined | null, ar: boolean): string {
  if (!sector) return ar ? fallback.task.ar : fallback.task.en;
  const detail = clean(sector.detail);
  if (detail) return detail;
  const prompt = firstQuestionPrompt(sector);
  if (prompt) return prompt;
  const label = clean(sector.label);
  const d = kindDefault(sector);
  // A sector whose label already reads like an instruction is its own task.
  if (label && !bareNumber.test(label) && label.length > 12) return label;
  return ar ? d.task.ar : d.task.en;
}

/** Compact copy for the 3D sector face: title, trimmed for the wedge. */
export function sectorFace(sector: WheelSector | undefined | null, ar: boolean): string {
  return sectorTitle(sector, ar).slice(0, 50);
}
