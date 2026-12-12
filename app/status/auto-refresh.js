'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/* La page est rendue côté serveur ; ce composant la rafraîchit sans recharger
   l'onglet, au même rythme que les contrôles (60 s). */
export default function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => router.refresh(), 60000);
    return () => clearInterval(id);
  }, [router]);

  return null;
}
