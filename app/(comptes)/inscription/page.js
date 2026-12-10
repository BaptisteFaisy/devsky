import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import InscriptionForm from './form.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* Déjà connecté (cookie de session valide) : pas de nouvelle inscription, direction le compte. */
export default async function Inscription({ searchParams }) {
  const params = await searchParams;
  const raw = params?.next;
  const next = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/compte';
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[inscription:session]', e.message);
  }
  if (user) redirect(next);
  return <InscriptionForm next={next} lang="en" />;
}
