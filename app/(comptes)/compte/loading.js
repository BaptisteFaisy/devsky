export default function Loading() {
  return (
    <div className="account" aria-busy="true" aria-live="polite">
      <div className="account-head">
        <span className="who">Loading your account…</span>
        <div className="balance">
          —<small>of credit</small>
        </div>
      </div>
      <div className="stats">
        <div className="stat">
          <span>Hours remaining at $0.02/h</span>
          <b>—</b>
        </div>
        <div className="stat">
          <span>Running VMs</span>
          <b>—</b>
        </div>
      </div>
      <div className="panel">
        <h2>Your machines</h2>
        <p className="empty">Loading…</p>
      </div>
    </div>
  );
}
