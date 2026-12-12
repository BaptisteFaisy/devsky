/* "Teams" pages of the Devsky documentation.
   Structure adapted from the Boat "Teams and organizations" pages and their
   four sub-pages, rewritten for the real Devsky model: one personal account,
   one prepaid balance, VMs attached to the account. There is no organization,
   no seats and no shared wallet — each page says so. */

export default [
  {
    slug: 'organizations',
    group: 'Teams',
    title: 'Teams and organizations',
    desc: 'A Devsky account is personal: no members or roles, one balance paying for your VMs. Working with others, as it works today.',
    keywords: 'teams team organizations organisation members invites roles shared account boat',
    blocks: [
      {
        t: 'p',
        text: "On Boat, an **organization** gathers members around a shared plan and wallet. On Devsky, the basic unit is the **personal account**: one e-mail address, one password, one balance in dollars, and the VMs and snapshots attached to that account. There is no organization, no members, no roles (owner, admin, member) and no e-mail invitations.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'No teams on Devsky (yet)',
        text: "There is no `devsky org …` command, no paid seat, no shared wallet. When a guide shows `boat org switch`, an organization picker or seats, it describes Boat, not Devsky. These pages answer the same questions — who pays, who sees what, how to share, how to cap spending — with the current Devsky model.",
      },
      { t: 'h2', text: 'What an account contains' },
      {
        t: 'table',
        head: ['Element', 'On Devsky'],
        rows: [
          ['Identity', 'One unique e-mail address, a password of at least 8 characters.'],
          ['Balance', 'USDC or SOL top-ups minus VM blocks at $0.01. Never negative.'],
          ['VMs', 'Several per account; each one costs one block every 30 minutes.'],
          ['Snapshots', 'Attached to the account, free at rest, restorable by it alone.'],
          ['Sessions', 'Website: 30 days, extended on each visit. CLI: a 30-day token.'],
        ],
      },
      { t: 'h2', text: 'Who sees what, who pays what' },
      {
        t: 'table',
        head: ['Element', 'Who sees it', 'Who pays'],
        rows: [
          ['Running VM', 'The owning account, on `/compte` and with `devsky status`.', 'The owning account\'s balance, block after block.'],
          ['Snapshot', 'The owning account only.', 'Restoring charges one block to that account.'],
          ['SSH or terminal access', 'Whoever holds the lease password, a key placed in the VM, or the terminal link.', 'Nobody extra: blocks stay on the owning account.'],
        ],
      },
      { t: 'h2', text: 'Working with others today' },
      {
        t: 'ul',
        items: [
          "**Everyone their own account and VMs** — the recommended setup. Shared work lives in a Git repository cloned into each VM; secrets are environment variables local to each machine.",
          "**Share one VM** — give a teammate SSH access to the machine (one key per person, placed in the VM). That access is complete: it is not view-only. See `/docs/organizations/shared-vms`.",
          "**Do not share the account password** — it grants the balance, every VM and every snapshot, not just one machine. A VM password, by contrast, opens only that VM.",
          "**No consolidated team invoice** — each account tops up and pays separately, and credit is neither transferable between accounts nor refundable.",
        ],
      },
      { t: 'h2', text: 'Where to do what' },
      {
        t: 'table',
        head: ['Task', 'CLI', 'Website'],
        rows: [
          ['See balance and VMs', '`devsky status`', 'The `/compte` page'],
          ['Start a VM', '`devsky start`', 'From the machine panel on the account page'],
          ['Stop, snapshot', '`devsky stop`, `devsky snapshot`', 'The `/compte` page'],
          ['Top up credit', '—', '`/compte`, “Add credit” (USDC or SOL)'],
          ['Switch account', '`devsky logout`, then `devsky login`', 'Sign out, then `/connexion`'],
        ],
      },
      {
        t: 'p',
        text: "The four questions behind the Boat organization pages each have their Devsky page below.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Shared VMs', desc: 'Sharing a machine: SSH access, keys, Unix users, limits.', href: '/docs/organizations/shared-vms' },
          { title: 'Which balance pays for a VM', desc: 'The session\'s account pays for everything; there is no wallet to switch.', href: '/docs/organizations/which-balance-pays' },
          { title: 'Seats, limits and caps', desc: 'No seats or plan: pay-as-you-go pricing, and a prepaid balance as the cap.', href: '/docs/organizations/seats-limits-caps' },
          { title: 'Move a personal plan in', desc: 'No plan to migrate: switch accounts and carry your files over.', href: '/docs/organizations/move-personal-plan' },
        ],
      },
    ],
  },

  {
    slug: 'organizations/shared-vms',
    group: 'Teams',
    title: 'Shared VMs',
    desc: 'No shared visibility or view-only access on Devsky: sharing happens inside the VM, through SSH keys and Unix users.',
    keywords: 'shared vms sandbox boat visibility access ssh root terminal view-only unshare share',
    blocks: [
      {
        t: 'p',
        text: "Boat distinguishes `shared` and `private` sandboxes with `owner`, `use` and `view` access. Devsky has none of that at platform level: a VM belongs to the account that started it. Another account sees it neither in `devsky status` nor on `/compte`, and can neither start it, stop it, nor restore from its snapshots. There is therefore no “look without touching”: every access to the machine goes through access inside the machine.",
      },
      { t: 'h2', text: 'What stands in for sharing' },
      {
        t: 'ul',
        items: [
          "**The lease root password** — randomly generated for each lease, it grants full root access. New lease, new password.",
          "**One SSH key per person** — place each teammate's public key in `/root/.ssh/authorized_keys`. Everyone authenticates with their own key; the password stays your fallback.",
          "**Separate Unix users** — create one account per person in the VM (`useradd`), with rights over their own files. This is the only per-person separation, and it lives inside the machine, not in Devsky.",
          "**The web terminal link** — it opens a root shell in the browser. Like the password, it is a complete secret, not a limited access.",
        ],
      },
      {
        t: 'table',
        head: ['Need', 'Devsky mechanism', 'Limit'],
        rows: [
          ['A teammate works on my VM', 'An SSH key placed in the VM, or the lease password.', 'Full access to the machine: files, secrets, services.'],
          ['They should only look', 'No platform equivalent. At best a Unix user without administrative rights.', 'Devsky provides no read-only view.'],
          ['Take their access away', 'Return the VM (`devsky stop` or snapshot): the next lease gets a fresh password.', 'Changing the password in the VM does not last: the next lease reapplies its own.'],
          ['Several people, one project', 'A shared Git repository, cloned into each person\'s VM.', 'Each VM bills its own account; snapshots are not shared.'],
        ],
      },
      { t: 'h2', text: 'Personal secrets in a shared VM' },
      {
        t: 'p',
        text: "Boat makes a sandbox private when it holds its creator's logins — Git tokens, AI connections, environment secrets — because a shell there lets anyone act as that person. Devsky detects nothing of the sort: if you installed your tokens under `/root`, anyone with a shell reads the same files as you. On a shared machine, compartmentalize yourself: one Unix user per person, sensitive files at `0600`, and preferably the team's own keys rather than yours.",
      },
      { t: 'h2', text: 'Who stops the machine' },
      {
        t: 'p',
        text: "The lease belongs to the owning account: `devsky stop` and `devsky snapshot` are issued from its session, in the CLI or on the website. A teammate inside the VM can stop a service, but cannot return the lease. Warn them before a snapshot: the command shuts the VM down. See `/docs/snapshots`.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Sharing the lease password means sharing root',
        text: "Prefer one SSH key per person: it is revoked by removing that key from `/root/.ssh/authorized_keys`, without touching anyone else's access. And do not confuse it with the account password, which also grants the balance and the snapshots.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Access', desc: 'SSH, the root password per lease, and the web terminal.', href: '/docs/access' },
          { title: 'Security overview', desc: 'KVM isolation, terminals and sessions, account and sharing.', href: '/docs/security' },
          { title: 'Snapshots', desc: 'Save the disk before returning the machine.', href: '/docs/snapshots' },
        ],
      },
    ],
  },

  {
    slug: 'organizations/which-balance-pays',
    group: 'Teams',
    title: 'Which balance pays for a VM',
    desc: 'No active wallet to switch: a VM bills the account whose session started it, from the first block to the last.',
    keywords: 'wallet balance pays billing account session active switch org boat',
    blocks: [
      {
        t: 'p',
        text: "On Boat, every sandbox bills a **wallet** — a personal account or an organization — and you can switch the active wallet or name one for a single creation. On Devsky there is only one balance per account, and the VM is attached to its account from `devsky start`: every block is charged to that balance, without exception and with no option to name another.",
      },
      { t: 'h2', text: 'The rules' },
      {
        t: 'ul',
        items: [
          "`devsky start` bills the **CLI session's account**. `devsky status` shows that account's e-mail: that is who pays. There is no `--org` flag and no account to designate at start.",
          "`devsky logout` changes nothing on the bill: the VM keeps running and keeps charging the same account, until it is stopped or the balance runs out.",
          "Another machine signed in to another account bills that other balance. Neither one “switches”: they are two independent accounts.",
          "A top-up credits the **account signed in on the website** at payment time. Afterwards the credit is neither transferable to another account nor refundable: check the displayed e-mail before validating a top-up.",
          "A VM restored from a snapshot bills the snapshot's owning account: restoring charges one block to that account.",
        ],
      },
      { t: 'h2', text: '“Switching wallet” today' },
      {
        t: 'table',
        head: ['Boat goal', 'Devsky reality'],
        rows: [
          ['Switch the CLI and keys to the organization', 'Switch session: `devsky logout`, then `devsky login` as the other account. The whole machine changes account; the old account\'s VMs keep running.'],
          ['Bill one sandbox to the organization without switching', 'Not possible as an option: start from a session of the target account (another terminal, or another machine signed in to that account).'],
          ['Pick the organization in the dashboard', 'No equivalent: `/compte` shows the signed-in account, its balance and its VMs.'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Check which account pays',
        code: `devsky status
# shows the session account's e-mail: its balance will be charged`,
      },
      { t: 'h2', text: 'A teammate cannot see my VM' },
      {
        t: 'table',
        head: ['Cause', 'Explanation and fix'],
        rows: [
          ['The VM is on your account', 'Normal Devsky behavior: an account sees only its own VMs. Give them SSH access to the machine, or recreate the VM on their account.'],
          ['They are looking at their own account', 'Their `devsky status` and `/compte` list their VMs. There is no “team” view to select.'],
          ['They have a link but no access', 'The terminal link and password belong to the current lease. A new lease issues new ones: hand over the current access details.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'The balance, the only “wallet”',
        text: "Balance = top-ups − billed blocks; the displayed remaining hours are that balance divided by $0.02. Details on `/docs/billing`.",
      },
    ],
  },

  {
    slug: 'organizations/seats-limits-caps',
    group: 'Teams',
    title: 'Seats, limits and caps',
    desc: 'No seats or monthly plan: $0.02/hour pay-as-you-go for everyone. The cap on an account is its prepaid balance.',
    keywords: 'seats limits caps plan pricing quota pool budget spending cap boat',
    blocks: [
      {
        t: 'p',
        text: "On Boat you pay one **seat per member** at the plan price, and each seat adds included time and limits. On Devsky there is no plan, no seat and no per-person price: one pay-as-you-go rate, **$0.02 per hour** in 30-minute blocks at $0.01, identical for every account. An account with no running VM pays nothing, and how many people stand behind a project does not change the unit price — each VM's blocks are charged to its own account.",
      },
      { t: 'h2', text: 'The actual limits' },
      {
        t: 'table',
        head: ['Limit', 'Value or mechanism'],
        rows: [
          ['VM size', 'Two profiles at start: large (30 vCPU / 15 GB) or small (4 vCPU / 8 GB), 200 GB of disk. No hot resize.'],
          ['Simultaneous VMs', 'Bound by free pool slots: one Debian and one Alpine, shared between all customers.'],
          ['VM lifetime', 'Unbounded as long as the balance covers the blocks.'],
          ['Starting', "Impossible below $0.01 of balance; a start fails cleanly when the chosen system's pool is full."],
          ['Top-up', 'From $0.02 to $1,000 per operation, in USDC or SOL.'],
        ],
      },
      { t: 'h2', text: 'The cap is the balance' },
      {
        t: 'p',
        text: "Boat caps each member's usage and concurrent sandboxes because one person could empty a shared wallet. On Devsky the prepaid balance plays that role for each account: it can never go negative, so an account can never spend more than was deposited. To cap a machine or a workstation, deposit only the intended budget — when it runs out, the VM stops at the end of the covered block. Note there is no warning before the final block: keep a margin if the machine must stay up.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Formula',
        code: `maximum spend of an account = its balance
VM hours ≈ balance / 0.02`,
      },
      { t: 'h2', text: 'Worked examples' },
      {
        t: 'table',
        head: ['Usage', 'Cost at $0.02/hour'],
        rows: [
          ['1 VM for 24 hours', '$0.48'],
          ['1 VM around the clock for 30 days', '$14.40'],
          ['1 shared VM around the clock, billed to the owning account', '$14.40 per month'],
          ['5 people, one round-the-clock VM each, on their own accounts', '$72.00 per month in total, no seat or team discount'],
        ],
      },
      {
        t: 'p',
        text: "These amounts are computed at the public rate, in whole 30-minute blocks. There is no team price: five people pay the real usage of five accounts, or the real usage of one shared VM billed to its owning account — with the access limits described on `/docs/organizations/shared-vms`.",
      },
      { t: 'h2', text: 'The only shared resource: the pool' },
      {
        t: 'p',
        text: "When every machine of the chosen system is taken, a start fails: retry a moment later, or start the other system. There is no per-minute start quota and no per-account concurrency cap beyond available slots. Details on `/docs/limits`.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'What does not exist',
        text: "No subscription to cancel, no seats to buy or free, no per-member caps, no `team_member_cap_reached`-style errors. An empty balance is the only guardrail — and it is enough to bound spending.",
      },
    ],
  },

  {
    slug: 'organizations/move-personal-plan',
    group: 'Teams',
    title: 'Move a personal plan in',
    desc: 'No plan to move on Devsky: no subscription, no target organization. Switching accounts and carrying your files over, step by step.',
    keywords: 'move personal plan migrate organization transfer account refund switch boat',
    blocks: [
      {
        t: 'p',
        text: "On Boat you can move your personal plan and sandboxes into an organization: the plan ends, the unused share of the month is refunded, and the personal wallet stays put. On Devsky none of that exists: **no plan** (no subscription, nothing to cancel), **no organization** to move into, and credit that is **neither transferable nor refundable**. This page describes what actually happens when you switch accounts.",
      },
      { t: 'h2', text: 'What does not move' },
      {
        t: 'table',
        head: ['Element', 'On Devsky today'],
        rows: [
          ['Plan or subscription', 'Nonexistent: billing stops when the VM stops, current block due.'],
          ['Balance', 'Attached to the account. It never expires, but it cannot be transferred or refunded.'],
          ['Running VM', 'Attached to its account until stopped. No transfer to another account.'],
          ['Snapshot', 'Attached to the account, restorable by it alone. No transfer between accounts.'],
        ],
      },
      { t: 'h2', text: 'Switching accounts in practice' },
      {
        t: 'steps',
        items: [
          { title: 'Keep the old account open', text: "Its VMs keep running — and billing its balance — even if this machine's CLI session switches to the other account. Stop them when you are ready." },
          { title: 'Create or sign in to the new account', text: 'Top it up on `/compte`, then run `devsky login` on the machine concerned.' },
          { title: 'Start a fresh VM', text: '`devsky start` creates a new lease: new password, new block charged to the new account.' },
          { title: 'Carry the files over', text: 'Through your Git repository (push before switching), or by copying VM-to-VM over SSH while both are running. A snapshot restores only on its owning account.' },
          { title: 'Shut the old side down', text: '`devsky snapshot` to keep the disk on the old account, otherwise `devsky stop`. The current block remains due.' },
        ],
      },
      { t: 'h2', text: 'Coming from Boat with an organization plan?' },
      {
        t: 'p',
        text: "There is no migration tool and no sandbox import: each person creates their account, tops it up, and rebuilds their environment — repository cloned into the VM, agent installed, secrets as environment variables. Start with `/docs/account` and `/docs/installation`.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Cancel nothing',
        text: "There is no subscription to cancel, so no deadline of that kind. But a started block is never refunded and a leftover balance cannot be recovered: leave it on the account — it does not expire, and the account can always serve again.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Account & login', desc: 'Sessions on the site and in the CLI, and switching accounts.', href: '/docs/account' },
          { title: 'Which balance pays for a VM', desc: "Each VM bills its session's account, with no switching.", href: '/docs/organizations/which-balance-pays' },
          { title: 'Snapshots', desc: 'Keep the disk before returning the machine.', href: '/docs/snapshots' },
        ],
      },
    ],
  },
];
