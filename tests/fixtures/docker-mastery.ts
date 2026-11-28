import { randomUUID } from 'node:crypto';
import { courseZip } from './phase8-archive';

export function dockerMasteryCourseZip() {
  const titles = (en: string, ar: string) => ({ en, ar });
  const entries: [string, string][] = [];
  const quizzes: string[] = [];
  const modules = [4, 2, 2, 2, 3, 3, 3].map((count, moduleIndex) => ({
    key: `module-${moduleIndex + 1}`,
    titles: titles(`Module ${moduleIndex + 1}`, `وحدة ${moduleIndex + 1}`),
    lessons: Array.from({ length: count }, (_, index) => {
      const key = `module-${moduleIndex + 1}-lesson-${index + 1}`;
      const markdown = { en: `lessons/${key}.en.md`, ar: `lessons/${key}.ar.md` };
      const command = ['~~~bash', 'printf "%s\\n" "course fixture"', '~~~'].join('\n');
      // Keep the fixture above the old document size cap as well as the old activity counts.
      const practice = 'Practice content for the isolated course. '.repeat(235);
      entries.push([markdown.en, `Only students with an enrollment can see the example in the private lesson body of the Docker Mastery syllabus test. ${key}\n\n${command}\n\n${practice}`]);
      entries.push([markdown.ar, `الجزء ده فيه شرح تجريبي خاص بالدرس، وبيظهر للطالب المسجّل بعد ما يفتح الـ Player. ${key}\n\n${command}\n\n${practice}`]);
      quizzes.push(key);
      entries.push([`quizzes/${key}.quiz.json`, JSON.stringify({
        titles: titles(`Quiz ${key}`, `اختبار ${key}`),
        questions: Array.from({ length: 5 }, (_, question) => ({
          key: `q${question}`, type: 'mcq',
          translations: {
            en: { prompt: 'Which command prints text?', choices: ['printf', 'cd'] },
            ar: { prompt: 'أنهي أمر بيطبع النص؟', choices: ['printf', 'cd'] },
          },
        })),
      })]);
      entries.push([`quizzes/${key}.answers.json`, JSON.stringify(Object.fromEntries(
        Array.from({ length: 5 }, (_, question) => [`q${question}`, { correct: 0 }]),
      ))]);
      return { key, titles: titles(`Lesson ${key}`, `درس ${key}`), markdown };
    }),
  }));
  entries.push(['labs.json', JSON.stringify(Array.from({ length: 24 }, (_, index) => ({
    id: randomUUID(), titles: titles(`Lab ${index + 1}`, `معمل ${index + 1}`),
    instructions: titles('Run the practice command.', 'شغّل الأمر عشان تتمرّن.'),
    commands: 'printf "%s\\n" practice', starter: '', evidencePrompt: {},
    checkpoints: [{ id: randomUUID(), labels: titles('Read the result', 'اقرا النتيجة') }],
  })))]);
  entries.push(['course.json', JSON.stringify({
    slug: 'docker-mastery', position: 0, modules, quizzes, guidedLabs: ['labs.json'],
    translations: {
      en: { title: 'Docker Mastery fixture', summary: 'Practice with a seven-module course.' },
      ar: { title: 'إتقان Docker للتجربة', summary: 'اتمرّن مع دورة فيها سبع وحدات.' },
    },
  })]);
  return courseZip(entries);
}
