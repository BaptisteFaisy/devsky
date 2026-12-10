/* Help: troubleshooting, FAQ and contact. */

export default [
  {
    slug: 'help',
    group: 'Help',
    title: 'Troubleshooting & FAQ',
    desc: 'Fix the common CLI, pool, billing and SSH errors, and find the live pool status.',
    keywords: 'help troubleshooting depannage error pool ssh login billing faq status contact',
    blocks: [
      {
        t: 'p',
        text: 'Most errors come back as a short message from the CLI or the API. Match it below; if the message is not listed, retry once and then contact the team with the command and the full output.',
      },
      { t: 'h2', text: 'Common errors' },
      {
        t: 'table',
        head: ['Message', 'What to do'],
        rows: [
          ['`devsky: command not found`', 'Open a new terminal or run `export PATH="$HOME/.local/bin:$PATH"`.'],
          ['`not signed in — run devsky login`', 'Run `devsky login`, or `devsky login --password` on a headless machine.'],
          ['`credit not linked — run devsky login (browser)`', 'The site token is missing: sign in with the browser flow, then start again.'],
          ['`Solde insuffisant` / HTTP 402', 'Top up on `/compte`. A start costs 0.01 $, a restore one block.'],
          ['`Aucune VM … prête pour le moment` / HTTP 503', 'The matching pool is empty; wait a few seconds for a refill and retry.'],
          ['`pool complet : 10/10 VMs actives` / HTTP 429', 'Ten VMs are active. Stop one you no longer use, or retry later.'],
          ['`vous avez déjà 1 VM(s) active(s) sur cet appareil`', 'One VM per device. Stop the current one or sign in from another device.'],
          ['`réessayez dans N s`', 'The claim cooldown is 60 seconds; wait and retry.'],
          ['`code expiré — relancez devsky login`', 'The device code expired after 10 minutes; create a new one.'],
          ['`authentication required` / HTTP 401', 'The token expired or was revoked; run `devsky login` again.'],
          ['`VM inconnue ou libérée`', 'The lease ended (stop, snapshot or empty credit). Start a new VM.'],
          ['`SSH n’a pas répondu`', 'The machine did not come back in time; retry `devsky start`.'],
          ['`devsky: CLI out of date`', 'Run `devsky update`.'],
          ['`password was not set inside the VM`', 'Run `devsky terminal N` to reset the password inside the running VM.'],
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Get more detail',
        text: 'The CLI prints the HTTP status and the API message. Add `DEVSKY_NO_UPDATE_CHECK=1` when scripting to keep stderr clean; errors still go to stderr.',
      },
      { t: 'h2', text: 'SSH problems' },
      {
        t: 'ul',
        items: [
          'Use the exact password printed by `devsky start` or `devsky terminal`; it changes at every lease.',
          'The address is private to the pool. Use the web terminal if your network cannot reach the tailnet.',
          'If Tailscale is joined to another tailnet, do not use the printed jump host; open `devsky connect` instead.',
          'For a lost password, run `devsky terminal N` on the running VM; it applies a new password and prints it.',
        ],
      },
      { t: 'h2', text: 'Billing questions' },
      {
        t: 'table',
        head: ['Question', 'Answer'],
        rows: [
          ['Why was I charged after stopping?', 'The 30-minute block in progress is not refunded. Future blocks are not charged.'],
          ['Does a snapshot cost anything?', 'Saving does not start a block. Restoring bills one block.'],
          ['What happens with no credit?', 'At the next block boundary the VM is stopped and the machine returns to the pool.'],
          ['Does credit expire?', 'No. The balance stays on the account until it is used.'],
          ['Can I get a refund for unused minutes?', 'No. Billing is per block, not per second.'],
        ],
      },
      { t: 'h2', text: 'FAQ' },
      {
        t: 'h3',
        text: 'Can I run Docker or another daemon?',
      },
      {
        t: 'p',
        text: 'You are root, so you can install a runtime and run services. The images start minimal (`git`, `sudo`, OpenSSH); install Docker or your runtime inside the VM. There is no managed container platform and no inbound public port.',
      },
      {
        t: 'h3',
        text: 'Can I keep a VM running for days?',
      },
      {
        t: 'p',
        text: 'Yes, while the balance covers the blocks. There is no duration cap. A VM with no credit is stopped automatically. See [Billing](/docs/billing).',
      },
      {
        t: 'h3',
        text: 'Can I change the OS of a running VM?',
      },
      {
        t: 'p',
        text: 'No. Change the preference with `devsky settings alpine` (or `debian`) and start a new VM. A snapshot keeps the OS of the machine that created it.',
      },
      {
        t: 'h3',
        text: 'Where is the machine hosted?',
      },
      {
        t: 'p',
        text: 'The pool runs on a host in Paris. The VM has a private address; the web terminal and SSH tunnel are the supported access paths.',
      },
      {
        t: 'h3',
        text: 'How many machines can I run?',
      },
      {
        t: 'p',
        text: 'One per device, up to ten active in the shared pool. Sign in from several devices or use the dashboard. See [Limits](/docs/limits).',
      },
      { t: 'h2', text: 'Live status' },
      {
        t: 'p',
        text: 'There is no separate status page. The pool API publishes the current counters and every machine state without authentication: `GET https://r630-debian.tail3a8bdf.ts.net:8443/devsky/api/vms`. The dashboard shows your own balance and VMs.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `curl -sS https://r630-debian.tail3a8bdf.ts.net:8443/devsky/api/vms | head -c 400
devsky status`,
      },
      { t: 'h2', text: 'Contact' },
      {
        t: 'p',
        text: 'Use the contact form on the site for account, billing or security questions. Include the account e-mail, the VM name, the command you ran and the exact error; never send a password, a token or a snapshot. For a vulnerability, stop testing and report it privately.',
      },
      {
        t: 'cards',
        items: [
          { title: 'Account & login', desc: 'Device codes, sessions and several machines.', href: '/docs/account' },
          { title: 'CLI reference', desc: 'Commands, aliases and environment variables.', href: '/docs/cli' },
          { title: 'Limits', desc: 'Pool, cooldowns and quotas.', href: '/docs/limits' },
        ],
      },
    ],
  },
];
