#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/antigravity-theme-studio"

mkdir -p "$(dirname "$TARGET_DIR")"

if [ -d "$TARGET_DIR" ] && [ "$(cd "$TARGET_DIR" && pwd)" = "$SOURCE_DIR" ]; then
  echo "Already installed directly inside $TARGET_DIR."
  exit 0
fi

mkdir -p "$TARGET_DIR"
for item in plugin.json hooks.json LICENSE THIRD_PARTY_NOTICES.md README.md README.zh-CN.md themes sidecars skills scripts; do
  if [ -e "$SOURCE_DIR/$item" ]; then
    rm -rf "$TARGET_DIR/$item"
    cp -R "$SOURCE_DIR/$item" "$TARGET_DIR/$item"
  fi
done
if [ -d "$SOURCE_DIR/assets" ]; then
  mkdir -p "$TARGET_DIR/assets"
  cp -R "$SOURCE_DIR/assets/." "$TARGET_DIR/assets/"
fi

echo "Installed Antigravity Theme Studio to: $TARGET_DIR"
echo "Tip: Type /theme-studio in chat or open '+' -> 'DIY 主题工坊' in the right side panel."
