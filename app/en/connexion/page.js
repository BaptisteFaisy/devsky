import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import ConnexionForm from '../../(comptes)/connexion/form.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Log in' };

/* English login: already signed in (valid session cookie) -> straight to the account. */
export default async function EnConnexion({ searchParams }) {
  const params = await searchParams;
  const raw = params?.next;
  const next = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/en/compte';
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[connexion:session]', e.message);
  }
  if (user) redirect(next);
  return <ConnexionForm next={next} lang="en" />;
}
