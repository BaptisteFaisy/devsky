import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Formulaire de contact de la page d'accueil.
 * Envoie le message à l'équipe via Resend (RESEND_API_KEY) et le journalise.
 */
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    /* Champ piège invisible : un robot le remplit, on ignore sans rien dire. */
    if (String(body.site || '').trim()) return NextResponse.json({ ok: true });

    const email = String(body.email || '').trim().slice(0, 200);
    const message = String(body.message || '').trim().slice(0, 4000);
    if (!EMAIL_RE.test(email) || message.length < 3) {
      return NextResponse.json({ error: 'Indiquez votre e-mail et votre message.' }, { status: 400 });
    }

    const key = process.env.RESEND_API_KEY;
    const to = process.env.CONTACT_EMAIL || 'hello@devsky.io';
    const from = process.env.CONTACT_FROM || 'Devsky <contact@devsky.io>';

    console.log('[contact]', { email, caracteres: message.length });

    if (!key) {
      return NextResponse.json({ error: 'Le formulaire n\'est pas encore configuré. Écrivez-nous à hello@devsky.io.' }, { status: 503 });
    }

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `Contact site — ${email}`,
        text: `De : ${email}\n\n${message}`,
      }),
    });

    if (!r.ok) {
      console.error('[contact:resend]', r.status, (await r.text().catch(() => '')).slice(0, 300));
      return NextResponse.json({ error: 'Envoi impossible pour le moment.' }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[contact:erreur]', e.message);
    return NextResponse.json({ error: 'Envoi impossible pour le moment.' }, { status: 500 });
  }
}
