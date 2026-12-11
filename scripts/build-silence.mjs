// Construit public/landing.html à partir de la planche « Silence » de la maquette épurée.
// - garde uniquement la planche 01, sans les onglets de proposition ;
// - remplace le rendu 3D par l'image pré-rendue /cloud.webp ;
// - branche le dépôt en crypto (Solana Pay, dès 0,02 $) et le formulaire de contact sur les API du site.
import fs from 'node:fs';

const [src, out] = process.argv.slice(2);
if (!fs.existsSync(src)) {
  console.error('Maquette source introuvable : ' + src);
  console.error('public/landing.html est maintenue directement ; npm run landing ne peut pas la régénérer.');
  process.exit(1);
}
let h = fs.readFileSync(src, 'utf8');

function cut(a, b, keepB = true, replacement = '') {
  const i = h.indexOf(a);
  const j = h.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error('Repère introuvable : ' + a.slice(0, 50));
  h = h.slice(0, i) + replacement + (keepB ? h.slice(j) : h.slice(j + b.length));
}
function rep(a, b) {
  if (!h.includes(a)) throw new Error('Texte introuvable : ' + a.slice(0, 60));
  h = h.replace(a, b);
}

// En-tête
rep('<title>Devsky — Épuré</title>', '<title>Devsky · VPS pour agents IA</title>');
rep('<meta name="claude:viewport-fit-sides" content="cover">',
  '<meta name="description" content="Des VPS à Paris pour faire tourner vos agents IA, à 0,02 $ de l\'heure. git, Codex, Claude Code, OpenCode et Pi préinstallés.">\n<link rel="icon" type="image/png" href="/favicon.png">\n<meta property="og:title" content="Devsky · Lancez une flotte, pas une facture.">\n<meta property="og:image" content="/cloud.png">');
rep('/* onglets discrets */', '.tabs{display:none!important}\n/* onglets discrets */');

// Seulement la planche 01
cut('<div class="b b2"', '<button class="pill go fab"');
rep('<span class="note">Une seule image : le nuage.</span>', '');

// Nuage : image pré-rendue
cut('/* le nuage (même rendu 3D que le logo) */', 'var sv=1;', true,
  "var LOGO='/cloud.webp';document.querySelectorAll('[data-logo]').forEach(function(i){i.src=LOGO;i.decoding='async'});\n");
rep('show(sv>=1&&sv<=5?sv:1);', 'show(1);');

// Contact : vrai envoi
cut('/* contact */', '/* parcours', true, `/* contact : envoi au site, transmis par e-mail à l'équipe */
document.addEventListener('submit',async function(e){var f=e.target.closest('[data-contact]');if(!f)return;e.preventDefault();var em=f.querySelector('input[type=email]').value.trim(),ms=f.querySelector('textarea').value.trim(),hp=f.querySelector('[name=site]'),ok=f.querySelector('.ok'),btn=f.querySelector('button[type=submit]');ok.hidden=false;
  if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)||!ms){ok.style.color='#B4441A';ok.textContent='Indiquez votre e-mail et votre message.';return}
  btn.disabled=true;ok.style.color='';ok.textContent='Envoi…';
  try{var r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:em,message:ms,site:hp?hp.value:''})});var d=await r.json().catch(function(){return {}});if(!r.ok)throw new Error(d.error||'Envoi impossible pour le moment.');
    ok.textContent='Message envoyé. On vous répond très vite.';f.querySelector('textarea').value=''}catch(err){ok.style.color='#B4441A';ok.textContent=err.message}finally{btn.disabled=false}});

`);
rep('<input class="field" type="email" autocomplete="email" placeholder="Votre e-mail" aria-label="Votre e-mail">',
  '<input type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
  '<input class="field" type="email" autocomplete="email" placeholder="Votre e-mail" aria-label="Votre e-mail">');

