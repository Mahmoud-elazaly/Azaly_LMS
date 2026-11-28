'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { assessmentCopy } from '@/features/assessment/copy';
import { importBankQuestion, type BankQuestion } from '@/features/assessment/policy';
import { selectedCoursePath } from '@/features/identity/return-path';
import { portPublishingBlock, simulationBlock } from '@/features/simulation/lesson-block';
import { simulationCopy } from '@/features/simulation/copy';
import { CourseOutline } from './course-outline';
import { LessonContent } from './lesson-content';
import { SnippetLines } from './snippet-lines';
import { GuidedLabFields } from './guided-lab-authoring';
import { OrderedControls, replace } from './ordered-fields';
import { builderCopy } from '@/features/authoring/copy';
import { maxCourseQuizzes, type CourseDocument, type StudioCourse, type Mutation } from '@/features/authoring/policy';
import { direction, type Locale } from '@/i18n/locales';

type Labels = ReturnType<typeof builderCopy>;
type Module = CourseDocument['modules'][number];
type Lesson = Module['lessons'][number];
type Block = Lesson['blocks'][number];
const blockTypes = ['paragraph', 'heading', 'code', 'callout', 'markdown'] as const;

async function send(input: Mutation) {
  const response = await fetch('/api/authoring', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<{ id: string; version: number }>;
}

function failure(error: unknown, text: Labels) {
  return error instanceof Error && error.message === '400' ? text.validation
    : error instanceof Error && error.message === '409' ? text.conflict
    : error instanceof Error && error.message === '403' ? text.denied : text.unavailable;
}

export function CourseCreator({ locale }: { locale: Locale }) {
  const router = useRouter();
  const text = builderCopy(locale);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = String(new FormData(form).get('slug') ?? '');
    setPending(true);
    setError('');
    try {
      const result = await send({ operation: 'create', slug: value });
      form.reset();
      router.push(`/${locale}/builder?id=${result.id}`);
      router.refresh();
    } catch (error) {
      setError(failure(error, text));
    } finally {
      setPending(false);
    }
  }

  return <form className="identity-form course-create-form" onSubmit={create}>
    <label>{text.slug}<input name="slug" dir="ltr" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
    <button className="identity-button primary-action" disabled={pending}>{pending ? text.pending : text.create}</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function LessonEditor({ lesson, language, locale, text, onChange }: {
  lesson: Lesson; language: Locale; locale: Locale; text: Labels; onChange: (value: Lesson) => void;
}) {
  function setBlocks(blocks: Block[]) { onChange({ ...lesson, blocks }); }
  function addPractice() {
    const other = language === 'ar' ? 'en' : 'ar';
    const translations = { [language]: portPublishingBlock };
    if (lesson.titles[other]?.trim()) translations[other] = portPublishingBlock;
    setBlocks([...lesson.blocks, { id: crypto.randomUUID(), type: 'markdown', translations }]);
  }

  return <div className="notice builder-fields">
    <label>{text.lessonTitle}<input dir={direction(language)} value={lesson.titles[language] ?? ''}
      onChange={(event) => onChange({ ...lesson, titles: { ...lesson.titles, [language]: event.target.value } })} /></label>
    {lesson.blocks.map((block, index) => {
      const technical = block.type === 'code' || (block.type === 'markdown' && simulationBlock(block.translations[language] ?? '') !== null);
      return <div key={block.id} className="builder-fields">
        <label>{text.blockType}<select value={block.type} onChange={(event) => {
          const type = blockTypes.find((kind) => kind === event.target.value);
          if (type) setBlocks(replace(lesson.blocks, index, { ...block, type }));
        }}>
          {blockTypes.map((type) => <option key={type} value={type}>{text[type]}</option>)}
        </select></label>
        <label>{text.blockText}<textarea rows={3} translate={technical ? 'no' : undefined} dir={technical ? 'ltr' : direction(language)}
          value={block.translations[language] ?? ''} onChange={(event) => setBlocks(replace(lesson.blocks, index, {
            ...block, translations: { ...block.translations, [language]: event.target.value },
          }))} /></label>
        <OrderedControls items={lesson.blocks} index={index} onChange={setBlocks} text={text} confirmRemove={text.confirmRemove} />
      </div>;
    })}
    <div className="builder-controls">
      <button type="button" className="identity-button" onClick={() => setBlocks([
        ...lesson.blocks, { id: crypto.randomUUID(), type: 'paragraph', translations: {} },
      ])}>{text.addBlock}</button>
      <button type="button" className="identity-button" disabled={lesson.blocks.length >= 50}
        onClick={addPractice}>{simulationCopy(locale).add}</button>
    </div>
  </div>;
}

function DocumentFields({ document, setDocument, language, text }: {
  document: CourseDocument; setDocument: Dispatch<SetStateAction<CourseDocument>>; language: Locale; text: Labels;
}) {
  const translation = document.translations[language] ?? { title: '', summary: '' };
  function setTranslation(key: keyof typeof translation, value: string) {
    setDocument({ ...document, translations: { ...document.translations, [language]: { ...translation, [key]: value } } });
  }

  return <>
    <label>{text.courseTitle}<input dir={direction(language)} value={translation.title}
      onChange={(event) => setTranslation('title', event.target.value)} /></label>
    <label>{text.summary}<textarea rows={3} dir={direction(language)} value={translation.summary}
      onChange={(event) => setTranslation('summary', event.target.value)} /></label>
  </>;
}

type Selection = { moduleId: string; lessonId?: string };

function CurriculumEditor({ modules, language, locale, text, selection, onSelect, onChange }: {
  modules: Module[]; language: Locale; locale: Locale; text: Labels; selection: Selection | undefined;
  onSelect: (value: Selection | undefined) => void; onChange: (value: Module[]) => void;
}) {
  const moduleIndex = modules.findIndex(({ id }) => id === selection?.moduleId);
  const courseModule = modules[moduleIndex];
  const lessonIndex = courseModule?.lessons.findIndex(({ id }) => id === selection?.lessonId) ?? -1;
  const lesson = courseModule?.lessons[lessonIndex];

  function addModule() {
    const moduleId = crypto.randomUUID();
    onChange([...modules, { id: moduleId, titles: {}, lessons: [] }]);
    onSelect({ moduleId });
  }

  function setModule(value: Module) { onChange(replace(modules, moduleIndex, value)); }
  function setLessons(lessons: Lesson[]) { setModule({ ...courseModule, lessons }); }
  function addLesson() {
    const lessonId = crypto.randomUUID();
    setLessons([...courseModule.lessons, { id: lessonId, titles: {}, blocks: [] }]);
    onSelect({ moduleId: courseModule.id, lessonId });
  }

  const outline = modules.map((item) => ({
    id: item.id,
    title: item.titles[language] || text.untitledModule,
    lessons: item.lessons.map((entry) => ({ id: entry.id, title: entry.titles[language] || text.untitledLesson })),
  }));

  return <section className="builder-fields studio-curriculum" aria-labelledby="studio-curriculum">
    <h2 id="studio-curriculum" tabIndex={-1}>{text.curriculum}</h2>
    <div className="course-lesson-layout">
      <div className="builder-fields">
        <CourseOutline locale={locale} contentLocale={language} modules={outline} activeModule={courseModule?.id}
          activeLesson={lesson?.id} onModule={(moduleId) => onSelect({ moduleId })}
          onLesson={(moduleId, lessonId) => onSelect({ moduleId, lessonId })} />
        <button type="button" className="identity-button" onClick={addModule}>{text.addModule}</button>
      </div>
      {courseModule && <div className="notice builder-fields studio-editor">
        <label>{text.moduleTitle}<input dir={direction(language)} value={courseModule.titles[language] ?? ''}
          onChange={(event) => setModule({ ...courseModule, titles: { ...courseModule.titles, [language]: event.target.value } })} /></label>
        <OrderedControls items={modules} index={moduleIndex} onChange={(next) => {
          onChange(next);
          if (next.every(({ id }) => id !== courseModule.id)) {
            onSelect(next[0] && { moduleId: next[0].id, lessonId: next[0].lessons[0]?.id });
          }
        }} text={text} confirmRemove={text.confirmRemove} />
        {lesson && <div className="builder-fields" key={lesson.id}>
          <LessonEditor lesson={lesson} language={language} locale={locale} text={text}
            onChange={(value) => setLessons(replace(courseModule.lessons, lessonIndex, value))} />
          <OrderedControls items={courseModule.lessons} index={lessonIndex} onChange={(next) => {
            setLessons(next);
            if (next.every(({ id }) => id !== lesson.id)) onSelect({ moduleId: courseModule.id });
          }} text={text} confirmRemove={text.confirmRemove} />
        </div>}
        <button type="button" className="identity-button" onClick={addLesson}>{text.addLesson}</button>
      </div>}
    </div>
  </section>;
}

type Quiz = NonNullable<CourseDocument['quizzes']>[number];

function QuizEditor({ quiz, language, text, locale, bank, onChange }: {
  quiz: Quiz; language: Locale; text: Labels; locale: Locale; bank: BankQuestion[]; onChange: (quiz: Quiz) => void;
}) {
  const bankText = assessmentCopy(locale);
  const [selectedBankId, setSelectedBankId] = useState('');
  const selectedBankQuestion = bank.find(({ id }) => id === selectedBankId);
  function setQuestions(questions: Quiz['questions']) { onChange({ ...quiz, questions }); }

  return <div className="notice builder-fields">
    <label>{text.quizTitle}<input dir={direction(language)} value={quiz.titles[language] ?? ''}
      onChange={(event) => onChange({ ...quiz, titles: { ...quiz.titles, [language]: event.target.value } })} /></label>
    {quiz.questions.map((question, index) => {
      if (question.type === 'find_bug' || question.type === 'cli_recall') {
        const current = question.translations[language];
        return <div key={question.id} className="builder-fields">
          <p><strong>{bankText[question.type]}</strong></p>
          <p dir={direction(language)}>{current?.prompt}</p>
          {question.type === 'find_bug' && <SnippetLines source={question.snippet} label={bankText.snippet} />}
          {question.bankSource && <p>{bankText.imported}</p>}
          <OrderedControls items={quiz.questions} index={index} onChange={setQuestions} text={text} />
        </div>;
      }
      const choiceQuestion = question;
      const current = choiceQuestion.translations[language] ?? { prompt: '', choices: ['', ''], explanation: '' };
      function setTranslation(translation: typeof current) {
        setQuestions(replace(quiz.questions, index, { ...choiceQuestion, translations: { ...choiceQuestion.translations, [language]: translation } }));
      }
      return <div key={question.id} className="builder-fields">
        <label>{text.questionPrompt}<input dir={direction(language)} value={current.prompt} readOnly={Boolean(question.bankSource)}
          onChange={(event) => setTranslation({ ...current, prompt: event.target.value })} /></label>
        {current.choices.map((choice, at) => <label key={at}>{text.choice} {at + 1}
          <input dir={direction(language)} value={choice} readOnly={Boolean(question.bankSource)}
            onChange={(event) => setTranslation({ ...current, choices: replace(current.choices, at, event.target.value) })} />
        </label>)}
        <label>{text.correctChoice}<select value={question.correct} disabled={Boolean(question.bankSource)} onChange={(event) => setQuestions(
          replace(quiz.questions, index, { ...question, correct: Number(event.target.value) }),
        )}>
          {current.choices.map((_, at) => <option key={at} value={at}>{at + 1}</option>)}
        </select></label>
        {question.bankSource && <p>{bankText.imported}</p>}
        {current.explanation && <p dir={direction(language)}>{current.explanation}</p>}
        <OrderedControls items={quiz.questions} index={index} onChange={setQuestions} text={text} />
      </div>;
    })}
    {bank.length === 0 ? <p>{bankText.noImport}</p> : <div className="builder-fields">
      <label>{bankText.choose}<select dir={direction(language)} value={selectedBankId} onChange={(event) => setSelectedBankId(event.target.value)}>
        <option value="">—</option>
        {bank.map((item) => <option value={item.id} key={item.id}>{item.translations[language].prompt}</option>)}
      </select></label>
      <button className="identity-button" type="button" disabled={!selectedBankQuestion || quiz.questions.length >= 20}
        onClick={() => {
          if (selectedBankQuestion) {
            setQuestions([...quiz.questions, importBankQuestion(selectedBankQuestion, crypto.randomUUID())]);
            setSelectedBankId('');
          }
        }}>{bankText.import}</button>
    </div>}
    <button type="button" className="identity-button" disabled={quiz.questions.length >= 20} onClick={() => setQuestions([
      ...quiz.questions, { id: crypto.randomUUID(), correct: 0, translations: {} },
    ])}>{text.addQuestion}</button>
  </div>;
}

function QuizFields({ document, setDocument, language, text, locale, bank }: {
  document: CourseDocument; setDocument: Dispatch<SetStateAction<CourseDocument>>; language: Locale; text: Labels;
  locale: Locale; bank: BankQuestion[];
}) {
  const quizzes = document.quizzes ?? [];
  function setQuizzes(next: Quiz[]) { setDocument({ ...document, quizzes: next }); }
  return <>
    {quizzes.map((quiz, index) => <div className="builder-fields" key={quiz.id}>
      <QuizEditor quiz={quiz} language={language} text={text} locale={locale} bank={bank}
        onChange={(value) => setQuizzes(replace(quizzes, index, value))} />
      <OrderedControls items={quizzes} index={index} onChange={setQuizzes} text={text} />
    </div>)}
    <button type="button" className="identity-button" disabled={quizzes.length >= maxCourseQuizzes} onClick={() => setQuizzes([
      ...quizzes, { id: crypto.randomUUID(), titles: {}, questions: [] },
    ])}>{text.addQuiz}</button>
  </>;
}

function DraftPreview({ document, locale, selection }: {
  document: CourseDocument; locale: Locale; selection: Selection | undefined;
}) {
  const translation = document.translations[locale];
  const lesson = document.modules.find(({ id }) => id === selection?.moduleId)
    ?.lessons.find(({ id }) => id === selection?.lessonId);
  return <article className="notice builder-fields" lang={locale} dir={direction(locale)}>
    <h2>{lesson?.titles[locale] || translation?.title || builderCopy(locale).preview}</h2>
    {lesson ? <LessonContent locale={locale}
      blocks={lesson.blocks.map((block) => ({ id: block.id, type: block.type, text: block.translations[locale] ?? '' }))} />
      : <p>{translation?.summary}</p>}
  </article>;
}

export function CourseEditor({ locale, draft, bank, lessonId, openPreview }: {
  locale: Locale; draft: StudioCourse; bank: BankQuestion[]; lessonId?: string; openPreview?: boolean;
}) {
  const router = useRouter();
  const text = builderCopy(locale);
  const [language, setLanguage] = useState(locale);
  const [selection, setSelection] = useState<Selection | undefined>(() => {
    const selected = draft.document.modules.find((item) => item.lessons.some(({ id }) => id === lessonId));
    if (selected) return { moduleId: selected.id, lessonId };
    const first = draft.document.modules[0];
    return first && { moduleId: first.id, lessonId: first.lessons[0]?.id };
  });
  const [preview, setPreview] = useState(Boolean(openPreview && selection?.lessonId === lessonId && lessonId));
  const [document, setDocument] = useState(draft.document);
  const [saved, setSaved] = useState(draft.document);
  const [version, setVersion] = useState(draft.version);
  const [visibility, setVisibility] = useState(draft.visibility);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();
  const dirty = saved !== document;
  const publication = draft.version === version ? draft.publication : null;

  function select(next: Selection | undefined) {
    setSelection(next);
    window.history.replaceState(null, '', selectedCoursePath(locale, 'builder', draft.id, next?.lessonId));
  }

  useEffect(() => {
    if (!dirty) return;
    function warnAboutDraft(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warnAboutDraft);
    return () => window.removeEventListener('beforeunload', warnAboutDraft);
  }, [dirty]);

  async function submit(operation: Exclude<Mutation['operation'], 'create'>) {
    if (operation === 'archive' && !window.confirm(text.confirmArchive)) return;
    setPending(true);
    setFeedback(undefined);
    const base = { id: draft.id, version };
    try {
      const result = await send(operation === 'save' ? { ...base, operation, document } : { ...base, operation });
      setVersion(result.version);
      if (operation === 'archive') router.push(`/${locale}/builder`);
      router.refresh();
      if (operation === 'save') setSaved(document);
      if (operation === 'publish') setVisibility('published');
      if (operation === 'unpublish') setVisibility('withdrawn');
      if (operation !== 'archive') setFeedback({ error: false, message:
        operation === 'save' ? text.saved : operation === 'publish' ? text.coursePublished : text.unpublished });
    } catch (error) {
      setFeedback({ error: true, message: failure(error, text) });
    } finally {
      setPending(false);
    }
  }

  return <form className="builder-fields studio-form" onSubmit={(event) => { event.preventDefault(); void submit('save'); }}>
    <div className="notice studio-toolbar">
      <div className="studio-state">
        <span>{text[visibility]}</span>
        <span>{pending ? text.pending : dirty ? text.unsaved : ''}</span>
      </div>
      <div className="builder-controls">
        <button className="identity-button primary-action" disabled={pending}>{text.save}</button>
        <button type="button" className="identity-button" aria-expanded={preview} aria-controls="draft-preview"
          onClick={() => setPreview(!preview)}>{text.preview}</button>
        <button type="button" className="identity-button" disabled={dirty || pending} onClick={() => void submit('publish')}>
          {visibility === 'published' ? text.republish : text.publish}
        </button>
        {visibility === 'published' && <button type="button" className="identity-button" disabled={pending}
          onClick={() => void submit('unpublish')}>{text.unpublish}</button>}
        <button type="button" className="identity-button" disabled={pending} onClick={() => void submit('archive')}>{text.archive}</button>
      </div>
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
    </div>
    <div className="notice">
      {visibility === 'draft' && <p>{text.draftPrivate}</p>}
      {visibility === 'withdrawn' && <p>{text.draftWithdrawn}</p>}
      {visibility === 'published' && <>
        {publication && <p>{text.catalogRevision(publication.revision)}</p>}
        {publication?.matchesDraft === false && <p>{text.draftAhead}</p>}
        <p>{text.enrollmentPin}</p>
      </>}
    </div>
    <nav className="builder-controls studio-links" aria-label={text.builderSections}>
      <a href="#studio-metadata">{text.overview}</a>
      <a href="#studio-curriculum">{text.curriculum}</a>
      <a href="#studio-quizzes">{text.quizzes}</a>
      <a href="#studio-guided-labs">{text.guidedLabs}</a>
    </nav>
    <div id="draft-preview" hidden={!preview}>
      {preview && <DraftPreview document={document} locale={language} selection={selection} />}
    </div>
    <fieldset className="builder-fields studio-curriculum" disabled={pending}>
      <div className="builder-fields" id="studio-metadata" tabIndex={-1}>
        <label>{text.slug}<input dir="ltr" translate="no" name="slug" spellCheck={false} autoComplete="off" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={document.slug}
          readOnly={visibility !== 'draft'} onChange={(event) => setDocument({ ...document, slug: event.target.value })} /></label>
        <label>{text.position}<input type="number" min="0" max="100000" value={document.position}
          onChange={(event) => setDocument({ ...document, position: Number(event.target.value) })} /></label>
        <label>{text.language}<select value={language} onChange={(event) => setLanguage(event.target.value === 'ar' ? 'ar' : 'en')}>
          <option value="ar" lang="ar">العربية</option><option value="en" lang="en">English</option>
        </select></label>
        <DocumentFields document={document} setDocument={setDocument} language={language} text={text} />
      </div>
      <CurriculumEditor modules={document.modules} language={language} locale={locale} text={text}
        selection={selection} onSelect={select} onChange={(modules) => setDocument({ ...document, modules })} />
      <section className="builder-fields" id="studio-quizzes" tabIndex={-1}>
        <h2>{text.quizzes}</h2>
        <QuizFields document={document} setDocument={setDocument} language={language} text={text} locale={locale} bank={bank} />
      </section>
      <div id="studio-guided-labs" tabIndex={-1}>
        <GuidedLabFields labs={document.guidedLabs ?? []} locale={locale} language={language}
          onChange={(guidedLabs) => setDocument({ ...document, guidedLabs })} />
      </div>
    </fieldset>
  </form>;
}
