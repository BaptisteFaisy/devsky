import { headers } from 'next/headers';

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
        {children}
      </body>
    </html>
  );
}
