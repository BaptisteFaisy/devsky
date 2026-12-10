import { NextResponse } from 'next/server';
import { langOf, m } from '../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Formulaire « Nous contacter ».
 * Le visiteur écrit sur le site ; le message est transmis par e-mail à l'équipe (via Resend),
 * sans que l'adresse de destination apparaisse sur la page.
 * Il est aussi toujours écrit dans les journaux Vercel, pour ne jamais être perdu.
 */
const DEFAULT_TO = ['gaiamelie@outlook.fr', 'baptiste.faisy@gmail.com'];

function recipients() {
  const v = process.env.CONTACT_TO;
  return v ? v.split(',').map((s) => s.trim()).filter(Boolean) : DEFAULT_TO;
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  // Champ piège invisible : un humain le laisse vide.
  if (body.site) return NextResponse.json({ ok: true });

  const lang = langOf(body.lang);
  const email = String(body.email || '').trim().slice(0, 200);
  const message = String(body.message || '').trim().slice(0, 5000);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: m(lang, 'invalidEmail') }, { status: 400 });
  if (message.length < 2) return NextResponse.json({ error: m(lang, 'emptyMessage') }, { status: 400 });

  console.log('[contact]', { email, message });

  const key = process.env.RESEND_API_KEY;
  if (key) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.CONTACT_FROM || 'Devsky <onboarding@resend.dev>',
          to: recipients(),
          reply_to: email,
          subject: `Message du site Devsky · ${email}`,
          text: `De : ${email}\n\n${message}`,
        }),
      });
      if (!r.ok) console.error('[contact:resend]', r.status, await r.text().catch(() => ''));
    } catch (e) {
      console.error('[contact:resend]', e);
    }
  } else {
    console.warn('[contact] RESEND_API_KEY absent : message seulement dans les journaux.');
  }
  return NextResponse.json({ ok: true });
}
