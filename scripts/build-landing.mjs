// Construit public/landing.html à partir de la maquette validée :
// - ajoute l'en-tête HTML complet,
// - retire la barre des propositions et la vue « Logos »,
// - branche le vrai paiement Solana Pay (/api/checkout).
import fs from 'node:fs';

const [src, out] = process.argv.slice(2);
let h = fs.readFileSync(src, 'utf8');

function cut(a, b) {
  const i = h.indexOf(a);
  const j = h.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('Repère introuvable : ' + a);
  h = h.slice(0, i) + h.slice(j);
}
function rep(a, b) {
  if (!h.includes(a)) throw new Error('Texte introuvable : ' + a.slice(0, 60));
  h = h.replace(a, b);
}

cut('<!-- =============================== VUE LOGOS', '<!-- modale connexion -->');
rep('<!-- modale connexion -->', '<div hidden><select id="blueSel"></select><select id="fontSel"></select><select id="wfSel"><option>Fredoka</option></select><button id="vmSim" type="button"></button><div id="viewGrp"></div></div>\n<!-- modale connexion -->');
rep('<meta name="claude:viewport-fit-sides" content="cover">', '');
rep('<title>Devsky — Propositions</title>', '<title>Devsky · VPS pour agents IA</title>');

rep(
  "document.getElementById('payForm').addEventListener('submit',function(e){e.preventDefault();document.getElementById('payMsg').hidden=false});",
  `var payPoll=0;
document.getElementById('payForm').addEventListener('submit',async function(e){e.preventDefault();
  var msg=document.getElementById('payMsg'),btn=this.querySelector('button[type=submit]');msg.hidden=false;msg.textContent='…';btn.disabled=true;clearInterval(payPoll);
  try{var r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hours:ord.h,currency:ord.c,email:document.getElementById('email').value})});
    var d=await r.json();if(!r.ok)throw new Error(d.error||'Erreur');
    var q=document.querySelector('.qr');q.style.background='#fff url('+d.qr+') center/contain no-repeat';q.innerHTML='';
    document.getElementById('solUrl').innerHTML='<a href="'+d.url+'">'+d.url+'</a>';
    document.getElementById('sumTot').textContent=d.amount+' '+d.currency;
    msg.textContent=t('pay_wait');
    if(/Android|iPhone|iPad/i.test(navigator.userAgent))location.href=d.url;
    var tries=0;payPoll=setInterval(async function(){if(++tries>225){clearInterval(payPoll);return}
      try{var s=await fetch('/api/checkout/status?order='+encodeURIComponent(d.order));var j=await s.json();
        if(j.paid){clearInterval(payPoll);msg.textContent=t('pay_ok')}else if(j.error){msg.textContent=j.error}}catch(err){}},4000);
  }catch(err){msg.textContent=err.message}finally{btn.disabled=false}});`
);
rep("var T={", "var T={");
h = h.replace(/(fr:\{nav_offer)/, 'fr:{pay_wait:"En attente du paiement… Validez la transaction dans Phantom.",pay_ok:"Paiement reçu. Vos accès arrivent par e-mail.",nav_offer')
     .replace(/(en:\{nav_offer)/, 'en:{pay_wait:"Waiting for payment… Approve the transaction in Phantom.",pay_ok:"Payment received. Your access details are on their way by email.",nav_offer')
     .replace(/(es:\{nav_offer)/, 'es:{pay_wait:"Esperando el pago… Confirma la transacción en Phantom.",pay_ok:"Pago recibido. Tus accesos llegan por correo.",nav_offer')
     .replace(/(de:\{nav_offer)/, 'de:{pay_wait:"Warte auf Zahlung… Bestätigen Sie die Transaktion in Phantom.",pay_ok:"Zahlung erhalten. Ihre Zugangsdaten kommen per E-Mail.",nav_offer')
     .replace(/(it:\{nav_offer)/, 'it:{pay_wait:"In attesa del pagamento… Conferma la transazione in Phantom.",pay_ok:"Pagamento ricevuto. I tuoi accessi arrivano via e-mail.",nav_offer');

const head = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Devsky : le VPS le moins cher pour faire tourner vos agents IA. 30 vCPU à Paris pour 0,02 $ de l'heure.">
<style>body{margin:0;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style></head><body>
`;
fs.writeFileSync(out, head + h + '\n</body></html>\n');
console.log('landing.html écrit :', out, Math.round((head.length + h.length) / 1024), 'Ko');
