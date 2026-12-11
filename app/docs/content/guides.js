/* Guides: billing, snapshots, account and security. */

export default [
  {
    slug: 'billing',
    group: 'Guides',
    title: 'Billing',
    desc: 'How the 30-minute blocks work, what a machine costs, how to top up and what happens when credit runs out.',
    keywords: 'billing price cost block credit topup solana usdc sol stop refund',
    blocks: [
      {
        t: 'p',
        text: 'Devsky is pay-as-you-go: you add credit, and a running machine is billed in 30-minute blocks. There is no subscription and no minimum duration beyond the first block.',
      },
      { t: 'h2', text: 'Price' },
      {
        t: 'kv',
        items: [
          ['Hourly price', '0.02 $'],
          ['Block', '30 minutes, 0.01 $'],
          ['First block', 'Charged when the VM starts'],
          ['Next blocks', 'Charged every 30 minutes while the VM runs'],
          ['Maximum duration', 'None while credit lasts'],
          ['Partial block', 'Not refunded when you stop'],
          ['Minimum top-up', '0.02 $'],
        ],
      },
      {
        t: 'table',
        head: ['Duration', 'Blocks', 'Cost'],
        rows: [
          ['30 minutes', '1', '0.01 $'],
          ['1 hour', '2', '0.02 $'],
          ['6 hours', '12', '0.12 $'],
          ['24 hours', '48', '0.48 $'],
          ['7 days', '336', '3.36 $'],
          ['30 days', '1,440', '14.40 $'],
        ],
      },
      { t: 'h2', text: 'How a block is charged' },
      {
        t: 'p',
        text: 'At start, the first block is debited immediately and the VM is recorded against your account with a billing deadline 30 minutes later. A billing loop then debits each new block as it comes due. Stopping or snapshotting ends future blocks; it does not refund the block in progress.',
      },
      {
        t: 'steps',
        items: [
          { title: 'Start', text: '`devsky start` debits 0.01 $ and returns the lease.' },
          { title: 'Run', text: 'Every 30 minutes, another 0.01 $ is debited if the balance covers it.' },
          { title: 'Stop or snapshot', text: 'The machine stops; the current block stays due and no later block is charged.' },
          { title: 'Empty balance', text: 'When the next block cannot be paid, the VM is marked stopped and the machine is returned to the pool automatically.' },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'A block is not a timer you can pause',
        text: 'Stopping after five minutes still costs the full 0.01 $ block. If you need to pause work without losing the disk, use `devsky snapshot`; it stops future billing but keeps the block in progress due.',
      },
      { t: 'h2', text: 'Top up' },
      {
        t: 'p',
        text: 'Open `/compte`, choose an amount and pay with USDC or SOL through Solana Pay (Phantom). The minimum is 0.02 $, the maximum is 1,000 $ per payment, and credit does not expire. The balance is shared by every machine and device on the account.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Check the balance',
        code: `devsky status
# Account: you@example.com
# Balance: 0.48 $ · 24 h remaining at 0.02 $/h
# VM: warm-1 · next charge in 26 min`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'One balance, several machines',
        text: 'Each running VM has its own block schedule. Two machines cost 0.02 $ per 30 minutes together, and the same balance covers both.',
      },
      { t: 'h2', text: 'What is not billed' },
      {
        t: 'ul',
        items: [
          'A VM that is stopped, paused or saved.',
          'A snapshot sitting in your account.',
          'Reading the dashboard, listing VMs or running `devsky status`.',
          '`devsky terminal` on a VM that is already running; it bills nothing and starts nothing.',
        ],
      },
      {
        t: 'p',
        text: 'A restore is a new start: it copies the snapshot back into a machine and bills one 30-minute block. See [Snapshots](/docs/snapshots).',
      },
    ],
  },

  {
    slug: 'snapshots',
    group: 'Guides',
    title: 'Snapshots',
    desc: 'Save a VM disk, free the machine, list your snapshots and restore one into a fresh VM.',
    keywords: 'snapshot save restore disk session backup cli',
    blocks: [
      {
        t: 'p',
        text: 'A snapshot is a private copy of a machine disk. Saving one shuts the VM down, frees its slot for the pool and keeps the disk under your account. Restoring starts a fresh machine from that disk.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky snapshot              # save the current VM and free the machine
devsky snapshots             # list your snapshots
devsky restore <id>          # start a new VM from a snapshot`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'A snapshot is not a running VM',
        text: 'Once saved, the machine is stopped. No block is charged while the snapshot sits idle. Restoring is a normal start and bills one 30-minute block.',
      },
      { t: 'h2', text: 'Save' },
      {
        t: 'p',
        text: '`devsky snapshot` targets the current VM by default, or a number/name such as `devsky snapshot 1` or `devsky snapshot alpine-warm-1`. It copies the qcow2 disk, resets the pool machine to a clean base disk, and prints the snapshot id and size.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Example',
        code: `$ devsky snapshot
Snapshot snap-8f2a saved for warm-1 (6.4 GB).
The machine is down and back in the pool. Restore it with:
  devsky restore snap-8f2a`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'No live snapshot',
        text: 'The VM is stopped before the disk is copied. Save, commit or push your work first; an in-flight process is not frozen and resumed like a hypervisor snapshot.',
      },
      { t: 'h2', text: 'Limits' },
      {
        t: 'table',
        head: ['Limit', 'Value'],
        rows: [
          ['Snapshots per account', '3'],
          ['When the limit is reached', 'The oldest snapshot is pruned automatically'],
          ['Snapshot size', 'The allocated size of the disk, not its 200 GB maximum'],
          ['Snapshot storage', 'Included; no additional block is billed'],
          ['Accounts', 'A snapshot is only visible to the account that created it'],
        ],
      },
      {
        t: 'p',
        text: 'The three-snapshot limit is a hard cap: saving a fourth deletes the oldest one. Keep the snapshots that matter; there is no manual delete command yet.',
      },
      { t: 'h2', text: 'List' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky snapshots
# ID             OS       VM        SIZE  CREATED
# snap-8f2a      debian   warm-1    6.4 GB  2026-12-10 14:02
# snap-19c4      alpine   alpine-warm-3  2.1 GB  2026-12-09 18:40`,
      },
      { t: 'h2', text: 'Restore' },
      {
        t: 'p',
        text: '`devsky restore` restores the most recent snapshot, or the id you pass. The API picks a free machine of the same OS, copies the disk back, starts it and bills one block. The new machine has a new name and a new lease password; the snapshot stays available for another restore.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky restore                 # most recent snapshot
devsky restore snap-8f2a       # a specific one
devsky terminal 1              # connect to the restored machine`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'The password is not in the snapshot',
        text: 'A restored VM gets a fresh password like any other lease. The guest user, files and packages come back; the password does not.',
      },
      { t: 'h2', text: 'Good practice' },
      {
        t: 'ul',
        items: [
          'Snapshot before a risky upgrade, a long build or a repository clone you do not want to redo.',
          'Push work to git as well: a snapshot is a disk copy, not an off-site backup.',
          'Remove tokens and keys before saving if the snapshot will sit for a while.',
          'Remember the three-snapshot cap; the fourth save silently removes the oldest.',
        ],
      },
    ],
  },

  {
    slug: 'account',
    group: 'Guides',
    title: 'Account & login',
    desc: 'Create an account, approve a terminal with a device code, sign in from several machines and use the dashboard.',
    keywords: 'account login register logout device code password session dashboard os',
    blocks: [
      {
        t: 'p',
        text: 'A Devsky account holds your credit, your OS preference, your machine history and your snapshots. The CLI and the website share it; the CLI never sees your website password.',
      },
      { t: 'h2', text: 'Create an account' },
      {
        t: 'p',
        text: 'You can register from the terminal or from the site. The CLI asks for an e-mail and a password of at least eight characters, creates the account and opens a session immediately.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky register
# E-mail: you@example.com
# Password: ********
# Account you@example.com created and signed in.`,
      },
      {
        t: 'p',
        text: 'The same form is available at `/inscription` (or `/fr/inscription`). Use the same e-mail in both places; there is one account per address.',
      },
      { t: 'h2', text: 'Approve a terminal' },
      {
        t: 'p',
        text: '`devsky login` starts a device authorization flow. The CLI prints a code such as `ABCD-EFGH` and opens the site. After signing in, the account page shows the code and an “Authorize this terminal” button. The CLI receives a token valid for 30 days.',
      },
      {
        t: 'steps',
        items: [
          { title: 'Run the command', text: '`devsky login` asks the API for a device code and prints the URL.' },
          { title: 'Sign in on the site', text: 'Use your e-mail and password, or create the account first.' },
          { title: 'Approve the code', text: 'Check that the code matches the terminal and click the authorization button.' },
          { title: 'The CLI finishes', text: 'It stores the token in `~/.devsky/auth`, mode 0600, and exits.' },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Codes expire',
        text: 'A device code is valid for 10 minutes. If it expires, run `devsky login` again for a new code. Never approve a code you did not just create.',
      },
      { t: 'h2', text: 'Sign in without a browser' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky login --password
# E-mail: you@example.com
# Password: ********

# Print the URL without opening a browser
DEVSKY_OPEN=0 devsky login`,
      },
      { t: 'h2', text: 'Several machines' },
      {
        t: 'p',
        text: 'Run `devsky login` on each computer. Every terminal gets its own session, and revoking one does not sign out the others. The account is shared: the same credit, OS preference and snapshots are available everywhere.',
      },
      {
        t: 'p',
        text: 'A single device can hold one active VM at a time; another device can start another one, up to the ten-machine pool. See [Limits](/docs/limits).',
      },
      { t: 'h2', text: 'Sign out' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky logout          # revoke this machine's CLI session
rm -rf ~/.devsky       # also remove the local lease and preference files`,
      },
      {
        t: 'p',
        text: '`devsky logout` calls the API to revoke the token, then removes the local auth file. It does not stop a running VM; use `devsky stop` first if you want to end billing.',
      },
      { t: 'h2', text: 'The dashboard' },
      {
        t: 'p',
        text: '`/compte` (English) and `/fr/compte` (French) show the balance, the hours left, the running VMs, a password/terminal panel, the OS selector and the top-up flow. The same page is where a device code is approved after `devsky login`.',
      },
      {
        t: 'cards',
        items: [
          { title: 'Billing', desc: 'Blocks, top-ups and what happens when credit runs out.', href: '/docs/billing' },
          { title: 'Snapshots', desc: 'Keep a disk and restore it later.', href: '/docs/snapshots' },
          { title: 'Troubleshooting', desc: 'Login, pool and SSH problems.', href: '/docs/help' },
        ],
      },
    ],
  },

  {
    slug: 'security',
    group: 'Guides',
    title: 'Security overview',
    desc: 'How Devsky isolates VMs, stores data and limits who can read it.',
    keywords: 'security overview isolation kvm access data snapshots limits',
    blocks: [
      {
        t: 'p',
        text: "Each Devsky lease is a KVM VM on the R630 host. Your data crosses four trust boundaries: your side, the Devsky control plane, the host and the VM. This page summarizes what Devsky protects, what it can see, and what it does not promise.",
      },
      { t: 'h2', text: 'The four trust boundaries' },
      {
        t: 'steps',
        items: [
          {
            title: 'Your side',
            text: "Browser, CLI, web terminal, password and session. Secrets you keep here are not managed by Devsky.",
          },
          {
            title: 'Devsky control plane',
            text: "Site, API and PostgreSQL: accounts, sessions, top-ups, VM names and states. VM disks are not in this database.",
          },
          {
            title: 'The R630 host',
            text: "KVM hypervisor, pool network and qcow2 snapshots. Root on the host can read VM disks and snapshots.",
          },
          {
            title: 'Your VM',
            text: "Debian or Alpine, its own kernel and disk, the `devsky` user with passwordless sudo (effectively root), and the lease password. Another VM cannot see this disk.",
          },
        ],
      },
      { t: 'h2', text: 'What protects what' },
      {
        t: 'cards',
        items: [
          {
            title: 'KVM isolation',
            desc: 'One VM per lease, with its own kernel, disk and password.',
            href: '/docs/machines',
          },
          {
            title: 'Terminal and SSH',
            desc: 'Web terminal, SSH root and the per-account tailnet.',
            href: '/docs/access',
          },
          {
            title: 'CLI and sessions',
            desc: 'Login, logout and the 30-day token stored in ~/.devsky/auth.',
            href: '/docs/cli',
          },
          {
            title: 'API tokens',
            desc: 'Bearer tokens and the HTTP routes that start, stop and snapshot.',
            href: '/docs/api',
          },
          {
            title: 'Snapshots and data',
            desc: 'A qcow2 disk copy on the host, capped at three per account.',
            href: '/docs/snapshots',
          },
          {
            title: 'Account and sharing',
            desc: "One personal account; sharing the lease password shares root.",
            href: '/docs/account',
          },
          {
            title: 'Billing and payments',
            desc: 'USDC or SOL top-ups; no card or wallet credentials on the site.',
            href: '/docs/billing',
          },
          {
            title: 'Report a vulnerability',
            desc: 'Contact the team before disclosing; do not probe other users.',
            href: '/docs/help',
          },
        ],
      },
      { t: 'h2', text: 'Who can read your data' },
      {
        t: 'table',
        head: ['Who', 'What they can see', 'When'],
        rows: [
          [
            'You',
            'Your account, VMs and snapshots.',
            'While you have the session or the lease password.',
          ],
          [
            'The R630 host operator',
            'VM disks and snapshots at the hypervisor level, plus site data (email, bcrypt hash, sessions, top-ups, VM names and states).',
            'While the lease runs or the snapshot exists. Devsky has no customer-held key to prevent it.',
          ],
          [
            'Another VM',
            'Nothing from your VM: separate kernel, disk and password.',
            'Never, except a hypervisor or network flaw.',
          ],
          [
            'A copy of PostgreSQL or the site backups',
            'Site data, not VM disks or snapshots, which stay on the host.',
            'If such a copy exists. Passwords are bcrypt hashes.',
          ],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'No customer-held key',
        text: "Devsky does not offer a customer-held key or end-to-end encryption. The host operator can read disks and snapshots. Do not store durable secrets in a VM: use a password manager or a private repository.",
      },
      { t: 'h2', text: 'Credentials' },
      {
        t: 'p',
        text: "Every lease gets a new random password, set inside the VM when the machine starts. The CLI stores its session token in `~/.devsky/auth` with mode 0600; the token lasts 30 days. The web terminal link is also a credential while the machine runs.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Do not reuse the lease password',
        text: 'It is printed for convenience and changes at the next start. Do not add it to a password manager as a permanent credential, and do not put it in a repository or a chat message.',
      },
      {
        t: 'ul',
        items: [
          'Never commit `~/.devsky/auth` or a snapshot containing keys.',
          'Run `devsky logout` on a machine you no longer trust.',
          'Approve a device code only when you just created it.',
          'Remove cloud keys and tokens from the VM before stopping it.',
        ],
      },
      { t: 'h2', text: 'Quick answers' },
      {
        t: 'table',
        head: ['Question', 'Short answer'],
        rows: [
          [
            'Can one VM see another?',
            'No. Each lease is a KVM VM with its own kernel and disk.',
          ],
          [
            'Who can open my VM?',
            "You, with the web terminal, SSH or the lease password. The host operator has root on the hypervisor.",
          ],
          [
            'Which secrets are inside?',
            'Only what you put there. Devsky does not manage your keys; do not store durable secrets in the VM.',
          ],
          [
            'Does the VM have internet?',
            'Yes, it has outbound internet. SSH is reachable only over the tailnet; the web terminal goes through the Funnel.',
          ],
          [
            'Are snapshots encrypted?',
            'Devsky does not provide client-side encryption. A snapshot is a qcow2 copy on the host, readable by the operator.',
          ],
          [
            'How long is my data kept?',
            'The account while it exists; the VM disk during the lease; snapshots until deleted or pruned (max 3). The disk is returned at stop.',
          ],
          [
            'Can I erase my data?',
            'Contact the team; snapshots under the account are deleted with the account.',
          ],
          [
            'SOC 2? Uptime?',
            'No SOC 2 certification is announced and there is no public status page yet. See [Help](/docs/help).',
          ],
        ],
      },
      { t: 'h2', text: 'Data and compliance' },
      {
        t: 'table',
        head: ['Topic', 'What Devsky does'],
        rows: [
          [
            'Account and site',
            'Email, bcrypt hash, 30-day sessions, top-ups and charged blocks, VM names and states. See [Account](/docs/account).',
          ],
          [
            'VM disk',
            "During the lease. At stop, the disk is returned with the machine; without a snapshot, the content is not kept.",
          ],
          [
            'Snapshots',
            'A qcow2 copy of the disk on the host, tied to the account. Max 3; the oldest is pruned on the fourth save. Restoring does not consume the snapshot. Deleted with the account.',
          ],
          [
            'Payments',
            'USDC or SOL via Solana Pay. Devsky sees no card or wallet credentials: the blockchain carries only the sender address, the amount and the order reference.',
          ],
          [
            'Deletion',
            'Use the contact form with the account email. Attached snapshots are deleted with the account.',
          ],
          [
            'Location',
            'Site data is in PostgreSQL; disks and snapshots are on the R630 host. No cloud region is published.',
          ],
        ],
      },
      { t: 'h2', text: 'Report a vulnerability' },
      {
        t: 'p',
        text: "If you find a vulnerability, a leaked credential or another account's data, contact the team from the site instead of testing further. Do not probe other users' machines or run scans against the pool. Include the machine name, the time and the command that reproduced the issue; never include the secret itself.",
      },
      { t: 'h2', text: 'Limits' },
      {
        t: 'p',
        text: "This model is simpler than Boat's: no customer-held key, no encryption controlled by the client, no SOC 2 announcement. The host operator can read disks and snapshots. Keep durable secrets in a password manager outside the VM.",
      },
      {
        t: 'p',
        text: "Structure and plan adapted from Boat's [Security overview](https://docs.boat.dev/security), rewritten for Devsky. Boat's promises (customer keys, SOC 2, measured uptime) are not carried over.",
      },
    ],
  },
];
