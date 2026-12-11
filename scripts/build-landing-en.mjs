// Génère public/landing-en.html depuis public/landing.html : mêmes HTML/CSS/JS,
// seuls les textes visibles et le format des nombres (en-US) changent.
// Chaque règle [source, traduction, nombre d'occurrences attendues] est vérifiée :
// si un texte français a changé dans landing.html, ce script échoue au lieu de
// produire une page anglaise périmée. Relancer après toute retouche de landing.html.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAIRS = [
  [
    "<html lang=\"fr\">",
    "<html lang=\"en\">",
    1
  ],
  [
    "<title>Devsky · VPS pour agents IA</title>",
    "<title>Devsky · VPS for AI agents</title>",
    1
  ],
  [
    "<meta name=\"description\" content=\"Des VPS à Paris pour faire tourner vos agents IA, à 0,02 $ de l'heure. git, Codex, Claude Code, OpenCode et Pi préinstallés.\">",
    "<meta name=\"description\" content=\"VPS servers in Paris to run your AI agents, from $0.02/hour. git, Codex, Claude Code, OpenCode and Pi preinstalled.\">",
    1
  ],
  [
    "<meta property=\"og:title\" content=\"Devsky · Lancez une flotte, pas une facture.\">",
    "<meta property=\"og:title\" content=\"Devsky · Launch a fleet, not a bill.\">\n<meta property=\"og:locale\" content=\"en_US\">",
    1
  ],
  [
    "/* Cinq planches épurées : beaucoup de blanc, une seule image (le nuage), une seule couleur d'accent utilisée avec parcimonie. */",
    "/* Five stripped-down boards: plenty of white space, a single image (the cloud), a single accent colour used sparingly. */",
    1
  ],
  [
    "/* onglets discrets */",
    "/* discrete tabs */",
    1
  ],
  [
    "/* ===== base commune ===== */",
    "/* ===== common base ===== */",
    1
  ],
  [
    "/* boutons : même forme partout (pastille ronde + libellé) */",
    "/* buttons: same shape everywhere (round icon + label) */",
    1
  ],
  [
    "/* sections communes : libellé + contenu */",
    "/* common sections: label + content */",
    1
  ],
  [
    "/* ===== 2 · HORIZON : le nuage se lève sous la page ===== */",
    "/* ===== 2 · HORIZON: the cloud rises under the page ===== */",
    1
  ],
  [
    "/* ===== 3 · LE PRIX : un chiffre, un nuage ===== */",
    "/* ===== 3 · THE PRICE: one figure, one cloud ===== */",
    1
  ],
  [
    "/* ===== 4 · FENÊTRE : une carte, le nuage posé dessus ===== */",
    "/* ===== 4 · WINDOW: a card with the cloud on top ===== */",
    1
  ],
  [
    "/* ===== 5 · DIPTYQUE : texte à gauche, nuage à droite ===== */",
    "/* ===== 5 · DIPTYCH: text on the left, cloud on the right ===== */",
    1
  ],
  [
    "/* ===== parcours ===== */",
    "/* ===== checkout flow ===== */",
    1
  ],
  [
    "aria-label=\"Planches\"",
    "aria-label=\"Designs\"",
    1
  ],
  [
    "/* bandeau promo noir : appel à l'action « créez un compte », compte à rebours jusqu'au 18 à minuit */",
    "/* black promo bar: \"create an account\" call to action, countdown to the 18th at midnight */",
    1
  ],
  [
    "<a class=\"promo\" id=\"promo\" data-day=\"j\" href=\"/fr/inscription\" data-start>",
    "<a class=\"promo\" id=\"promo\" data-day=\"d\" href=\"/inscription\" data-start>",
    1
  ],
  [
    "<span class=\"promo-lab\">Offre</span>",
    "<span class=\"promo-lab\">Offer</span>",
    1
  ],
  [
    "Utilisez nos serveurs gratuitement",
    "Use our servers for free",
    1
  ],
  [
    "<span>03</span>Le prix",
    "<span>03</span>The price",
    1
  ],
  [
    "<span>04</span>Fenêtre",
    "<span>04</span>Window",
    1
  ],
  [
    "<span>05</span>Diptyque",
    "<span>05</span>Diptych",
    1
  ],
  [
    "<h1 class=\"h1\">Lancez une flotte, pas une facture.</h1>",
    "<h1 class=\"h1\">Launch a fleet, not a bill.</h1>",
    1
  ],
  [
    "<p class=\"sub\">Des VPS à Paris pour faire tourner vos agents IA. 0,02 $ de l'heure.</p>",
    "<p class=\"sub\">VPS servers in Paris to run your AI agents. From $0.02/hour.</p>",
    1
  ],
  [
    "Commencer avec 0,02 $",
    "Start with $0.02",
    3
  ],
  [
    "VMs actives en ce moment",
    "VMs running right now",
    1
  ],
  [
    "<a href=\"#\" data-to=\"prix\">Prix</a>",
    "<a href=\"#\" data-to=\"prix\">Pricing</a>",
    1
  ],
  [
    "<a href=\"#\" data-to=\"comparatif\">Comparatif</a>",
    "<a href=\"#\" data-to=\"comparatif\">Comparison</a>",
    1
  ],
  [
    "<a href=\"#\" data-to=\"technique\">Technique</a>",
    "<a href=\"#\" data-to=\"technique\">Tech</a>",
    1
  ],
  [
    "<a href=\"/fr/ressources\">Ressources</a>",
    "<a href=\"/ressources\">Resources</a>",
    1
  ],
  [
    "href=\"/\" hreflang=\"en\" aria-label=\"English version\"",
    "href=\"/fr\" hreflang=\"fr\" aria-label=\"Version française\"",
    1
  ],
  [
    "</svg>EN</a>",
    "</svg>FR</a>",
    1
  ],
  [
    "<span class=\"ic\">USER</span>Se connecter</button>",
    "<span class=\"ic\">USER</span>Log in</button>",
    1
  ],
  [
    "01<b>L\\'offre</b>",
    "01<b>The plan</b>",
    1
  ],
  [
    "<h2>Une machine. Un prix.</h2>",
    "<h2>One machine. One price.</h2>",
    1
  ],
  [
    "<div class=\"big\">0,02 $<small>/ heure</small></div>",
    "<div class=\"big\">$0.02<small>/ hour</small></div>",
    1
  ],
  [
    "<b>30 · 2,3 → 3,6 GHz</b>",
    "<b>30 · 2.3 → 3.6 GHz</b>",
    1
  ],
  [
    "<span>Mémoire</span><b>15 Go DDR4</b>",
    "<span>Memory</span><b>15 GB DDR4</b>",
    1
  ],
  [
    "<span>Disque</span><b>200 Go SSD</b>",
    "<span>Disk</span><b>200 GB SSD</b>",
    1
  ],
  [
    "<span>Réseau</span><b>Paris · 9 ms</b>",
    "<span>Network</span><b>Paris · 9 ms</b>",
    1
  ],
  [
    "<span>Préinstallé</span>",
    "<span>Preinstalled</span>",
    1
  ],
  [
    "<span>Interface</span><b>Aucune · terminal et SSH</b>",
    "<span>Interface</span><b>None · terminal and SSH</b>",
    1
  ],
  [
    "<span class=\"from\">À partir de <b>0,02 $</b>, soit une heure.</span>",
    "<span class=\"from\">From <b>$0.02</b>, for one hour.</span>",
    1
  ],
  [
    "02<b>Comparatif</b>",
    "02<b>Comparison</b>",
    1
  ],
  [
    "<h2>Plus d\\'agents pour moins cher.</h2>",
    "<h2>More agents for less.</h2>",
    1
  ],
  [
    "Claude Code · 300 Mo",
    "Claude Code · 300 MB",
    1
  ],
  [
    "ZeroClaw · 5 Mo",
    "ZeroClaw · 5 MB",
    1
  ],
  [
    "aria-label=\"vCPU par agent\"",
    "aria-label=\"vCPU per agent\"",
    1
  ],
  [
    ">0,5 vCPU<",
    ">0.5 vCPU<",
    1
  ],
  [
    "<th>Fournisseur</th><th>Prix / heure</th><th>Agents / machine</th><th>Par agent / mois</th>",
    "<th>Provider</th><th>Price / hour</th><th>Agents / machine</th><th>Per agent / month</th>",
    1
  ],
  [
    "03<b>Technique</b>",
    "03<b>Tech</b>",
    1
  ],
  [
    "<div><h2>Une VM par agent. Rien d\\'autre à gérer.</h2>",
    "<div><h2>One VM per agent. Nothing else to manage.</h2>",
    1
  ],
  [
    "<h3>Commandes essentielles</h3>",
    "<h3>Essential commands</h3>",
    1
  ],
  [
    "aria-label=\"Système\" data-os",
    "aria-label=\"System\" data-os",
    1
  ],
  [
    "<p>La CLI est un script POSIX : sous Windows, elle tourne dans WSL 2. Lancez la première commande pour installer Ubuntu, ouvrez son terminal, puis exécutez les suivantes.</p>",
    "<p>The CLI is a POSIX script: on Windows it runs inside WSL 2. Run the first command to install Ubuntu, open its terminal, then run the rest.</p>",
    1
  ],
  [
    "<h2>Une question ? Écrivez-nous.</h2>",
    "<h2>A question? Write to us.</h2>",
    1
  ],
  [
    "placeholder=\"Votre e-mail\" aria-label=\"Votre e-mail\"",
    "placeholder=\"Your email\" aria-label=\"Your email\"",
    1
  ],
  [
    "placeholder=\"Votre message\" aria-label=\"Votre message\"",
    "placeholder=\"Your message\" aria-label=\"Your message\"",
    1
  ],
  [
    "<span class=\"ic\">GO</span>Envoyer</button>",
    "<span class=\"ic\">GO</span>Send</button>",
    1
  ],
  [
    ">Mentions légales</a>",
    ">Legal notice</a>",
    1
  ],
  [
    ">Confidentialité</a>",
    ">Privacy</a>",
    1
  ],
  [
    ">Statut</a>",
    ">Status</a>",
    1
  ],
  [
    "/* VMs actives : nouvelle valeur après 4 à 20 minutes */",
    "/* Active VMs: new value every 4 to 20 minutes */",
    1
  ],
  [
    "/* comparatif */",
    "/* comparison */",
    1
  ],
  [
    "function fr(v,d){return new Intl.NumberFormat('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v)}",
    "function num(v,d){return new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v)}",
    1
  ],
  [
    "function usd(v){return fr(v,v<1?3:2)+' $'}",
    "function usd(v){return '$'+num(v,v<1?3:2)}",
    1
  ],
  [
    "(r.p[4]?'30 vCPU · 15 Go':'4 vCPU · 8 Go')",
    "(r.p[4]?'30 vCPU · 15 GB':'4 vCPU · 8 GB')",
    1
  ],
  [
    "<td>'+fr(r.p[1],3)+' $</td>",
    "<td>$'+num(r.p[1],3)+'</td>",
    1
  ],
  [
    "<td>'+fr(r.per,0)+'</td>",
    "<td>'+num(r.per,0)+'</td>",
    1
  ],
  [
    "function money(v){return fr(v,2)+' $'}",
    "function money(v){return '$'+num(v,2)}",
    1
  ],
  [
    "Math.round(h/24)+' j'}",
    "Math.round(h/24)+' d'}",
    1
  ],
  [
    "/* contact : envoi au site, transmis par e-mail à l'équipe */",
    "/* contact: sent to the site, forwarded by email to the team */",
    1
  ],
  [
    "'Indiquez votre e-mail et votre message.'",
    "'Please enter your email and your message.'",
    1
  ],
  [
    "ok.textContent='Envoi…';",
    "ok.textContent='Sending…';",
    1
  ],
  [
    "body:JSON.stringify({email:em,message:ms,site:hp?hp.value:''})",
    "body:JSON.stringify({email:em,message:ms,site:hp?hp.value:'',lang:'en'})",
    1
  ],
  [
    "'Envoi impossible pour le moment.'",
    "'Could not send right now.'",
    1
  ],
  [
    "ok.textContent='Message envoyé. On vous répond très vite.';",
    "ok.textContent='Message sent. We will reply very soon.';",
    1
  ],
  [
    "/* parcours (site en ligne) : e-mail, puis dépôt en crypto ; carte et espace client bientôt */",
    "/* checkout flow (live site): email, then crypto top-up; card and client area coming soon */",
    1
  ],
  [
    "aria-label=\"Retour\"",
    "aria-label=\"Back\"",
    1
  ],
  [
    "aria-label=\"Fermer\"",
    "aria-label=\"Close\"",
    -1
  ],
  [
    "'<span class=\"hint\">Déposer <b>'+money(F.a)+'</b> · '+dur(F.a)+' de VPS</span>'",
    "'<span class=\"hint\">Add <b>'+money(F.a)+'</b> · '+dur(F.a)+' of VPS</span>'",
    1
  ],
  [
    "<h2>Connexion</h2><p class=\"small\">Les espaces client ouvrent très bientôt. En attendant, écrivez-nous depuis le formulaire de contact.</p>",
    "<h2>Log in</h2><p class=\"small\">Client areas open very soon. In the meantime, write to us using the contact form.</p>",
    1
  ],
  [
    "<h2>Votre e-mail</h2>",
    "<h2>Your email</h2>",
    1
  ],
  [
    "placeholder=\"vous@exemple.com\" aria-label=\"Votre e-mail\"",
    "placeholder=\"you@example.com\" aria-label=\"Your email\"",
    1
  ],
  [
    "nx('Continuer',can())",
    "nx('Continue',can())",
    1
  ],
  [
    "Déjà un compte ? <button type=\"button\" data-swap>Se connecter</button>",
    "Already have an account? <button type=\"button\" data-swap>Log in</button>",
    1
  ],
  [
    "<h2>Ajoutez du crédit</h2>",
    "<h2>Add credit</h2>",
    1
  ],
  [
    "[[.02,'1 h'],[1,'50 h'],[10,'21 j'],[30,'63 j']]",
    "[[.02,'1 h'],[1,'50 h'],[10,'21 d'],[30,'63 d']]",
    1
  ],
  [
    "placeholder=\"Autre montant, en $\" aria-label=\"Autre montant\"",
    "placeholder=\"Other amount, in $\" aria-label=\"Other amount\"",
    1
  ],
  [
    "<small>Phantom · dès 0,02 $</small>",
    "<small>Phantom · from $0.02</small>",
    1
  ],
  [
    "<small>Phantom · au cours du jour</small>",
    "<small>Phantom · current rate</small>",
    1
  ],
  [
    "<p class=\"small\">Carte bancaire : bientôt disponible.</p>",
    "<p class=\"small\">Bank card: coming soon.</p>",
    1
  ],
  [
    "nx('Déposer',can())",
    "nx('Add',can())",
    1
  ],
  [
    "<h2>Payez avec Phantom</h2>",
    "<h2>Pay with Phantom</h2>",
    1
  ],
  [
    "alt=\"QR code de paiement Solana Pay\"",
    "alt=\"Solana Pay payment QR code\"",
    1
  ],
  [
    ">ouvrez Phantom</a>. Montant :",
    ">open Phantom</a>. Amount:",
    1
  ],
  [
    "Scannez avec Phantom, ou ",
    "Scan with Phantom, or ",
    1
  ],
  [
    "<span class=\"hint\" id=\"pst\">En attente du paiement…</span>",
    "<span class=\"hint\" id=\"pst\">Waiting for payment…</span>",
    1
  ],
  [
    "<h2>Paiement reçu.</h2>",
    "<h2>Payment received.</h2>",
    1
  ],
  [
    "Crédit : '+money(F.a)+', soit '+dur(F.a)+' de VPS. On vous écrit à '+esc(F.e)+' pour vos accès.",
    "Credit: '+money(F.a)+', i.e. '+dur(F.a)+' of VPS. We will email '+esc(F.e)+' with your access details.",
    1
  ],
  [
    "body:JSON.stringify({usd:F.a,currency:F.cur,email:F.e})",
    "body:JSON.stringify({usd:F.a,currency:F.cur,email:F.e,lang:'en'})",
    1
  ],
  [
    "'Paiement indisponible pour le moment.'",
    "'Payment unavailable right now.'",
    1
  ],
  [
    "fetch('/api/checkout/status?order='+encodeURIComponent(d.order))",
    "fetch('/api/checkout/status?order='+encodeURIComponent(d.order)+'&lang=en')",
    1
  ],
  [
    "/* session : cookie de connexion encore valide → le bandeau propose le compte (e-mail affiché), pas une nouvelle connexion */",
    "/* session: login cookie still valid -> the header offers the account (email shown), not a new login */",
    1
  ],
  [
    "location.href=sessionEmail?'/fr/compte':'/fr/inscription'",
    "location.href=sessionEmail?'/compte':'/inscription'",
    1
  ],
  [
    "location.href=sessionEmail?'/fr/compte':'/fr/connexion'",
    "location.href=sessionEmail?'/compte':'/connexion'",
    1
  ],
  [
    "Un runner CI 4 vCPU, à 0,01 $ de l\\'heure.",
    "A 4-vCPU CI runner, at $0.01 an hour.",
    1
  ],
  [
    "0,01 $<small>/ heure</small>",
    "$0.01<small>/ hour</small>",
    1
  ],
  [
    "<span>vCPU</span><b>4 cœurs physiques</b>",
    "<span>vCPU</span><b>4 physical cores</b>",
    1
  ],
  [
    "218,9 s · runnersbench v6",
    "218.9 s · runnersbench v6",
    1
  ],
  [
    "<span>Coût par job</span><b>0,00061 $</b>",
    "<span>Cost per job</span><b>$0.00061</b>",
    1
  ],
  [
    "<span>Classement $/job</span><b>1er à ce prix</b>",
    "<span>$/job rank</span><b>1st at this price</b>",
    1
  ],
  [
    "Mesuré sur le R630, quatre cœurs physiques.",
    "Measured on the R630, four physical cores.",
    1
  ],
  [
    ">Runner CI</div>",
    ">CI runner</div>",
    1
  ],
  [
    "Nous contacter</a>",
    "Contact us</a>",
    1
  ]
];

let h = fs.readFileSync(path.join(root, 'public/landing.html'), 'utf8');
const errors = [];
for (const [oldText, newText, expected] of PAIRS) {
  const n = h.split(oldText).length - 1;
  if (expected >= 0 && n !== expected) errors.push(`COUNT ${n} != ${expected}: ${JSON.stringify(oldText.slice(0, 90))}`);
  if (expected < 0 && n < 1) errors.push(`MISSING: ${JSON.stringify(oldText.slice(0, 90))}`);
  h = h.split(oldText).join(newText);
}
if (errors.length) {
  console.error('Règles non appliquées (landing.html a changé ?) :\n' + errors.join('\n'));
  process.exit(1);
}
fs.writeFileSync(path.join(root, 'public/landing-en.html'), h);
console.log('landing-en.html écrit :', Math.round(h.length / 1024), 'Ko,', PAIRS.length, 'règles');
