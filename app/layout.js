import { headers } from 'next/headers';

export const metadata = { title: 'Devsky' };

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
