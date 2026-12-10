'use client';

const T = {
  fr: {
    hint: 'Cliquez sur une machine pour voir son IP, son mot de passe et son terminal.',
    cpu: 'CPU',
    ram: 'RAM',
    disk: 'Disque',
    ramUnit: 'Mo',
    diskUnit: 'Go',
    saved: 'snapshot',
  },
  en: {
    hint: 'Click a machine to see its IP, password and terminal.',
    cpu: 'CPU',
    ram: 'RAM',
    disk: 'Disk',
    ramUnit: 'MB',
    diskUnit: 'GB',
    saved: 'snapshot',
  },
};

const number = (lang, value) =>
  new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR', { maximumFractionDigits: 1 }).format(value);

const numeric = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const ratio = (used, total) => (total > 0 ? Math.min(100, Math.max(0, (used / total) * 100)) : 0);

function Meter({ label, percent, value }) {
  return (
    <span className="vmmetric">
      <em>{label}</em>
      <span className="vmbar" aria-hidden="true">
        <i style={{ width: `${percent}%` }} />
      </span>
      <span className="vmval">{value}</span>
    </span>
  );
}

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
        const cpu = numeric(vm.cpuPct);
        const ramUsed = numeric(vm.ramUsedMb);
        const ramTotal = numeric(vm.ramTotalMb);
        const diskUsed = numeric(vm.diskUsedGb);
        const diskTotal = numeric(vm.diskTotalGb);
        const hasRam = ramUsed !== null && ramTotal !== null && ramTotal > 0;
        const hasDisk = diskUsed !== null && diskTotal !== null && diskTotal > 0;
        return (
          <button
            type="button"
            className="vm"
            key={`${vm.name}-${i}`}
            onClick={() => open(vm.name)}
            disabled={vm.status === 'saved'}
          >
            <span className="vminfo">
              <b>{vm.name}</b>
              {(cpu !== null || hasRam || hasDisk) && (
                <span className="vmstats">
                  {cpu !== null && (
                    <Meter label={t.cpu} percent={ratio(cpu, 100)} value={`${number(lang, cpu)} %`} />
                  )}
                  {hasRam && (
                    <Meter
                      label={t.ram}
                      percent={ratio(ramUsed, ramTotal)}
                      value={`${number(lang, ramUsed)} / ${number(lang, ramTotal)} ${t.ramUnit}`}
                    />
                  )}
                  {hasDisk && (
                    <Meter
                      label={t.disk}
                      percent={ratio(diskUsed, diskTotal)}
                      value={`${number(lang, diskUsed)} / ${number(lang, diskTotal)} ${t.diskUnit}`}
                    />
                  )}
                </span>
              )}
            </span>
            <span>{vm.status === 'saved' ? t.saved : vm.status}</span>
          </button>
        );
      })}
      <p className="small">{t.hint}</p>
    </>
  );
}
