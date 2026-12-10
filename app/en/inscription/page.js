import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import InscriptionForm from '../../(comptes)/inscription/form.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Sign up' };

/* English sign-up: already signed in (valid session cookie) -> straight to the account. */
export default async function EnInscription({ searchParams }) {
  const params = await searchParams;
  const raw = params?.next;
  const next = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/en/compte';
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[inscription:session]', e.message);
  }
  if (user) redirect(next);
  return <InscriptionForm next={next} lang="en" />;
}
