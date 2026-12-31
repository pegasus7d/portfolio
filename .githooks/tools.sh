# Finds bun and node for the hooks. GitHub Desktop starts hooks with a short PATH that has neither.
# Only the usual install folders are added, and at the end, so your own choice comes first.
PATH="$PATH:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$HOME/.local/bin"
export PATH
for tool in bun node; do
  command -v "$tool" >/dev/null && continue
  echo "Stopped: $tool was not found, so nothing could be checked."
  echo "    Fix: install $tool, or add its folder to .githooks/tools.sh."
  exit 1
done
