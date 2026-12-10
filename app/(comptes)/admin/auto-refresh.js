'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Rafraîchit les données du serveur toutes les 10 s, onglet visible seulement. */
export default function AutoRefresh({ seconds = 10, times = 0 }) {
  const router = useRouter();
  useEffect(() => {
    let count = 0;
    const id = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (times > 0 && ++count >= times) clearInterval(id);
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, times]);
  return null;
}
