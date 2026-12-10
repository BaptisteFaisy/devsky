'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function Logout({ lang = 'fr' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push(lang === 'en' ? '/en' : '/');
      router.refresh();
    }
  }

  return (
    <button className="pill" type="button" onClick={logout} disabled={busy}>
      <span className="dot">X</span>
      {busy ? (lang === 'en' ? 'Logging out…' : 'Déconnexion…') : lang === 'en' ? 'Log out' : 'Se déconnecter'}
    </button>
  );
}
