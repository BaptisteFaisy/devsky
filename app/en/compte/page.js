import { CompteView } from '../../(comptes)/compte/page.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Account' };

/* English client area: same server logic as /compte, English labels and redirects. */
export default async function EnCompte({ searchParams }) {
  return <CompteView lang="en" searchParams={searchParams} />;
}
