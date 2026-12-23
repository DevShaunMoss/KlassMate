import type { EducationLevelCode } from '@/lib/database.types';

export const MVP_EDUCATION_LEVEL: EducationLevelCode = 'F1';

export function isMvpTopic(topic: { education_level_code: string; subjectCode: string }): boolean {
  // Published content and RLS decide which subjects exist. A sixth subject needs no app release.
  return topic.education_level_code === MVP_EDUCATION_LEVEL;
}
