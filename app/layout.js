import { headers } from 'next/headers';
import { Analytics } from '@vercel/analytics/next';

export const metadata = { title: 'Devsky' };

export default async function RootLayout({ children }) {
  const requestHeaders = await headers();
  const lang = requestHeaders.get('x-devsky-lang') === 'fr' ? 'fr' : 'en';
  return (
    <html lang={lang}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
