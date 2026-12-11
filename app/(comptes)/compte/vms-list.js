'use client';

const T = {
  fr: {
    hint: 'Cliquez sur une machine pour voir son IP, son mot de passe et son terminal.',
    saved: 'session sauvegardée',
    running: 'en cours',
    stopped: 'arrêtée',
  },
  en: {
    hint: 'Click a machine to see its IP, password and terminal.',
    saved: 'saved session',
    running: 'running',
    stopped: 'stopped',
  },
};

export default function VmsList({ vms, lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const statusLabel = (status) =>
    status === 'saved' ? t.saved : status === 'en cours' ? t.running : status === 'arrêtée' ? t.stopped : status;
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
        <button
          type="button"
          className="vm"
          key={`${vm.name}-${i}`}
          onClick={() => open(vm.name)}
          disabled={vm.status === 'saved'}
        >
          <b>
            {vm.name}
            {vm.kind === 'ci' && <em className="vmkind">CI</em>}
          </b>
          <span>{statusLabel(vm.status)}</span>
        </button>
      ))}
      <p className="small">{t.hint}</p>
    </>
  );
}
