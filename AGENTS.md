# Règle de travail — site Devsky

`main` est la seule branche longue durée. Un agent ne travaille jamais directement dans le checkout principal `~/devsky-repo`.

## Démarrer une tâche

```sh
cd ~/devsky-repo
./scripts/new-workspace.sh <agent>-<tache>
```

Le script crée `~/devsky-agents/<agent>-<tache>` sur la branche courte `agent/<agent>-<tache>`, à partir de `main`.

## Terminer : PR + runner + Mergify

```sh
cd ~/devsky-agents/<agent>-<tache>
npm run build
git add -A
git commit -m "..."
git push -u origin agent/<agent>-<tache>

gh pr create --base main --head agent/<agent>-<tache> --title "..." --body "..."
gh pr edit --add-label merge-queue
```

Ne merge jamais la PR à la main (`gh pr merge`, bouton GitHub ou `--admin`). Mergify attend `Build` vert et le label `merge-queue`, puis merge dans `main`.

Après le merge :

```sh
cd ~/devsky-repo
git fetch origin
git merge --ff-only origin/main
# Vercel déploie automatiquement main après le merge ; ne pas lancer vercel --prod depuis un worktree.
git worktree remove ~/devsky-agents/<agent>-<tache>
git branch -d agent/<agent>-<tache>
git push origin --delete agent/<agent>-<tache>
```

Si `gh` n'est pas authentifié, arrête-toi et demande l'authentification. Ne pousse jamais directement sur `main`.

## Règles

- Une seule branche longue durée : `main`.
- Les branches `agent/*` sont temporaires : elles vivent le temps d'une tâche et sont supprimées après le merge.
- Toute modification de `main` passe par une PR, le check `Build` du runner, le label `merge-queue` et Mergify. Pas de push direct, pas de merge manuel, pas de force-push.
- Pas de branches `feat/*`, `fix/*` ou `release/*` longue durée.
- Vercel est connecté à Git : chaque merge dans `main` déclenche le déploiement production. Ne jamais déployer depuis un worktree d'agent ni depuis une autre branche.
- `main` doit toujours builder avec `npm run build`.
