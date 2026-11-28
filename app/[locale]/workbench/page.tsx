import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentPrincipal } from '@/features/identity/session';
import { learningCopy } from '@/features/learning/copy';
import { simulationCopy } from '@/features/simulation/copy';
import { isLocale } from '@/i18n/locales';
import { PortPublishing } from '../../_components/port-publishing';

export default async function Workbench({ params }: PageProps<'/[locale]/workbench'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const principal = await currentPrincipal();
  if (!principal) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/workbench`)}`);
  const text = learningCopy(locale);

  return <section className="page-copy workbench">
    <h1>{simulationCopy(locale).workbench}</h1>
    {principal.role === 'STUDENT' ? <>
      <Link href={`/${locale}/learning`}>{text.learning}</Link>
      <PortPublishing locale={locale} heading="h2" />
    </> : <p>{text.denied}</p>}
  </section>;
}
