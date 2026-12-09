'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function Logout() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/');
      router.refresh();
    }
  }

  return (
    <button className="pill" type="button" onClick={logout} disabled={busy}>
      <span className="dot">X</span>
      {busy ? 'Déconnexion…' : 'Se déconnecter'}
    </button>
  );
}
