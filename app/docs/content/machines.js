/* Machines: the single Devsky size, pre-installed tools, changing size,
   virtualization and fail-fast starts. Adapted from the Machines section
   structure of docs.boat.dev to what Devsky actually ships: one fixed
   size, minimal Debian 13 / Alpine 3.25 images, and a warm pool that
   refuses quickly when no machine of the requested OS is ready. */

export default [
  {
    slug: 'machines',
    group: 'Machines',
    title: 'Sizes',
    desc: 'Two machine sizes — 30 vCPU / 15 GB or 4 vCPU / 8 GB, both with 200 GB of disk at $0.02/h — and how to choose one at start.',
    keywords: 'machines sizes specs cpu ram memory disk vcpu size type',
    blocks: [
      {
        t: 'p',
        text: 'Devsky has **two normal VM sizes**, chosen at start: `large` (30 vCPU, 15 GB) and `small` (4 vCPU, 8 GB). Both are the same KVM virtual machine with 200 GB of disk, billed $0.01 per 30-minute block ($0.02/h) for as long as it runs. Debian 13 is the default; Alpine 3.25 remains available through the CLI.',
      },
      {
        t: 'table',
        head: ['Size', 'Per hour', 'CPU', 'RAM', 'Disk'],
        rows: [
          ['Devsky large (default)', '**$0.02** — billed $0.01 per 30-min block', '30 vCPU', '15 GB', '200 GB SSD'],
          ['Devsky small', '**$0.02** — billed $0.01 per 30-min block', '4 vCPU', '8 GB', '200 GB SSD'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky start                 # Debian 13, the default
devsky start --os alpine     # Alpine 3.25 instead
devsky settings alpine       # …or make Alpine your default`,
      },
      {
        t: 'ul',
        items: [
          'There are two sizes, not a free-form one. If a job outgrows 15 GB of RAM, choose `large`; if 8 GB is enough, `small` leaves more room for another VM on the host. Read [Choose a size](/docs/machines/change-size).',
          'The size is passed with `devsky start --size large|small` and the site selector. It cannot be changed while the VM is running.',
          'All machines are x86_64. No size has a GPU.',
          '“Disk” is the size of the formatted filesystem your files live on. Run `df -h /` in the machine to see the live figure — a fresh Debian machine measured here used about 1.1 GB of its 200 GB.',
          'The operating system is fixed for the life of a running machine. To switch OS, stop (or snapshot) and start again — see [Change size](/docs/machines/change-size).',
          'For pool caps and quotas, see [Limits](/docs/limits).',
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'RAM is the real ceiling',
        text: '15 GB (large) leaves room for real builds; 8 GB (small) is enough for a service, a light database or a coding agent. Watch `free -h` during heavy builds, and remember Alpine starts lighter than Debian if memory is tight.',
      },
      { t: 'h2', text: 'What every machine has' },
      {
        t: 'p',
        text: 'Each machine is a full Linux virtual machine with its own kernel — not a shared container.',
      },
      {
        t: 'table',
        head: ['Feature', 'What you get'],
        rows: [
          ['OS', 'Debian 13 (systemd) or Alpine 3.25 (OpenRC), chosen per start. Read [Pre-installed tools](/docs/machines/tools).'],
          ['Root and sudo', 'You work as the user `devsky`, in `/home/devsky`. The password is issued fresh at each start; passwordless `sudo` gives full root.'],
          ['Services', 'Debian: real `systemd` services, timers, `journalctl`. Alpine: OpenRC (`rc-service`, `rc-update`) instead.'],
          ['Containers', 'Docker is **not** pre-installed. With root you can install it; it then runs on the machine’s own kernel.'],
          ['Network', 'Private machine address reached over SSH (jump host or your tailnet) and a web terminal in the browser. There is no dedicated public IP.'],
          ['GPU', 'None. Graphics run on the CPU; there is no accelerated display.'],
          ['Nested virtualization', '`/dev/kvm` is present on a fresh Debian machine (checked). Read [Virtualization](/docs/machines/virtualization).'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Inside the machine',
        code: `nproc        # 30
free -h      # about 15 GB of RAM
df -h /      # 200 GB disk`,
      },
      { t: 'h2', text: 'Learn more' },
      {
        t: 'cards',
        items: [
          {
            title: 'Pre-installed tools',
            desc: 'Minimal images: git, SSH and sudo are there; everything else you install yourself.',
            href: '/docs/machines/tools',
          },
          {
            title: 'Change size',
            desc: 'There is no resize — but you can change the OS, snapshot the disk, or add a second machine.',
            href: '/docs/machines/change-size',
          },
          {
            title: 'Virtualization',
            desc: 'Run nested KVM/QEMU inside your machine: /dev/kvm, the vmx flag, and the caveats.',
            href: '/docs/machines/virtualization',
          },
          {
            title: 'Fail fast when no machine is free',
            desc: 'Starts never queue: no ready machine means an immediate refusal, and no charge.',
            href: '/docs/machines/fail-fast',
          },
        ],
      },
      { t: 'h2', text: 'Related' },
      {
        t: 'ul',
        items: [
          '[Quickstart](/get-started) — install the CLI and start your first machine.',
          '[Billing](/docs/billing) — blocks, top-ups and what happens when credit runs out.',
          '[Snapshots](/docs/snapshots) — keep a disk and restore it into a fresh machine.',
          '[Limits](/docs/limits) — pool size, concurrency and quotas.',
        ],
      },
    ],
  },

  {
    slug: 'machines/tools',
    group: 'Machines',
    title: 'Pre-installed tools',
    desc: 'Both images are deliberately minimal: git, an SSH server and passwordless sudo are ready; Node, Docker, compilers and coding agents are yours to install.',
    keywords: 'tools preinstalled packages git ssh sudo apt apk node python docker install',
    blocks: [
      {
        t: 'p',
        text: 'Every machine starts from one of two minimal images — Debian 13 or Alpine 3.25 — with only what is needed to connect and work: a base system, `git`, an SSH server and passwordless `sudo`. There are **no pre-installed language runtimes, Docker, or coding agents**; you install what your project needs, as root, the normal way.',
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'No coding agents pre-installed',
        text: 'Unlike the landing-page shorthand, a fresh machine has no `claude`, `codex`, `opencode` or `pi` command until you install one. Install Node.js first if your agent ships as an npm package, then install the agent and sign in with your own credentials.',
      },
      { t: 'h2', text: 'Root and sudo' },
      {
        t: 'ul',
        items: [
          'You work as the user `devsky`, in `/home/devsky`.',
          'The password is generated fresh for each start and printed by `devsky start`; `sudo` needs no password and gives full root.',
          'Install more with `sudo apt install -y <package>` on Debian, or `sudo apk add <package>` on Alpine.',
        ],
      },
      { t: 'h2', text: 'What is already there' },
      {
        t: 'p',
        text: 'Measured on a fresh Debian 13 machine (2026-12-10). Run `<tool> --version` in your machine for the live value — images are rebuilt and the list can change.',
      },
      {
        t: 'table',
        head: ['Tool', 'Debian 13', 'Notes'],
        rows: [
          ['`git`', 'Present (2.47.3)', 'Clone and push your repositories.'],
          ['`python3`', 'Present', 'Part of the Debian base. No pip/venv extras are promised — install what you need.'],
          ['`curl`', 'Present', 'Fetch installers and APIs.'],
          ['OpenSSH server', 'Present', 'Root login uses the per-start password shown by `devsky start`.'],
          ['`sudo`', 'Present, passwordless', 'You are in the sudo group; `sudo -n true` succeeds.'],
          ['Web terminal', 'Served by Devsky', 'A browser shell with no guest install required; see the CLI start output.'],
          ['Node.js / npm', 'Not installed', '`sudo apt install -y nodejs npm` (Debian) or `sudo apk add nodejs npm` (Alpine).'],
          ['Docker', 'Not installed', 'Installable with root; then it runs on the machine’s own kernel. 15 GB of RAM is the practical limit.'],
          ['Compilers (`gcc`, …)', 'Not installed', '`sudo apt install -y build-essential` on Debian, `build-base` on Alpine.'],
          ['Coding agents', 'Not installed', 'Install your agent of choice and sign in with your own account.'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Check what your machine has',
        code: `cat /etc/os-release
git --version
for c in docker node python3 gcc; do command -v "$c" || echo "$c: absent"; done`,
      },
      { t: 'h2', text: 'Installing on Alpine' },
      {
        t: 'p',
        text: 'Alpine is the same idea with a smaller base: `git`, SSH and sudo are pre-installed, everything else comes from `apk`. Two differences bite: Alpine has no `systemd` (use OpenRC service commands), and `musl`-based Alpine will not run some prebuilt glibc binaries as-is.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Alpine 3.25',
        code: `sudo apk update
sudo apk add git curl build-base nodejs npm`,
      },
      { t: 'h2', text: 'Keeping what you install' },
      {
        t: 'p',
        text: 'Packages live on the machine disk, so they survive exactly as long as the disk does. A snapshot keeps the disk for a later restore — see [Snapshots](/docs/snapshots). A plain `devsky stop` returns the machine to the pool: do not rely on it keeping your files or installs.',
      },
      {
        t: 'p',
        text: 'For repeatable setups, script the installs in your repository and run the script after each start, or snapshot once the machine is configured and restore from that snapshot.',
      },
    ],
  },

  {
    slug: 'machines/change-size',
    group: 'Machines',
    title: 'Change size',
    desc: 'Choose large (30 vCPU / 15 GB) or small (4 vCPU / 8 GB) at start, and switch between them by stopping and starting a new lease.',
    keywords: 'change size resize bigger smaller upgrade os debian alpine switch',
    blocks: [
      {
        t: 'p',
        text: 'A Devsky machine cannot be resized while it runs. The size is chosen at start — `large` (30 vCPU, 15 GB RAM, 200 GB disk) or `small` (4 vCPU, 8 GB RAM, 200 GB disk) — and a saved VM resumes with the size recorded on its disk. To switch, stop the lease (or snapshot the disk) and start the size you want.',
      },
      {
        t: 'note',
        kind: 'info',
        title: 'No resize, no --type',
        text: 'Commands such as `devsky start --type large` do not exist on Devsky: unknown options are rejected. The start-time choice is `--os debian|alpine` only.',
      },
      { t: 'h2', text: 'Change the operating system' },
      {
        t: 'steps',
        items: [
          {
            title: 'Keep the disk first (optional)',
            text: '`devsky snapshot` saves the current disk and stops the machine. The snapshot restores only onto the same OS, so it is your way back to this system — not a conversion to the other one.',
          },
          {
            title: 'Stop the machine',
            text: '`devsky stop` ends the lease. The current 30-minute block stays due; no later block is charged.',
          },
          {
            title: 'Start on the other OS',
            text: '`devsky start --os alpine` for one start, or `devsky settings alpine` to make it the default for future starts.',
          },
          {
            title: 'Reinstall your tools',
            text: 'The new machine starts from the other OS image. Re-run your setup — see [Pre-installed tools](/docs/machines/tools).',
          },
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky snapshot                  # optional: keep this disk
devsky stop                      # end the current machine
devsky start --os alpine         # fresh Alpine 3.25 machine
devsky settings alpine           # …or make Alpine the default`,
      },
      { t: 'h2', text: 'What carries over, and what does not' },
      {
        t: 'table',
        head: ['Move', 'Disk', 'Machine and password'],
        rows: [
          ['Stop, then start (same OS)', 'Not guaranteed — a plain stop returns the machine to the pool', 'Fresh lease, fresh password'],
          ['Snapshot, then `devsky restore`', 'Kept — restored onto a free machine of the same OS', 'New machine name and password; snapshot stays available'],
          ['Start with the other `--os`', 'Not carried over', 'Fresh machine from the other OS image'],
        ],
      },
      { t: 'h2', text: 'Need more than one machine’s worth?' },
      {
        t: 'ul',
        items: [
          'Run a **second machine** in parallel and split the work across both; each is billed per 30-minute block.',
          'Reduce memory pressure instead: Alpine starts lighter, and closing spare processes often beats any resize that does not exist.',
          'Push work to git before stopping — a snapshot is a disk copy, not a backup service.',
        ],
      },
      { t: 'h2', text: 'Cost' },
      {
        t: 'p',
        text: 'The price does not depend on the OS: every start bills the first $0.01 block, then $0.01 every 30 minutes while the machine runs. A snapshot sitting idle bills nothing. See [Billing](/docs/billing) and [Snapshots](/docs/snapshots).',
      },
    ],
  },

  {
    slug: 'machines/virtualization',
    group: 'Machines',
    title: 'Virtualization',
    desc: 'Every Devsky machine is a full KVM virtual machine with its own kernel and /dev/kvm present, so nested QEMU/KVM guests and emulators can run inside it — within 15 GB of RAM.',
    keywords: 'virtualization kvm nested qemu firecracker android emulator dev kvm vmx',
    blocks: [
      {
        t: 'p',
        text: 'Nested virtualization works on Devsky machines: `/dev/kvm` is present, so QEMU/KVM guests — and tools built on them — can run inside your machine at hardware speed instead of falling back to emulation.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Inside the machine',
        code: `test -e /dev/kvm && echo "KVM available"
grep -m1 flags /proc/cpuinfo | grep -o -E 'vmx|svm' | head -1`,
      },
      {
        t: 'p',
        text: 'Checked on a fresh Debian 13 machine (2026-12-10): `/dev/kvm` exists, the CPU exposes the `vmx` flag, and the `kvm_intel` module is loaded. Run the same check on Alpine before relying on it — device presence is a property of the image in front of you.',
      },
      { t: 'h2', text: 'Where your machine runs' },
      {
        t: 'p',
        text: 'Each machine is a full virtual machine on the Devsky host, created with the host CPU passed through (`host-passthrough`): you see the host’s virtualization extensions and a kernel of your own. The 30 vCPUs are virtual CPUs sharing host compute, not eight dedicated physical cores.',
      },
      {
        t: 'ul',
        items: [
          'Containers are not nesting: Docker inside the machine runs on the guest kernel, which is exactly the isolation a VM gives you.',
          'If `/dev/kvm` is absent, QEMU still runs — in pure emulation, much slower. Treat a missing device as “no hardware acceleration here”.',
          'RAM is the practical limit for nested guests: the machine has 15 GB in total, and the guest OS already has first claim on it.',
        ],
      },
      { t: 'h2', text: 'Run the Android emulator' },
      {
        t: 'p',
        text: 'The usual headless Android emulator flow works from any machine with `/dev/kvm` — the emulator wants roughly 3 GB of RAM by itself, which now leaves plenty of headroom in a 15 GB machine. Give the AVD a sensible memory size and treat this as an experiment, not a tested Devsky recipe.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Debian 13 inside the machine (adapted flow)',
        code: `test -e /dev/kvm || { echo "No KVM on this machine: the emulator cannot start here."; exit 1; }
sudo apt-get install -y openjdk-17-jre-headless unzip
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 ANDROID_HOME=$HOME/android
mkdir -p $ANDROID_HOME/cmdline-tools && cd /tmp
curl -fsSLo clt.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
unzip -q clt.zip -d $ANDROID_HOME/cmdline-tools && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest
SDK=$ANDROID_HOME/cmdline-tools/latest/bin
yes | $SDK/sdkmanager --licenses >/dev/null
$SDK/sdkmanager "platform-tools" "emulator" "system-images;android-34;google_apis;x86_64"
echo no | $SDK/avdmanager create avd -n phone -k "system-images;android-34;google_apis;x86_64" -d pixel_6
$ANDROID_HOME/emulator/emulator -memory 2048 -avd phone -no-window -no-audio -gpu swiftshader_indirect &
$ANDROID_HOME/platform-tools/adb wait-for-device
$ANDROID_HOME/platform-tools/adb exec-out screencap -p > screen.png`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Untested on Devsky',
        text: 'This script is the standard command-line-tools flow, adapted (sudo, smaller emulator memory). It has not been measured end-to-end on a Devsky machine; the `/dev/kvm` check above is the part verified here.',
      },
    ],
  },

  {
    slug: 'machines/fail-fast',
    group: 'Machines',
    title: 'Fail fast when no machine is free',
    desc: 'Devsky starts never queue: if no machine of your OS is ready, devsky start refuses immediately — nothing starts, nothing is billed, and the pool refills in the background.',
    keywords: 'fail fast pool empty no machine available retry 503 queue waiting',
    blocks: [
      {
        t: 'p',
        text: 'This page is about **machine availability**: what happens when every ready machine is already leased. (It is not about a setup script failing — Devsky has no setup-script step.)',
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Fail-fast is the only mode',
        text: 'There is no `--fail-fast` flag to pass, because there is no waiting mode to opt out of. `devsky start` looks for a ready machine of the requested OS; if there is none, it answers immediately instead of queueing you behind other customers.',
      },
      { t: 'h2', text: 'How a start works' },
      {
        t: 'p',
        text: 'The pool keeps machines already booted and paused, ready to resume. A successful start is a resume of a ready machine — a fraction of a second — never a fresh boot on the critical path. That is also why a start can only succeed when a ready machine exists.',
      },
      {
        t: 'table',
        head: ['Result', 'What it means'],
        rows: [
          ['Started', 'A ready machine of your OS was resumed and leased to you. The first $0.01 block is billed.'],
          ['Refused — no machine ready', 'Nothing started and **nothing was billed**. The pool starts refilling in the background; retry in a few seconds or start the other OS.'],
          ['Refused — pool at capacity', 'Both pool machines are active. Same rule: nothing starts, nothing is billed. See [Limits](/docs/limits).'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'terminal',
        code: `devsky start                # Debian if one is ready
devsky start --os alpine    # …or fall back to the other OS right away`,
      },
      { t: 'h2', text: 'When you are refused' },
      {
        t: 'ul',
        items: [
          'No machine is leased to you and **no block is charged** — billing happens only after a machine has actually started.',
          'A saved session stays saved: a refused start does not consume or discard it.',
          'The host API reports the empty pool as `503` with a `retry_in` hint (15 seconds); the site surfaces the same situation as a “no machine ready” error. Either way: retry shortly, or fall back to the other OS.',
          'While you wait, the pool refills in the background — new machines are created, booted and paused ready for the next claim.',
        ],
      },
      {
        t: 'p',
        text: 'For scripts, treat a refusal as “try again in a few seconds”, with a small cap on attempts — the pool is two machines, so a burst of starts can drain it faster than background refill replaces them.',
      },
    ],
  },
];
