'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Rafraîchit les données du serveur toutes les 10 s, onglet visible seulement. */
export default function AutoRefresh({ seconds = 10 }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
