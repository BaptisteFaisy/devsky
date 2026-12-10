import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import ConnexionForm from '../../(comptes)/connexion/form.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Connexion' };

/* Connexion française : déjà connecté -> directement au compte français. */
export default async function FrConnexion({ searchParams }) {
  const params = await searchParams;
  const raw = params?.next;
  const next = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/fr/compte';
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[connexion:session]', e.message);
  }
  if (user) redirect(next);
  return <ConnexionForm next={next} lang="fr" />;
}
