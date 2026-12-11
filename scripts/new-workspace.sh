#!/bin/sh
# Crée un workspace isolé pour un agent, à partir de main.
set -eu

name=${1:?usage: scripts/new-workspace.sh <agent>-<tache>}

root=$(git worktree list --porcelain | awk '/^worktree /{print substr($0,10); exit}')
if [ "$(git -C "$root" branch --show-current)" != "main" ]; then
  echo "Le checkout principal doit être sur main." >&2
  exit 1
fi

base=$(dirname "$root")
dir="$base/devsky-agents/$name"
branch="agent/$name"

if [ -e "$dir" ]; then
  echo "Le dossier existe déjà : $dir" >&2
  exit 1
fi
if git -C "$root" show-ref --verify --quiet "refs/heads/$branch"; then
  echo "La branche existe déjà : $branch" >&2
  exit 1
fi

mkdir -p "$base/devsky-agents"
git -C "$root" worktree add -b "$branch" "$dir" main

printf '\nWorkspace : %s\nBranche   : %s\n\n' "$dir" "$branch"
printf 'cd "%s"\n' "$dir"
