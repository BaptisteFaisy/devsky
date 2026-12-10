import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { PublicError, normalizeCardUsd } from '../../../../lib/payment.js';
import { stripe } from '../../../../lib/stripe.js';
import { langOf, m } from '../../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Recharge du crédit par carte bancaire.
 * Le compte vient du cookie de session : le corps ne porte que le montant.
 * Le solde n'est PAS crédité ici : seul le webhook le fait, une fois Stripe payé.
 */
export async function POST(req) {
  let lang = 'fr';
  try {
    const body = await req.json().catch(() => ({}));
    lang = langOf(body.lang);

    let user = null;
    try {
      user = await currentUser();
    } catch (e) {
      console.error('[carte:session]', e.message);
      return NextResponse.json({ error: m(lang, 'accountUnavailable') }, { status: 503 });
    }
    if (!user) return NextResponse.json({ error: m(lang, 'accountLoginRequired') }, { status: 401 });

    const client = stripe();
    if (!client) {
      console.error('[carte:config]', 'STRIPE_SECRET_KEY manquant');
      return NextResponse.json({ error: m(lang, 'cardUnavailable') }, { status: 503 });
    }

    /* Montant vérifié et borné ici, jamais repris tel quel du navigateur. */
    const usd = normalizeCardUsd(body.usd, lang);
    const origin = new URL(req.url).origin;
    const prefix = lang === 'en' ? '/en' : '';

    const session = await client.checkout.sessions.create({
      mode: 'payment',
      locale: lang === 'en' ? 'en' : 'fr',
      customer_email: user.email,
      client_reference_id: String(user.id),
      metadata: { userId: String(user.id), usd: usd.toFixed(2) },
      payment_intent_data: { metadata: { userId: String(user.id), usd: usd.toFixed(2) } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(usd * 100),
            product_data: {
              name: lang === 'en' ? `Devsky credit — $${usd.toFixed(2)}` : `Crédit Devsky — ${usd.toFixed(2)} $`,
            },
          },
        },
      ],
      success_url: `${origin}${prefix}/compte?paiement=succes`,
      cancel_url: `${origin}${prefix}/compte?paiement=annule`,
    });

    console.log('[carte:session]', { email: user.email, usd: usd.toFixed(2), session: session.id });
    return NextResponse.json({ url: session.url, usd: usd.toFixed(2) });
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[carte:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : m(lang, 'internalError') }, { status });
  }
}
