'use client';

const T = {
  fr: {
    hint: 'Cliquez sur une machine pour voir son IP, son mot de passe et son terminal.',
    disk: 'Disque',
    unit: 'Go',
  },
  en: {
    hint: 'Click a machine to see its IP, password and terminal.',
    disk: 'Disk',
    unit: 'GB',
  },
};

const number = (lang, value) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR', { maximumFractionDigits: 1 }).format(value);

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
      {vms.map((vm, i) => {
        const used = Number(vm.diskUsedGb);
        const total = Number(vm.diskTotalGb);
        const hasDisk = Number.isFinite(used) && Number.isFinite(total) && total > 0;
        const percent = hasDisk ? Math.min(100, Math.max(0, (used / total) * 100)) : 0;
        return (
          <button type="button" className="vm" key={`${vm.name}-${i}`} onClick={() => open(vm.name)}>
            <span className="vminfo">
              <b>{vm.name}</b>
              {hasDisk && (
                <span
                  className="vmdisk"
                  aria-label={`${t.disk} : ${number(lang, used)} / ${number(lang, total)} ${t.unit}`}
                >
                  <span className="vmdisk-bar" aria-hidden="true">
                    <i style={{ width: `${percent}%` }} />
                  </span>
                  <em>
                    {number(lang, used)} / {number(lang, total)} {t.unit}
                  </em>
                </span>
              )}
            </span>
            <span>{vm.status}</span>
          </button>
        );
      })}
      <p className="small">{t.hint}</p>
    </>
  );
}
