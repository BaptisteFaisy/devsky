/* Reference pages: CLI, HTTP API and limits. */

export default [
  {
    slug: 'cli',
    group: 'Reference',
    title: 'CLI reference',
    desc: 'Every devsky command, the session model, OS settings, aliases and environment variables.',
    keywords: 'cli reference commands start stop snapshot restore status login settings environment',
    blocks: [
      {
        t: 'p',
        text: 'The CLI keeps your session and current lease in `~/.devsky`, talks to the Devsky API over HTTPS, and prints the lease details: name, IP, password, terminal link and SSH command. It never stores your website password.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Install and sign in',
        code: `curl -fsSL https://devsky-eta.vercel.app/install | sh
devsky login`,
      },
      { t: 'h2', text: 'Commands' },
      {
        t: 'table',
        head: ['Command', 'What it does'],
        rows: [
          ['devsky register', 'Create an account from the terminal and open a session.'],
          ['devsky login', 'Open the site, show a code and wait for terminal approval.'],
          ['devsky login --password', 'Sign in with e-mail and password, without a browser.'],
          ['devsky logout', 'Revoke the local session.'],
          ['devsky settings [os]', 'Show or set the default OS (`debian` or `alpine`).'],
          ['devsky start [--os OS]', 'Start a VM; the first 30-minute block is billed.'],
          ['devsky terminal <n|name>', 'SSH into an already running VM; starts and bills nothing.'],
          ['devsky connect', 'Open the web terminal and print the lease details.'],
          ['devsky connect "cmd"', 'Run one command inside the current VM.'],
          ['devsky stop [n|name]', 'Stop a VM and return it to the pool; the current block stays due.'],
          ['devsky snapshot [n|name]', 'Save the disk, shut the VM down and free the machine.'],
          ['devsky snapshots', 'List the snapshots saved for the account.'],
          ['devsky restore [id]', 'Restore a snapshot into a fresh VM; billed one block.'],
          ['devsky status', 'Show the account, active lease, IP and next charge.'],
          ['devsky update', 'Download the latest CLI from the server.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Aliases',
        text: '`create`, `new` and `up` are accepted for `start`; `disable` and `rm` for `stop`; `vm` for `terminal`. `devsky help` prints the short list.',
      },
      { t: 'h2', text: 'Session model' },
      {
        t: 'p',
        text: '`devsky login` creates a device code, opens the site and waits. Once you approve the terminal, the CLI receives a token valid for 30 days and writes it to `~/.devsky/auth` with mode `0600`. The file also stores the site token used for billing. Repeat the login on every computer; sessions are independent.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky register          # new account, signed in immediately
devsky login             # existing account, browser approval
devsky login --password  # existing account, no browser
devsky logout            # revoke this machine's session`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Protect the auth file',
        text: '`~/.devsky/auth` is a credential. Do not commit it, paste it into a chat or copy it to an untrusted machine. Use `devsky logout` if it may have leaked.',
      },
      { t: 'h2', text: 'Start and stop' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky start                 # Debian 13 (the saved preference)
devsky start --os alpine     # Alpine 3.25, just this once
devsky status                # lease, balance and next charge
devsky stop                  # stop the current VM
devsky stop warm-1           # stop a specific VM`,
      },
      {
        t: 'p',
        text: 'On a device, one VM can be active at a time. To run several machines, sign in from several devices or use the dashboard; the pool caps at ten active VMs in total. The full rules are in [Limits](/docs/limits).',
      },
      { t: 'h2', text: 'Choose the OS' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky settings              # OS: debian
devsky settings alpine       # save Alpine for future starts
devsky settings debian       # back to Debian`,
      },
      {
        t: 'p',
        text: 'The preference is stored in `~/.devsky/settings` and sent to the site when the terminal is signed in. The site dashboard offers the same selector. `--os` overrides it for one start.',
      },
      { t: 'h2', text: 'Snapshots' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky snapshot              # save the current VM, free the machine
devsky snapshots             # list saved snapshots
devsky restore <id>          # fresh VM from a snapshot (one block)`,
      },
      {
        t: 'p',
        text: 'Snapshots are per account and capped at three; the oldest is pruned when a fourth is saved. See [Snapshots](/docs/snapshots).',
      },
      { t: 'h2', text: 'Environment variables' },
      {
        t: 'table',
        head: ['Variable', 'Effect'],
        rows: [
          ['DEVSKY_URL', 'Override the API base URL.'],
          ['DEVSKY_SITE', 'Override the site URL used for billing and snapshots.'],
          ['DEVSKY_KEY', 'Use an admin key instead of a session (operators only).'],
          ['DEVSKY_AUTH', 'Path to the session file (default `~/.devsky/auth`).'],
          ['DEVSKY_STATE', 'Path to the current lease file.'],
          ['DEVSKY_STATE_DIR', 'Directory for per-VM lease files.'],
          ['DEVSKY_SETTINGS', 'Path to the OS preference file.'],
          ['DEVSKY_CLIENT_FILE', 'Path to the stable device identifier.'],
          ['DEVSKY_OPEN=0', 'Print the login URL instead of opening a browser.'],
          ['DEVSKY_SSH_HOST', 'Override the SSH jump host (`host[:port]`).'],
          ['DEVSKY_TAILNET', 'Override the tailnet suffix used for direct SSH.'],
          ['DEVSKY_NO_UPDATE_CHECK=1', 'Skip the daily version check (CI, scripts).'],
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Scripts and cron',
        text: 'Set `DEVSKY_NO_UPDATE_CHECK=1` and `DEVSKY_AUTH=/path/to/auth` to reuse a session without a browser. The CLI is a POSIX shell script, so it runs in any Linux CI image.',
      },
    ],
  },

  {
    slug: 'api',
    group: 'Reference',
    title: 'HTTP API',
    desc: 'The endpoints behind the CLI: pool state, authenticated exec and stop, and the account routes used for billing.',
    keywords: 'api http curl token authentication exec stop status errors',
    blocks: [
      {
        t: 'p',
        text: 'The CLI is the supported client. The HTTP endpoints below are the ones it uses, and they are useful for scripts and dashboards, but their shapes can evolve. There is no typed SDK yet.',
      },
      { t: 'h2', text: 'Base URLs' },
      {
        t: 'table',
        head: ['Surface', 'Base URL', 'Used for'],
        rows: [
          ['Site', 'https://devsky-eta.vercel.app', 'Billing, account, snapshots, device approval'],
          ['Pool API', 'https://r630-debian.tail3a8bdf.ts.net:8443/devsky', 'Live pool state, exec, VM stop'],
        ],
      },
      { t: 'h2', text: 'Authentication' },
      {
        t: 'p',
        text: 'The CLI stores two values in `~/.devsky/auth`: `token=` for the pool API and `site_token=` for the site account routes. Send either as `Authorization: Bearer <value>`. Pool tokens last 30 days; site tokens are the account session. Never expose them in a browser or a public repository.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `export DEVSKY_API=https://r630-debian.tail3a8bdf.ts.net:8443/devsky
export DEVSKY_TOKEN=$(sed -n 's/^token=//p' ~/.devsky/auth)
export DEVSKY_SITE_TOKEN=$(sed -n 's/^site_token=//p' ~/.devsky/auth)`,
      },
      { t: 'h2', text: 'Pool API' },
      {
        t: 'table',
        head: ['Method and path', 'Auth', 'Result'],
        rows: [
          ['GET /', 'No', 'Service status, pool counters and limits.'],
          ['GET /api/vms', 'No', 'Every pool machine, its state, IP, OS and lease.'],
          ['GET /api/me', 'Bearer', 'The account behind the token.'],
          ['POST /api/exec', 'Bearer', 'Run a command in a leased VM; plain-text output.'],
          ['POST /api/vm/stop', 'Bearer', 'Stop a VM and release its slot.'],
        ],
      },
      {
        t: 'p',
        text: '`POST /api/exec` reads the raw command from the request body and expects the VM name in the `X-Devsky-VM` header. It returns `text/plain`; the exit code is in `X-Devsky-Rc`. Commands have 60 seconds to finish.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Run a command',
        code: `printf 'uname -a' | curl -sS -X POST "$DEVSKY_API/api/exec" \\
  -H "Authorization: Bearer $DEVSKY_TOKEN" \\
  -H "X-Devsky-VM: warm-1" --data-binary @-

# Stop the VM and release its slot
curl -sS -X POST "$DEVSKY_API/api/vm/stop" \\
  -H "Authorization: Bearer $DEVSKY_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"warm-1"}'`,
      },
      { t: 'h2', text: 'Account routes' },
      {
        t: 'p',
        text: 'These routes live on the site and are what `devsky start`, `stop`, `status` and the snapshot commands call. They handle credit and the lease record; the pool API only runs the machine.',
      },
      {
        t: 'table',
        head: ['Method and path', 'Body', 'Result'],
        rows: [
          ['POST /api/cli/start', '`{"os":"alpine"}`', 'Start a VM, bill one block, return the lease.'],
          ['POST /api/cli/stop', '`{"name":"warm-1"}`', 'Stop the VM; the current block stays due.'],
          ['GET /api/cli/status', '—', 'Balance, hours left and active VM count.'],
          ['POST /api/cli/snapshot', '`{"name":"warm-1"}`', 'Save the disk and free the machine.'],
          ['GET /api/cli/snapshots', '—', 'Snapshots saved for the account.'],
          ['POST /api/cli/restore', '`{"snapshot":"snap-…"}`', 'New VM from a snapshot, billed one block.'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Starting through the pool API does not bill',
        text: 'Use `devsky start` or `POST /api/cli/start` so the 30-minute block is charged and the lease is recorded. Calling `/api/vm/start` directly bypasses the account ledger and is not supported.',
      },
      { t: 'h2', text: 'Errors' },
      {
        t: 'table',
        head: ['Status', 'Meaning'],
        rows: [
          ['400', 'Bad JSON, missing name or unknown OS.'],
          ['401', 'Missing or expired token; run `devsky login`.'],
          ['402', 'Insufficient balance; top up on `/compte`.'],
          ['404', 'Unknown VM or route.'],
          ['409', 'Machine already running or code already approved.'],
          ['413', 'Body larger than 8 KB.'],
          ['429', 'Pool full, cooldown or too many requests.'],
          ['502 / 503', 'Pool API or site temporarily unavailable; retry.'],
        ],
      },
      {
        t: 'p',
        text: 'Errors are JSON with an `error` field, except `/api/exec`, which returns the command output as text and the exit code in `X-Devsky-Rc`. The API sends `Access-Control-Allow-Origin: *` for these endpoints.',
      },
    ],
  },

  {
    slug: 'limits',
    group: 'Reference',
    title: 'Limits',
    desc: 'Pool size, per-device concurrency, cooldowns, token lifetime and request limits.',
    keywords: 'limits quotas pool concurrent cooldown rate token snapshot',
    blocks: [
      {
        t: 'p',
        text: 'The pool is shared and fixed at ten machines. These are the hard limits enforced by the API and the site; a limit error is a normal answer, not a bug.',
      },
      { t: 'h2', text: 'Pool and concurrency' },
      {
        t: 'table',
        head: ['Limit', 'Value'],
        rows: [
          ['Machines in the pool', '10 in total'],
          ['Debian machines', '5'],
          ['Alpine machines', '5'],
          ['Active VMs, all accounts', '10'],
          ['Active VMs per device', '1'],
          ['Active VMs per IP', '10'],
          ['Claim cooldown, per device', '60 seconds'],
        ],
      },
      {
        t: 'p',
        text: 'One device may hold one VM at a time. To run several machines, use several devices or start them from the dashboard; the pool itself still caps at ten. If every matching machine is leased, `devsky start` returns a pool error and the API refills the pool as soon as a slot is free.',
      },
      { t: 'h2', text: 'Billing limits' },
      {
        t: 'table',
        head: ['Limit', 'Value'],
        rows: [
          ['Minimum billing unit', 'One 30-minute block'],
          ['Block price', '0.01 $'],
          ['Hourly price', '0.02 $'],
          ['Maximum duration', 'None while credit lasts'],
          ['Refund for a partial block', 'None'],
          ['Minimum top-up', '0.02 $'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'The current block is not refunded',
        text: 'Stopping after five minutes ends the VM but keeps the block due. A VM with no credit left is stopped automatically at the next block boundary. See [Billing](/docs/billing).',
      },
      { t: 'h2', text: 'Sessions and requests' },
      {
        t: 'table',
        head: ['Limit', 'Value'],
        rows: [
          ['CLI token lifetime', '30 days'],
          ['Device code lifetime', '10 minutes'],
          ['Device poll interval', '2 seconds'],
          ['Device code requests', '10 per minute per IP'],
          ['Request body', '8 KB maximum'],
          ['Command timeout', '60 seconds'],
          ['Snapshots per account', '3 (oldest pruned)'],
        ],
      },
      {
        t: 'p',
        text: 'Login, registration and device approval are also rate-limited per IP. If you hit a 429, wait for the `retry_in` value in the response before trying again.',
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Limits can change',
        text: 'The pool size and quotas are operational settings. The values above describe the current deployment; a change is announced in the dashboard rather than through a breaking API change.',
      },
    ],
  },
];
