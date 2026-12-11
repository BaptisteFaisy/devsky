import { headers } from 'next/headers';
import { JsonLd, graph, organization, website } from '../lib/jsonld.js';

/* Pas d'indexation tant que le domaine personnalisé n'est pas connecté.
   Retirer robots quand il le sera. */
export const metadata = {
  title: 'Devsky',
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }) {
  const requestHeaders = await headers();
  const lang = requestHeaders.get('x-devsky-lang') === 'fr' ? 'fr' : 'en';
  return (
    <html lang={lang}>
      <body>
        {/* Chaque page du site déclare au moins l'organisation et le site ;
            les pages ajoutent ensuite leur propre objet (voir README). */}
        <JsonLd data={graph(organization(), website(lang))} />
        {children}
      </body>
    </html>
  );
}
