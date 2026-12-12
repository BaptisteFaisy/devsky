import Link from 'next/link';
import { Chips } from './components.js';

export const metadata = {
  title: { absolute: 'Documentation · Devsky' },
  description: 'Install the devsky CLI, run Debian 13 or Alpine 3.25 VMs, keep snapshots, understand billing and use the HTTP API.',
};

function DocCard({ href, title, desc, external = false }) {
  const content = (
    <>
      <span className="k">Guide</span>
      <h3>{title}</h3>
      <p>{desc}</p>
      <span className="go">Open →</span>
    </>
  );
  return external ? (
    <a className="d-card" href={href}>{content}</a>
  ) : (
    <Link className="d-card" href={href}>{content}</Link>
  );
}

export default function DocsHome() {
  return (
    <>
      <section className="d-hero">
        <p className="d-crumb">Documentation</p>
        <h1>Devsky documentation</h1>
        <p className="d-lede">
          Everything you need to install the CLI, run a full Linux VM, keep your work in a snapshot
          and script the API. Debian 13 or Alpine 3.25, in large (30 vCPU / 15 GB) or small (4 vCPU / 8 GB) size, with 200 GB of SSD.
        </p>
        <Chips items={['30 vCPU / 15 GB', '4 vCPU / 8 GB', '200 GB SSD', '$0.01 / 30 min', '2 VMs total']} />
        <div className="d-hero-actions">
          <a className="docs-btn dark" href="/get-started">
            Quickstart <span className="ar" aria-hidden="true">→</span>
          </a>
          <Link className="docs-btn ghost" href="/docs/installation">Install the CLI</Link>
        </div>
      </section>

      <h2>Start here</h2>
      <div className="d-steps">
        <div className="d-step">
          <span className="d-step-n">1</span>
          <div>
            <h3>Install and sign in</h3>
            <p>One script installs the CLI; <code>devsky login</code> approves this machine. <Link href="/docs/installation">Installation</Link></p>
          </div>
        </div>
        <div className="d-step">
          <span className="d-step-n">2</span>
          <div>
            <h3>Start a machine</h3>
            <p><code>devsky start</code> resumes a warm VM and prints its IP, password and terminal link. <Link href="/docs/machines">Machines &amp; OS</Link></p>
          </div>
        </div>
        <div className="d-step">
          <span className="d-step-n">3</span>
          <div>
            <h3>Work, save, stop</h3>
            <p>Run commands over the web terminal or SSH, snapshot the disk, and stop the VM when you are done. <Link href="/docs/snapshots">Snapshots</Link></p>
          </div>
        </div>
      </div>

      <h2>Reference</h2>
      <div className="d-cards">
        <DocCard href="/docs/cli" title="CLI reference" desc="Every command, the session model and the environment variables." />
        <DocCard href="/docs/api" title="HTTP API" desc="Pool state, authenticated exec and the account routes used by the CLI." />
        <DocCard href="/docs/limits" title="Limits" desc="Pool size, one VM per device, cooldowns, timeouts and quotas." />
        <DocCard href="/docs/access" title="Terminal & SSH" desc="Web terminal, SSH passwords, Tailscale and the jump host." />
      </div>

      <h2>Guides</h2>
      <div className="d-cards">
        <DocCard href="/docs/billing" title="Billing" desc="0.01 $ per 30-minute block, top-ups and what happens when credit runs out." />
        <DocCard href="/docs/snapshots" title="Snapshots" desc="Save a disk, free the machine, and restore it into a fresh VM." />
        <DocCard href="/docs/account" title="Account & login" desc="Device codes, several machines and the dashboard." />
        <DocCard href="/docs/security" title="Security" desc="Isolation, credentials and what to keep off a shared disk." />
        <DocCard href="/docs/help" title="Troubleshooting & FAQ" desc="The common errors and their fixes, plus live pool status." />
        <DocCard href="/get-started" external title="Quickstart" desc="Install, start and connect in two minutes, with a sample session." />
      </div>

      <h2>At a glance</h2>
      <div className="d-table-wrap">
        <table className="d-table">
          <tbody>
            <tr><td>Machine</td><td>30 vCPU · 15 GB RAM · 200 GB SSD</td></tr>
            <tr><td>Systems</td><td>Debian 13 (default) or Alpine 3.25</td></tr>
            <tr><td>Price</td><td>0.02 $/h · 0.01 $ per 30-minute block</td></tr>
            <tr><td>Duration</td><td>No cap while credit lasts</td></tr>
            <tr><td>Pool</td><td>2 VMs in total: 1 Debian + 1 Alpine</td></tr>
            <tr><td>Access</td><td>Web terminal and SSH</td></tr>
            <tr><td>Installed</td><td><code>git</code>, <code>sudo</code>, OpenSSH</td></tr>
          </tbody>
        </table>
      </div>

      <div className="d-call">
        <span className="d-call-ic" aria-hidden="true">i</span>
        <div>
          <b>Documentation en français</b>
          <p>The same product documentation is available in French at <Link href="/fr/docs">/fr/docs</Link>.</p>
        </div>
      </div>
    </>
  );
}
