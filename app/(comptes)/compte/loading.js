export default function Loading() {
  return (
    <div className="account" aria-busy="true" aria-live="polite">
      <div className="account-head">
        <span className="who">Chargement de votre espace…</span>
        <div className="balance">
          —<small>de crédit</small>
        </div>
      </div>
      <div className="stats">
        <div className="stat">
          <span>Heures restantes à 0,02 $/h</span>
          <b>—</b>
        </div>
        <div className="stat">
          <span>VMs en cours</span>
          <b>—</b>
        </div>
      </div>
      <div className="panel">
        <h2>Vos machines</h2>
        <p className="empty">Chargement…</p>
      </div>
    </div>
  );
}
