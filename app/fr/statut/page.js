import StatusPage from '../../status/StatusPage.js';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: { absolute: 'État du système · Devsky' },
  description: 'État en direct de l’API Devsky, de la création de VM, du serveur R630 et du runner CI, mesuré chaque minute.',
};

export default function Page() {
  return <StatusPage lang="fr" />;
}
