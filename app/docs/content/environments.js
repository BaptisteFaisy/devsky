/* Environments: what every new VM starts with. Adapted to Devsky from the
   feature set described at docs.boat.dev/environments. */

const G = 'Environments';

export default [
  {
    slug: 'environments',
    group: G,
    title: 'Environments',
    desc: 'Set what every new VM starts with: GitHub repositories, variables, secret files, setup scripts, credentials and the network policy.',
    keywords: 'environment sandbox start repositories secrets setup credentials network base',
    blocks: [
      {
        t: 'p',
        text: 'An environment is the set of settings a new VM gets when it starts. It holds six things:',
      },
      {
        t: 'table',
        head: ['Item', 'What the VM gets', 'Page'],
        rows: [
          ['Repositories', 'GitHub repositories cloned into $HOME', 'Repositories'],
          ['Secrets', 'Environment variables and secret files', 'Secrets'],
          ['Setup scripts', 'One script per repository, run at each start', 'Setup scripts'],
          ['Credentials', 'Your GitHub token, a Devsky credential file, agent logins', 'Access and credentials'],
          ['AI credential profile', 'The AI keys the VM agents use', 'Access and credentials'],
          ['Network policy', 'What the VM can connect to', 'Manage environments'],
        ],
      },
      {
        t: 'p',
        text: 'Every account starts with one environment named `base` (set to your own use). Add more — `staging`, `prod` — each one is a full environment. Name the environment when you start a VM: `devsky start --environment staging`, or pick it on `/compte`. Manage environments in the account area or with `devsky env …`.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env list
devsky env add-repo base acme/web-app
devsky env set-var base DATABASE_URL=postgres://db.example.com/app
devsky start --environment base`,
      },
      { t: 'h2', text: 'Safe for third parties' },
      {
        t: 'table',
        head: ['Switch', 'Use it for', 'What the VM gets'],
        rows: [
          ['On', 'VMs other people use (your end users)', 'Nothing of yours: no variables, no secret files, no GitHub, no credentials, no setup scripts'],
          ['Off', 'VMs only you use', 'What the section toggles allow'],
        ],
      },
      {
        t: 'note',
        text: 'Safe for third parties does not limit the network. For that, set a network policy on the environment (Manage environments).',
      },
      { t: 'h2', text: 'What happens when you save a change' },
      {
        t: 'ul',
        items: [
          'Devsky makes a new version of the environment.',
          'New VMs get the new version.',
          'Running VMs stay on their version until you upgrade them (`devsky env upgrade`).',
        ],
      },
    ],
  },
  {
    slug: 'environments/choose',
    group: G,
    title: 'Environment, setup script or snapshot?',
    desc: 'Pick the right tool: settings and secrets, commands at each start, or a disk with your tools already installed.',
    keywords: 'choose environment setup script snapshot template which one',
    blocks: [
      {
        t: 'table',
        head: ['You want', 'Use', 'It holds', 'When it applies'],
        rows: [
          ['The same secrets, repositories and credentials in every VM', 'Environment', 'Settings only, no disk', 'At each start'],
          ['Packages or tools already installed', 'Snapshot', 'A full copy of a VM disk', 'When you restore it'],
          ['Commands at each start (git pull, npm install)', 'Repository setup script', 'A script on a repository of an environment', 'At each start'],
          ['Commands for one VM only', '--setup-file / setupScript', 'A script given at start', 'Once, at start'],
        ],
      },
      {
        t: 'ul',
        items: [
          'Put slow installs in a snapshot. A setup script repeats them at every start.',
          'Put secrets in an environment, never in a snapshot: a snapshot keeps every file on its disk.',
          'Devsky has no custom-image build; a snapshot does that job — install tools in a VM, save it, restore it.',
        ],
      },
      { t: 'h2', text: 'Example: a web app with a database URL' },
      {
        t: 'steps',
        items: [
          { title: 'Add repository and variable', text: '`devsky env add-repo base acme/web-app` then `devsky env set-var base DATABASE_URL=postgres://db.example.com/app`.' },
          { title: 'Add the setup script', text: 'In `/compte`, under Environments, set the repository setup script to `npm install`.' },
          { title: 'Start VMs', text: 'Each `devsky start` clones the repository, injects the variable and runs the script.' },
        ],
      },
    ],
  },
  {
    slug: 'environments/repositories',
    group: G,
    title: 'Repositories',
    desc: 'Clone public or private GitHub repositories into every new VM, and find where they land.',
    keywords: 'github repository clone branch add-repo private token',
    blocks: [
      {
        t: 'p',
        text: 'Add a repository to an environment and every new VM clones it into `$HOME/<repository name>` (the VM user is `devsky`, so typically `/home/devsky/<repository name>`).',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env add-repo base octocat/hello-world --branch develop
devsky env rm-repo base octocat/hello-world`,
      },
      {
        t: 'note',
        text: 'Private repositories: set a `GITHUB_TOKEN` variable in the environment (Secrets). Devsky clones with it, then removes it from the remote URL; it is also written to ~/.config/gh/hosts.yml so `gh` works. There is no GitHub OAuth connection on Devsky — the token is yours to create and rotate.',
      },
      {
        t: 'ul',
        items: [
          'The base branch is cloned as-is (default `main`). Devsky never creates a branch for you.',
          'On a resumed VM the repository is pulled (`git pull --ff-only`) instead of re-cloned.',
          'No clone — and no setup script — when the environment is safe for third parties, when you start with `--no-env`, or when the GitHub repositories toggle is off.',
        ],
      },
      {
        t: 'table',
        head: ['GitHub repository', 'Path in the VM'],
        rows: [
          ['acme/web-app', '/home/devsky/web-app'],
          ['octocat/hello-world', '/home/devsky/hello-world'],
        ],
      },
    ],
  },
  {
    slug: 'environments/secrets',
    group: G,
    title: 'Secrets, env vars and .env files',
    desc: 'Give VMs environment variables and secret files such as .env — for all VMs of an environment, or for one VM only.',
    keywords: 'secrets env vars dotenv .env variables secret files encryption',
    blocks: [
      {
        t: 'p',
        text: 'Two types of secret are injected when a VM starts: environment variables (process env and shell exports) and secret files (written under `$HOME` at the relative path you give). Values are encrypted at rest (AES-256-GCM) and the API never returns them — only the keys.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set-var base STRIPE_KEY=sk_live_123
devsky env rm-var base STRIPE_KEY
devsky env set-file base backend/.env --from ./local.env
devsky env rm-file base backend/.env
devsky start
devsky connect 'echo "[$STRIPE_KEY]"'`,
      },
      {
        t: 'note',
        text: 'A VM gets no variables and no secret files when the environment is safe for third parties, when you start with --no-env, when the Secrets toggle is off, or when it started before you saved the secret (upgrade it).',
      },
      { t: 'h2', text: '.env files' },
      {
        t: 'p',
        text: 'A secret file path is relative to `$HOME`. To put a file inside a clone, start with the repository folder: `web-app/backend/.env` writes to `/home/devsky/web-app/backend/.env`. Absolute paths and `..` escapes are rejected.',
      },
      { t: 'h2', text: 'Variables for one VM' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start --env DATABASE_URL=postgres://... --env FEATURE_FLAG=1`,
      },
      {
        t: 'p',
        text: 'Per-VM values merge over the environment’s (same key: the per-VM value wins) and reach even a `--no-env` VM. Limits: key `[A-Za-z_][A-Za-z0-9_]*`, 128 characters, 100 variables and 64 KB total per VM. Reserved Devsky-internal names are rejected.',
      },
      {
        t: 'note',
        text: 'Never put secrets in prompts, URLs, CLI arguments that end up in logs, Docker build args or committed files.',
      },
    ],
  },
  {
    slug: 'environments/private-registries',
    group: G,
    title: 'Private registries',
    desc: 'Log in to private npm, pip, uv and Docker registries in every VM, with variables and secret files.',
    keywords: 'npm pnpm pip uv docker registry private token NPM_TOKEN',
    blocks: [
      {
        t: 'table',
        head: ['Registry', 'What to set', 'Path in the VM'],
        rows: [
          ['npm, pnpm', 'Variable NPM_TOKEN + secret file .npmrc', '/home/devsky/.npmrc'],
          ['pip', 'Secret file .config/pip/pip.conf, or PIP_INDEX_URL', '/home/devsky/.config/pip/pip.conf'],
          ['uv', 'UV_DEFAULT_INDEX, or UV_INDEX_<NAME>_USERNAME/PASSWORD', 'Environment only'],
          ['Docker', 'Secret file .docker/config.json, or docker login in a setup script', '/home/devsky/.docker/config.json'],
        ],
      },
      { t: 'h2', text: 'npm and pnpm' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env registry base npm --token npm_xxxxxxxx --registry https://npm.pkg.github.com`,
      },
      {
        t: 'p',
        text: 'npm expands `${NPM_TOKEN}` in `.npmrc`, so the file itself holds no secret. In `/compte`, the same preset exists under Environments → Private registries.',
      },
      { t: 'h2', text: 'pip and uv' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set-var base PIP_INDEX_URL=https://user:token@pypi.example.com/simple
devsky env registry base uv --index-url https://pypi.example.com/simple --index-name ACME --username user --password token`,
      },
      { t: 'h2', text: 'Docker' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set-file base .docker/config.json --from ./docker-config.json
# or, per start, a setup script:
# echo "$GHCR_TOKEN" | docker login ghcr.io --username acme-bot --password-stdin`,
      },
      {
        t: 'note',
        text: 'A snapshot keeps .docker/config.json like every other file: do not snapshot a VM that holds a login others must not use.',
      },
    ],
  },
  {
    slug: 'environments/access',
    group: G,
    title: 'Access and credentials',
    desc: 'Choose what of yours a VM receives: GitHub access, secrets, setup scripts, Devsky credentials and agent logins.',
    keywords: 'safe for third parties no-env credentials toggles github token AI profile proxy',
    blocks: [
      { t: 'h2', text: 'Safe for third parties' },
      {
        t: 'p',
        text: 'One switch. On: Devsky passes nothing of yours — no variables, no secret files, no GitHub access, no credentials, no repository setup scripts — whatever the section toggles say. Off: the four section toggles apply.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set base --safe-for-third-parties true
devsky env info base`,
      },
      {
        t: 'note',
        text: 'When the switch is on, the toggles still show their stored values; `effective` in the API shows what VMs really get, and the environment carries a warning.',
      },
      { t: 'h2', text: 'The --no-env flag' },
      {
        t: 'p',
        text: '`devsky start --no-env` gives the same protection to one VM, forever. Per-VM `--env` values you pass on that same start still reach it.',
      },
      { t: 'h2', text: 'What a normal VM receives' },
      {
        t: 'table',
        head: ['Type', 'What Devsky passes in'],
        rows: [
          ['Environment variables', 'Environment variables, your GITHUB_TOKEN if set, AI provider keys from the credential profile (OPENAI_API_KEY, ANTHROPIC_API_KEY, …)'],
          ['Credential files', 'Secret files, the GitHub CLI login (~/.config/gh/hosts.yml) when a token is set, the Devsky VM credential file (~/.config/devsky/credentials.json)'],
          ['Scripts', 'Repository setup scripts'],
        ],
      },
      { t: 'h2', text: 'The four section toggles' },
      {
        t: 'table',
        head: ['Section', 'What the VM gets', 'When off'],
        rows: [
          ['GitHub repositories', 'Clones, GitHub token, repository setup scripts', 'No clone, no setup script'],
          ['Secrets', 'Variables and secret files', 'Dropped at next start (values stay stored)'],
          ['Devsky credentials', 'The VM credential file', 'No self-management file'],
          ['Agents credentials', 'AI keys from the credential profile', 'Agents have no login from Devsky'],
        ],
      },
      { t: 'h2', text: 'AI credentials, profiles and proxy' },
      {
        t: 'p',
        text: 'Credential profiles are named sets of variables on your account (`/compte` → Environments → AI credential profiles, or `devsky profile …`). An environment points at one profile, or at your default. Devsky has no AI credentials proxy: `proxyAiCredentials` is stored but reported inactive — a protected VM receives no AI keys.',
      },
      {
        t: 'note',
        text: 'Protecting an existing VM: start/resume/upgrade it with --no-env (or a safe environment). Devsky then removes the managed ~/.bashrc block, gh/git credentials, agent login files and the secret files of earlier versions. It does not search the whole disk.',
      },
    ],
  },
  {
    slug: 'environments/setup-scripts',
    group: G,
    title: 'Setup scripts',
    desc: 'Run commands when a VM starts: repository setup scripts at every start, or a per-VM script once.',
    keywords: 'setup script start npm install blocking per-sandbox setup-file',
    blocks: [
      {
        t: 'table',
        head: ['Kind', 'Set where', 'Runs', 'Best for'],
        rows: [
          ['Repository setup script', 'On a repository of an environment', 'At every start', 'npm install, git pull, migrations'],
          ['Per-VM setup script', 'devsky start --setup-file / setupScript', 'Once, at start, in the background', 'A script that differs per VM'],
        ],
      },
      { t: 'h2', text: 'Repository setup scripts' },
      {
        t: 'ul',
        items: [
          'Runs inside the repository folder, in a login bash shell, with `set -e` added at the top.',
          'Your variables and secret files are already in place.',
          'Does not run when safe for third parties, --no-env, or the GitHub toggle is off.',
          'Blocking: VM start waits for it (bounded by the host exec limit, ~60 s). Non-blocking: runs alongside. Long installs belong in a snapshot, not here.',
          'Output lands in ~/.config/devsky/setup/<repo>.log, status in the matching .status file.',
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env add-repo base acme/web-app --setup-file ./setup.sh --blocking
devsky start
devsky status   # setup_status per VM: pending / running / done / failed`,
      },
      { t: 'h2', text: 'Per-VM setup script' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start --environment base --setup-file ./ticket-4211.sh`,
      },
      {
        t: 'p',
        text: 'Runs once, in the background, as the VM user. A resume does not run it again. Limit 64 KB. Devsky never deletes a VM because setup failed: check `devsky status`, fix, and stop the VM yourself if you do not want it.',
      },
    ],
  },
  {
    slug: 'environments/versions',
    group: G,
    title: 'Versions and upgrades',
    desc: 'Each saved change makes a new environment version. A VM moves to it only when you upgrade.',
    keywords: 'version upgrade pinned outdated rollback',
    blocks: [
      {
        t: 'ul',
        items: [
          'A VM takes the latest version at the moment it starts, and keeps that exact version for its life.',
          'A save never changes a running VM. There is no automatic upgrade.',
          'A VM moves only on `devsky env upgrade` (or the button in `/compte`).',
        ],
      },
      { t: 'h2', text: 'Find the version of a VM' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky status        # machines: environment, environment_version, upgrade_available
devsky env list      # latest version of each environment`,
      },
      {
        t: 'p',
        text: 'This is the usual answer to “I added that secret — why does my VM not have it?” If the versions match, check safe-for-third-parties and the Secrets toggle.',
      },
      { t: 'h2', text: 'Upgrade' },
      {
        t: 'table',
        head: ['VM state', 'When the upgrade applies'],
        rows: [
          ['Running', 'Immediately: secrets removed by the new version are deleted from the VM'],
          ['Stopped / saved', 'At its next start (it is re-pinned now, applied then)'],
        ],
      },
      {
        t: 'note',
        text: 'An upgrade cannot be undone on that VM’s disk: a withheld secret file is deleted, not hidden. The Versions panel in /compte lists every version and how many VMs run each.',
      },
    ],
  },
  {
    slug: 'environments/manage',
    group: G,
    title: 'Manage environments',
    desc: 'Create, rename, upgrade and delete environments, pick one for a VM, and set its network policy.',
    keywords: 'manage create rename delete default upgrade network policy organization',
    blocks: [
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env list
devsky env info staging
devsky env new staging --safe-for-third-parties false
devsky env rename staging prod
devsky env default prod
devsky env upgrade prod          # all your VMs on prod
devsky start --environment prod
devsky env rm staging`,
      },
      {
        t: 'ul',
        items: [
          'Exactly one environment is the default; a VM without a name uses it.',
          'A new environment starts safe for third parties unless you pass --safe-for-third-parties false.',
          'An unknown environment name is rejected before anything starts or is charged. Devsky never creates an environment by itself.',
          'Delete is soft: VMs pinned to its versions keep running; new VMs cannot use it. The default cannot be deleted.',
          '`--environment staging` picks the environment; `--env KEY=value` sets one variable on that one VM. They are different flags.',
        ],
      },
      { t: 'h2', text: 'Network policy' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set base --network deny
devsky env set base --network allow --allow github.com --allow registry.npmjs.org`,
      },
      {
        t: 'p',
        text: 'open (default), deny, or allow-list of domains. Outbound rules are applied inside the VM (iptables chain DEVSKY-ENV, established traffic and loopback always pass) at start and upgrade. Upgrades roll the policy to running VMs that follow the environment. The inbound setting is recorded and reported; on Devsky, inbound access already arrives only through the host (Tailscale/jump), so it is not re-enforced inside the guest.',
      },
      { t: 'h2', text: 'Organizations' },
      {
        t: 'note',
        text: 'Devsky accounts are individual: there are no organization environments, shared wallets or member roles. Environments are per-account. If you run Devsky for your own end users, use safe-for-third-parties environments (plus per-VM --env values) — that is the Devsky equivalent of Boat’s organization setup.',
      },
      { t: 'h2', text: 'HTTP API' },
      {
        t: 'code',
        lang: 'bash',
        title: 'API',
        code: `GET    /api/environments
POST   /api/environments                      {name, safeForThirdParties}
GET    /api/environments/{ref}
PUT    /api/environments/{ref}                settings, isDefault, network, repositories[]
PUT    /api/environments/{ref}/vars/{key}     {value}
PUT    /api/environments/{ref}/secret-files   {path, contents}
POST   /api/environments/{ref}/repos
POST   /api/environments/{ref}/registries/{npm|pip|uv|docker}
POST   /api/environments/{ref}/upgrade        {vmNames?}
DELETE /api/environments/{ref}                (soft)`,
      },
    ],
  },
];
