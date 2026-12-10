'use client';

const T = {
  fr: { hint: 'Cliquez sur une machine pour voir son IP, son mot de passe et son terminal.' },
  en: { hint: 'Click a machine to see its IP, password and terminal.' },
};

export default function VmsList({ vms, lang = 'fr' }) {
  const t = T[lang] || T.fr;
  if (!vms.length) return null;

  function open(name) {
    window.dispatchEvent(new CustomEvent('devsky:show-vm', { detail: { name } }));
    requestAnimationFrame(() => {
      const panel = document.querySelector('.machine');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  return (
    <>
      {vms.map((vm, i) => (
        <button type="button" className="vm" key={`${vm.name}-${i}`} onClick={() => open(vm.name)}>
          <b>{vm.name}</b>
          <span>{vm.status}</span>
        </button>
      ))}
      <p className="small">{t.hint}</p>
    </>
  );
}
