import { CompteView } from '../../(comptes)/compte/page.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Compte' };

/* Espace client français : même logique serveur que /compte, libellés et redirections en français. */
export default async function FrCompte({ searchParams }) {
  return <CompteView lang="fr" searchParams={searchParams} />;
}
