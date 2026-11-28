import type { Locale } from '../../i18n/locales';

const en = {
  learning: 'My learning', enroll: 'Enroll', signInToEnroll: 'Sign in to enroll', empty: 'You have no enrollments yet.',
  denied: 'This learning area is restricted to Students.', unavailable: 'This course or translation is unavailable.',
  error: 'Could not save. Check your answers or try again.', completed: 'Completed lessons', progress: 'Course progress',
  complete: 'Mark lesson complete', done: 'Lesson completed', addBookmark: 'Bookmark lesson', removeBookmark: 'Remove bookmark',
  bookmarks: 'Bookmarked lessons', quizzes: 'Quizzes', submit: 'Submit answers',
  syllabus: 'Syllabus', syllabusModules: 'Modules', syllabusLessons: 'Lessons',
  outline: 'Course outline', jumpToLesson: 'Skip to current lesson', codeExample: 'Code example',
  grades: 'Grade history', score: 'Score', noGrades: 'No graded attempts yet.', pending: 'Saving…',
  enrollment: 'Enrolled course', previousLesson: 'Previous lesson', nextLesson: 'Next lesson',
  activities: 'Course activities', reading: 'Reading', labWorkspace: 'Guided Labs', courseLanguages: 'Available languages',
  unsupportedBlock: 'This part of the lesson is unavailable.',
  publicationRevision: (revision: number) => `Current catalog revision ${revision}`,
  enrollmentRevision: (revision: number) => `Your enrollment uses revision ${revision}.`,
  enrollmentLanguageUnavailable: 'Your enrolled revision is unavailable in this language.',
  selectedLesson: 'Selected lesson',
  studioLessonLinks: 'Lesson links open the current draft in Studio preview.',
  lessonOutsideEnrollment: 'This lesson is unavailable in your enrolled revision. You can continue with the lessons below.',
  continueCourse: 'Continue learning', continueArabic: 'Continue in Arabic', continueEnglish: 'Continue in English',
};
const ar: typeof en = {
  learning: 'تعلّمي', enroll: 'التسجيل في الدورة', signInToEnroll: 'سجّل الدخول للتسجيل في الدورة', empty: 'لم تسجّل في أي دورة بعد.',
  denied: 'هذه المساحة التعليمية مخصّصة للطلاب.', unavailable: 'هذه الدورة أو ترجمتها غير متاحة.',
  error: 'تعذّر الحفظ. راجع الإجابات أو أعد المحاولة.', completed: 'الدروس المكتملة', progress: 'التقدّم في الدورة',
  complete: 'إكمال الدرس', done: 'تم إكمال الدرس', addBookmark: 'حفظ الدرس', removeBookmark: 'إزالة الدرس من المحفوظات',
  bookmarks: 'الدروس المحفوظة', quizzes: 'الاختبارات', submit: 'إرسال الإجابات',
  syllabus: 'محتوى الدورة', syllabusModules: 'الوحدات', syllabusLessons: 'الدروس',
  outline: 'مخطّط الدورة', jumpToLesson: 'انتقل إلى الدرس الحالي', codeExample: 'مثال برمجي',
  grades: 'سجل الدرجات', score: 'الدرجة', noGrades: 'لا توجد محاولات مصحّحة بعد.', pending: 'جارٍ الحفظ…',
  enrollment: 'الدورة المسجّلة', previousLesson: 'الدرس اللي قبله', nextLesson: 'الدرس اللي بعده',
  activities: 'أنشطة الدورة', reading: 'القراءة', labWorkspace: 'المعامل الموجّهة', courseLanguages: 'اللغات المتاحة',
  unsupportedBlock: 'الجزء ده من الدرس مش متاح.',
  publicationRevision: (revision: number) => `الإصدار الحالي في الدليل ${new Intl.NumberFormat('ar-EG').format(revision)}`,
  enrollmentRevision: (revision: number) => `إنت مسجّل على الإصدار ${new Intl.NumberFormat('ar-EG').format(revision)}.`,
  enrollmentLanguageUnavailable: 'الإصدار اللي إنت مسجّل فيه مش متاح باللغة دي.',
  selectedLesson: 'الدرس اللي اخترته',
  studioLessonLinks: 'روابط الدروس بتفتح معاينة المسودة الحالية في Studio.',
  lessonOutsideEnrollment: 'الدرس ده مش موجود في الإصدار اللي إنت مسجّل فيه. تقدر تكمّل من الدروس اللي تحت.',
  continueCourse: 'كمّل الدورة', continueArabic: 'كمّل بالعربي', continueEnglish: 'كمّل بالإنجليزي',
};

export function learningCopy(locale: Locale) { return locale === 'ar' ? ar : en; }
