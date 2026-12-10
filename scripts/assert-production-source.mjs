/*
 * Une production ne doit venir que de `main`, après PR + runner + Mergify.
 * Un `vercel --prod` lancé depuis une branche de travail arrive ici avec
 * VERCEL_ENV=production et une référence différente de `main` : on refuse
 * le build avant Next, donc le déploiement ne peut pas prendre l'alias.
 */
const env = process.env.VERCEL_ENV;
const ref = process.env.VERCEL_GIT_COMMIT_REF;

if (env === 'production' && ref !== 'main') {
  console.error(
    `[build] production refusée : VERCEL_GIT_COMMIT_REF=${ref || 'absente'} (attendu : main).`,
  );
  console.error('[build] Passez par une PR, le runner auto-hébergé et Mergify.');
  process.exit(1);
}
