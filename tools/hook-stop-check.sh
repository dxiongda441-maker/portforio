#!/usr/bin/env bash
# Claude Code が「終わりました」と言う直前に tools/check.sh を自動で走らせる（.claude/settings.json の Stop hook）。
#
# 変更が無いとき・すべて OK のときは何も言わない。NG があれば、その行を Claude に返して作業に戻す（終了コード 2）。
# 1回戻してもまだ NG のときは、くり返さずに止める（stop_hook_active）。残った NG は CI（check.yml）でも赤くなる。
set -uo pipefail

INPUT=$(cat)
printf '%s' "$INPUT" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0

cd "$(dirname "$0")/.." || exit 0

# このブランチで何も変えていなければ調べない（相談だけのチャットを止めないため）
base=$(git merge-base HEAD origin/main 2>/dev/null || echo HEAD)
[ -z "$(git status --porcelain 2>/dev/null)" ] && git diff --quiet "$base" HEAD 2>/dev/null && exit 0

OUT=$(bash tools/check.sh 2>&1) && exit 0
{
  echo "tools/check.sh が NG です。直してから終えてください。"
  printf '%s\n' "$OUT" | grep '^  NG'
} >&2
exit 2
