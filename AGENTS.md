# Règle de travail — site Devsky

`main` est la seule branche longue durée. Un agent ne travaille jamais directement dans le checkout principal `~/devsky-repo`.

## Démarrer une tâche

```sh
cd ~/devsky-repo
./scripts/new-workspace.sh <agent>-<tache>
```

Le script crée `~/devsky-agents/<agent>-<tache>` sur la branche courte `agent/<agent>-<tache>`, à partir de `main`.

## Terminer

```sh
cd ~/devsky-agents/<agent>-<tache>
npm run build
git add -A
git commit -m "..."
git rebase main

cd ~/devsky-repo
git merge --ff-only agent/<agent>-<tache>
git worktree remove ~/devsky-agents/<agent>-<tache>
git branch -d agent/<agent>-<tache>
```

## Règles

- Une seule branche longue durée : `main`.
- Les branches `agent/*` sont temporaires : elles vivent le temps d'une tâche et sont supprimées après le merge.
- Pas de branches `feat/*`, `fix/*` ou `release/*` longue durée.
- La production se déploie depuis `main` uniquement.
- `main` doit toujours builder avec `npm run build`.
