import DocPage from './doc-page.js';
import { findPage } from './content/index.js';

export const metadata = {
  title: 'Documentation Devsky',
  description: 'Devsky en une commande : installer la CLI, démarrer une VM Debian ou Alpine, se connecter et facturer.',
};

export default function DocsHome() {
  /* Boat sert le Quickstart à la racine de sa documentation : même choix ici. */
  return <DocPage page={findPage('quickstart')} />;
}
