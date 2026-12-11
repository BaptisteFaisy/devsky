export const metadata = {
  title: 'Blog Devsky',
  description: 'Les articles Devsky : agents IA, VPS et automatisation.',
};

/* Le blog a sa propre page (/fr/blog) ; aucun extrait n'apparaît sur la page d'accueil. */
export default function Blog() {
  return (
    <article style={{ maxWidth: 680, margin: '72px auto', padding: '0 20px' }}>
      <h1 style={{ fontFamily: 'Fredoka, system-ui, sans-serif', fontSize: 34, fontWeight: 600, margin: 0 }}>
        Blog
      </h1>
      <p style={{ marginTop: 12, color: '#5B6577', lineHeight: 1.6 }}>
        Les articles arrivent bientôt.
      </p>
    </article>
  );
}