// Parcours : e-mail, puis dépôt en crypto (vrai paiement). Comptes et carte : bientôt.
cut('/* parcours', 'var LOGO=', true, `/* parcours (site en ligne) : e-mail, puis dépôt en crypto ; carte et espace client bientôt */
var flow=document.getElementById('flow'),fc=document.getElementById('fcard'),F,last=null,poll=0;
var okMail=function(v){return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)};
function money(v){return fr(v,2)+' $'}function dur(a){var h=a/.02;return h<48?Math.round(h)+' h':Math.round(h/24)+' j'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function top(back,n,c){return '<div class="ftop">'+(back?'<button type="button" class="back" data-back aria-label="Retour">BACK</button>':'<span class="brand" style="font-size:17px"><img alt="" src="'+LOGO+'" style="width:26px;height:26px">devsky</span>')+'<div class="fdots">'+Array.from({length:n},function(_,i){return '<i class="'+(i<c?'on':'')+'"></i>'}).join('')+'</div><button type="button" class="fx" data-close aria-label="Fermer">X</button></div>'}
function nx(label,ok){return '<button class="next" type="submit" aria-label="'+label+'"'+(ok?'':' disabled')+'>GO</button>'}
function can(){if(F.s===1)return okMail(F.e);if(F.s===2)return F.a>=.02&&F.a<=1000&&!F.busy;return true}
function hint(){return F.err?'<span class="hint warn">'+esc(F.err)+'</span>':'<span class="hint">Déposer <b>'+money(F.a)+'</b> · '+dur(F.a)+' de VPS</span>'}
function render(){var h='';
  if(F.mode==='login'){h=top(0,1,1)+'<h2>Connexion</h2><p class="small">Les espaces client ouvrent très bientôt. En attendant, écrivez-nous depuis le formulaire de contact.</p><div class="fend"><span class="hint"></span><button class="next" type="button" data-close aria-label="Fermer">GO</button></div>'}
  else{
    if(F.s===1)h=top(0,3,1)+'<h2>Votre e-mail</h2><div class="fline"><input class="field" id="fe" type="email" autocomplete="email" inputmode="email" placeholder="vous@exemple.com" aria-label="Votre e-mail" value="'+esc(F.e)+'">'+nx('Continuer',can())+'</div><p class="small">Déjà un compte ? <button type="button" data-swap>Se connecter</button></p>';
    if(F.s===2)h=top(1,3,2)+'<h2>Ajoutez du crédit</h2><div class="amts">'+[[.02,'1 h'],[1,'50 h'],[10,'21 j'],[30,'63 j']].map(function(o){return '<button type="button" class="amt" data-amt="'+o[0]+'" aria-pressed="'+(F.a===o[0]&&!F.c)+'">'+money(o[0])+'<small>'+o[1]+'</small></button>'}).join('')+'</div>'+
      '<input class="field" id="fa" type="number" min="0.02" max="1000" step="0.01" inputmode="decimal" placeholder="Autre montant, en $" aria-label="Autre montant" value="'+(F.c?esc(F.a):'')+'">'+
      '<div class="meths"><button type="button" class="meth" data-cur="USDC" aria-pressed="'+(F.cur==='USDC')+'">USDC<small>Phantom · dès 0,02 $</small></button><button type="button" class="meth" data-cur="SOL" aria-pressed="'+(F.cur==='SOL')+'">SOL<small>Phantom · au cours du jour</small></button></div>'+
      '<p class="small">Carte bancaire : bientôt disponible.</p><div class="fend">'+hint()+nx('Déposer',can())+'</div>';
    if(F.s===3){var p=F.pay;h=top(1,3,3)+'<h2>Payez avec Phantom</h2><img alt="QR code de paiement Solana Pay" src="'+p.qr+'" style="width:220px;height:220px;align-self:center;border-radius:16px">'+
      '<p class="small" style="text-align:center">Scannez avec Phantom, ou <a href="'+esc(p.url)+'" style="color:var(--ink)">ouvrez Phantom</a>. Montant : <b>'+esc(p.amount)+' '+esc(p.currency)+'</b>.</p><div class="fend"><span class="hint" id="pst">En attente du paiement…</span><span></span></div>'}
    if(F.s===4)h=top(0,3,3)+'<h2>Paiement reçu.</h2><p class="small">Crédit : '+money(F.a)+', soit '+dur(F.a)+' de VPS. On vous écrit à '+esc(F.e)+' pour vos accès.</p><div class="fend"><span class="hint"></span><button class="next" type="button" data-close aria-label="Fermer">GO</button></div>'}
  fc.innerHTML=h;icons(fc);var i=fc.querySelector('input.field');if(i&&F.s===1){i.focus();var v=i.value;i.value='';i.value=v}}
function sync(){var b=fc.querySelector('.next');if(b&&b.type==='submit')b.disabled=!can();var hn=fc.querySelector('.fend .hint');if(hn&&F.s===2)hn.outerHTML=hint()}
fc.addEventListener('input',function(e){F.err='';if(e.target.id==='fe')F.e=e.target.value.trim();if(e.target.id==='fa'){var v=parseFloat(String(e.target.value).replace(',','.'));if(!isNaN(v)){F.a=Math.round(v*100)/100;F.c=true;fc.querySelectorAll('.amt').forEach(function(x){x.setAttribute('aria-pressed','false')})}}sync()});
fc.addEventListener('click',function(e){var a=e.target.closest('[data-amt]');if(a){F.a=+a.dataset.amt;F.c=false;F.err='';render();return}var m=e.target.closest('[data-cur]');if(m){F.cur=m.dataset.cur;render();return}
  if(e.target.closest('[data-back]')){clearInterval(poll);F.s--;render();return}if(e.target.closest('[data-close]')){close();return}if(e.target.closest('[data-swap]'))open(F.mode==='signup'?'login':'signup')});
fc.addEventListener('submit',async function(e){e.preventDefault();if(!can())return;
  if(F.s===1){F.s=2;render();return}
  if(F.s===2){F.busy=true;sync();try{var r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usd:F.a,currency:F.cur,email:F.e})});var d=await r.json().catch(function(){return {}});if(!r.ok)throw new Error(d.error||'Paiement indisponible pour le moment.');
      F.pay=d;F.s=3;render();if(/Android|iPhone|iPad/i.test(navigator.userAgent))location.href=d.url;var n=0;clearInterval(poll);poll=setInterval(async function(){if(++n>225||F.s!==3){clearInterval(poll);return}try{var s=await fetch('/api/checkout/status?order='+encodeURIComponent(d.order));var j=await s.json();if(j.paid){clearInterval(poll);F.s=4;render()}else if(j.error){var el=document.getElementById('pst');if(el)el.textContent=j.error}}catch(err){}},4000)}
    catch(err){F.err=err.message;render()}finally{F.busy=false;sync()}}});
function open(mode){last=last||document.activeElement;clearInterval(poll);F={mode:mode,s:1,e:'',a:.02,c:false,cur:'USDC',err:'',busy:false};flow.hidden=false;document.body.style.overflow='hidden';render()}
function close(){clearInterval(poll);flow.hidden=true;document.body.style.overflow='';if(last&&last.focus)last.focus();last=null}
/* session : cookie de connexion encore valide → le bandeau propose le compte (e-mail affiché), pas une nouvelle connexion */
var sessionEmail='';
fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){if(!d||!d.email)return;sessionEmail=d.email;var label=d.email.length>26?d.email.slice(0,25)+'…':d.email;document.querySelectorAll('[data-login]').forEach(function(b){b.title=d.email;for(var i=0;i<b.childNodes.length;i++){if(b.childNodes[i].nodeType===3)b.childNodes[i].textContent=label}})}).catch(function(){});
document.addEventListener('click',function(e){if(e.target.closest('[data-start]')&&!e.target.closest('.fcard')){location.href=sessionEmail?'/compte':'/inscription';return}if(e.target.closest('[data-login]')){location.href=sessionEmail?'/compte':'/connexion';return}if(e.target===flow)close()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!flow.hidden)close()});

`);

const head = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>body{margin:0;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style></head><body>
`;
fs.writeFileSync(out, head + h + '\n</body></html>\n');
console.log('landing.html (Silence) écrit :', out, Math.round((head.length + h.length) / 1024), 'Ko');
