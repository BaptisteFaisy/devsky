/* Start here: overview, installation, machines and access. */

export default [
  {
    slug: '',
    group: 'Start',
    title: 'Overview',
    desc: 'Devsky documentation: warm KVM machines, the CLI, billing and the HTTP API.',
    keywords: 'devsky docs overview start',
    blocks: [],
  },

  {
    slug: 'installation',
    group: 'Start',
    title: 'Install the CLI',
    desc: 'One command installs devsky, adds ~/.local/bin to your PATH and signs this machine in.',
    keywords: 'install installation cli curl path macos linux windows wsl',
    blocks: [
      {
        t: 'p',
        text: "The `devsky` CLI is a self-contained shell script. The installer downloads it, checks that the response is really a script, installs it in `~/.local/bin` and adds that folder to your shell startup file once.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'macOS, Linux, Windows (WSL)',
        code: `curl -fsSL https://devsky-eta.vercel.app/install | sh`,
      },
      {
        t: 'p',
        text: 'On Windows, run this inside WSL. The CLI and every example in these docs assume a POSIX shell.',
      },
      { t: 'h2', text: 'What the installer does' },
      {
        t: 'steps',
        items: [
          {
            title: 'Downloads the script',
            text: 'The CLI is fetched from the Devsky server and written to `~/.local/bin/devsky`.',
          },
          {
            title: 'Checks the response',
            text: 'The file must start with a `#!/bin/sh` line before it is made executable, so an HTML error page never replaces your installation.',
          },
          {
            title: 'Makes the PATH permanent',
            text: 'The right startup file is detected — `.zshrc`, `.bashrc`, `.bash_profile`, `config.fish` or `.profile` — and the PATH line is added without duplicates.',
          },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Open a new terminal',
        text: 'The current shell has not read the updated PATH. If `devsky` is still not found, run `export PATH="$HOME/.local/bin:$PATH"` or open a new terminal.',
      },
      { t: 'h2', text: 'Manual install' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Without the installer',
        code: `mkdir -p ~/.local/bin
curl -fsSL https://r630-debian.tail3a8bdf.ts.net:8443/devsky/cli -o ~/.local/bin/devsky
chmod +x ~/.local/bin/devsky
export PATH="$HOME/.local/bin:$PATH"`,
      },
      { t: 'h2', text: 'Sign this machine in' },
      {
        t: 'p',
        text: 'Create an account from the terminal, or authorize this machine against the account you already use. `devsky login` opens the site, shows a short code and waits for you to approve the terminal. The session lasts 30 days.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky register          # create an account and sign in
devsky login             # or approve this machine with a code
devsky login --password  # no browser: e-mail and password in the terminal`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'One session per machine',
        text: 'Repeat `devsky login` on every computer you use. Sessions are independent, and `devsky logout` revokes only the local one.',
      },
      { t: 'h2', text: 'Check the installation' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `command -v devsky
devsky status`,
      },
      {
        t: 'p',
        text: '`devsky status` prints the signed-in account, the current lease and the next charge. If it says you are not signed in, go to [Account & login](/docs/account).',
      },
      { t: 'h2', text: 'Update or remove the CLI' },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky update            # download the latest CLI from the server
rm ~/.local/bin/devsky   # uninstall (the session file stays in ~/.devsky)`,
      },
      {
        t: 'p',
        text: 'The CLI warns you when the server has a newer version. `devsky update` is safe to run at any time; it replaces only the script.',
      },
    ],
  },

  {
    slug: 'machines',
    group: 'Start',
    title: 'Machines & OS',
    desc: 'What you get: a Debian 13 VM in large (30 vCPU / 15 GB) or small (4 vCPU / 8 GB) size, 200 GB SSD, from a pool of two warm slots.',
    keywords: 'machine specs cpu ram disk debian alpine os pool warm lifecycle',
    blocks: [
      {
        t: 'p',
        text: 'A Devsky machine is a full KVM virtual machine with root access. Machines are already running and suspended in a warm pool: starting one is a resume, not a boot, so the disk and the network are ready in under a second in the usual case.',
      },
      { t: 'h2', text: 'Specifications' },
      {
        t: 'kv',
        items: [
          ['Type', 'Dedicated KVM virtual machine, root access'],
          ['CPU', '30 vCPU (large) or 4 vCPU (small)'],
          ['RAM', '15 GB (large) or 8 GB (small)'],
          ['Disk', '200 GB SSD, both sizes'],
          ['OS', 'Debian 13 (default) or Alpine 3.25'],
          ['Installed', '`git`, `sudo`, OpenSSH server'],
          ['Access', 'Web terminal, or SSH with the lease password'],
          ['Billing', '0.01 $ per 30-minute block (0.02 $/hour)'],
          ['Duration', 'No cap while credit lasts; you stop it when you want'],
        ],
      },
      { t: 'h2', text: 'The warm pool' },
      {
        t: 'p',
        text: 'The pool holds **two machines in total**: one Debian and one Alpine. Each OS has its own warm slot, so an Alpine start does not wait for a Debian machine, and the other way around. When a machine is resumed, its disk is the one it had in the pool; when it is stopped, it goes back for the next lease.',
      },
      {
        t: 'note',
        kind: 'info',
        title: 'One machine per device by default',
        text: 'The pool is shared. A device can hold one active VM at a time; the whole pool caps at two active VMs. See [Limits](/docs/limits).',
      },
      { t: 'h2', text: 'Choose Debian or Alpine' },
      {
        t: 'p',
        text: 'Debian is the default. Your preference is written to `~/.devsky/settings` and synced to your account, so the site and your next start use the same system. `--os` overrides it for one start without changing the preference.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky settings                 # show the current choice
devsky settings alpine          # use Alpine for future starts (CLI)
devsky settings debian          # back to Debian
devsky start --size small       # 4 vCPU / 8 GB
devsky start --os alpine        # one Alpine start, preference unchanged`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'The OS is fixed for a lease',
        text: 'You cannot switch a running machine from Debian to Alpine. A snapshot keeps the OS of the machine that created it; a restore starts a fresh VM with that same image.',
      },
      { t: 'h2', text: 'Lifecycle' },
      {
        t: 'steps',
        items: [
          { title: 'Start', text: '`devsky start` resumes a suspended machine, sets a fresh password and bills the first 30-minute block.' },
          { title: 'Use', text: 'Work through the web terminal, SSH, or `devsky connect "command"`. The machine stays up until you stop it or the credit runs out.' },
          { title: 'Stop', text: '`devsky stop` suspends the machine and returns it to the pool. The block in progress is not refunded.' },
          { title: 'Snapshot', text: '`devsky snapshot` copies the disk, shuts the machine down and frees the slot. The snapshot is private to your account.' },
          { title: 'Restore', text: '`devsky restore <id>` starts a fresh machine from the saved disk and bills one block.' },
        ],
      },
      { t: 'h2', text: 'What is installed' },
      {
        t: 'p',
        text: 'The images are deliberately minimal: `git`, `sudo` and the SSH server. Debian uses `apt`, Alpine uses `apk`; install your language runtime, agent or build tools inside the VM. Nothing else is preloaded.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Inside the VM',
        code: `# Debian
sudo apt-get update && sudo apt-get install -y nodejs npm

# Alpine
sudo apk add nodejs npm`,
      },
      { t: 'h2', text: 'Disk and persistence' },
      {
        t: 'p',
        text: 'A stopped machine is not a private save: it returns to the shared pool. Use `devsky snapshot` when you need to keep the disk, and restore it later. There is no automatic backup, and the password is not part of a snapshot: a restored VM gets a new lease password.',
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Do not leave secrets behind',
        text: 'Treat the disk as disposable. Store long-lived keys outside the VM, or snapshot and restore only the work you need. See [Security](/docs/security).',
      },
    ],
  },

  {
    slug: 'access',
    group: 'Reference',
    title: 'Terminal & SSH',
    desc: 'Open the web terminal, connect over SSH with the lease password, and understand Tailscale and the public jump host.',
    keywords: 'access terminal web ssh password tailscale root connect',
    blocks: [
      {
        t: 'p',
        text: 'Every start prints three ways to reach the machine: a web terminal link, an IP address with a password, and an SSH command. The web terminal needs nothing installed; SSH is there when you want your own tools.',
      },
      { t: 'h2', text: 'Web terminal' },
      {
        t: 'p',
        text: '`devsky connect` opens the terminal link from the current lease, or prints it again. It is a full shell in the browser over ttyd and SSH, with no client setup. Treat the link as a secret: anyone who has it can reach the running machine.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky connect              # open the web terminal
devsky connect              # run again to print IP and password
devsky status               # remind yourself which VM is active`,
      },
      { t: 'h2', text: 'SSH' },
      {
        t: 'p',
        text: 'The username is `devsky`, with passwordless `sudo`. The password is generated for each lease, applied inside the VM and printed by `devsky start` or `devsky terminal`. It changes at the next lease; do not save it as a long-term credential.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'From your machine',
        code: `ssh devsky@192.168.122.201
# password: the one printed by devsky start / devsky terminal

# Lost it? Reset it inside the running VM:
devsky terminal 1`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Alpine names',
        text: 'Alpine machines are named `alpine-warm-N`. Target them with the full name: `devsky terminal alpine-warm-1`.',
      },
      { t: 'h2', text: 'Tailscale and the jump host' },
      {
        t: 'p',
        text: 'When Tailscale is available, the CLI installs it on first use and joins the Devsky tailnet, so SSH can use `devsky@warm-1.<tailnet>` directly. If your device is already on another tailnet, use the web terminal instead of the printed jump host: the public jump is for the CLI and is not opened to customer devices. `DEVSKY_SSH_HOST` overrides the jump host if you run your own relay.',
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'No public SSH port',
        text: 'The VMs are not reachable directly from the internet. The web terminal and the CLI tunnel are the supported paths; do not expect the private `192.168.122.x` address to work from your laptop.',
      },
      { t: 'h2', text: 'VS Code and other clients' },
      {
        t: 'p',
        text: 'Any SSH client works with the address and password above, including VS Code Remote-SSH. Use the web terminal if you only need a quick command; use SSH when you need port forwarding, an editor or a long-running session.',
      },
      {
        t: 'cards',
        items: [
          { title: 'Troubleshooting', desc: 'Connection refused, wrong password, pool errors.', href: '/docs/help' },
          { title: 'Machines & OS', desc: 'Specs, lifecycle and what is installed.', href: '/docs/machines' },
          { title: 'CLI reference', desc: 'All commands and environment variables.', href: '/docs/cli' },
        ],
      },
    ],
  },
];
