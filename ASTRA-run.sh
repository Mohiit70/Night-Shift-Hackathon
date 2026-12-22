#!/usr/bin/env bash
# ASTRA for Ubuntu 24.04 x86-64, including WSL2. Run as your normal user.
set -euo pipefail
umask 077
[[ $(uname -sm) == 'Linux x86_64' ]] || { echo 'Requires x86-64 Linux or WSL2 Ubuntu.'; exit 1; }
case ${1:---run} in --check|--run) ;; *) echo 'Use --check or --run'; exit 2;; esac
for tool in git curl tar xz sha256sum flock python3; do
  command -v "$tool" >/dev/null || { echo "Install $tool first"; exit 1; }
done
sha=1da82d2a5e2a42fc2015f24ac94ee6a6192601a6
base="$HOME/astra-night"
mkdir -p "$base"
exec 9>"$base/lock"
flock -n 9 || { echo 'An ASTRA launcher is already active'; exit 1; }
cd "$base"
download() {
  if [[ ! -f "$1" ]] || ! echo "$2  $1" | sha256sum -c --status 2>/dev/null; then
    curl -fL --retry 3 --proto '=https' "$3" -o "$1.partial"
    echo "$2  $1.partial" | sha256sum -c -
    mv "$1.partial" "$1"
  fi
}
download node.tar.xz 4f2b175a6d53a5c617a80dba2676238a0688cef28c6da4eba35c7d844e66fcfb https://nodejs.org/dist/v24.22.3/node-v24.22.3-linux-x64.tar.xz
download tirion.tar.gz 1f6485f557e6669a2d766d57c0500490cc8fe2ecbd40a606ba7b7773d5b0529e https://github.com/tirioncode/tirion/releases/download/v0.5.0.983/tirion-x86_64-unknown-linux-musl.tar.gz
download llama.tar.gz 1bf9bb566002644e5060d2fccf8ae929568df372a2f2f1f011404a108e4c53fc https://github.com/ggml-org/llama.cpp/releases/download/b13551/llama-b13551-bin-ubuntu-x64.tar.gz
download model.gguf 3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597 https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf
tar -xf node.tar.xz
tar -xf llama.tar.gz
mkdir -p cli
tar -xf tirion.tar.gz -C cli
export PATH="$base/node-v24.22.3-linux-x64/bin:$base/cli:$PATH"
export TIRION_BIN="$base/cli/tirion" ASTRA_MODEL_PORT=9932 TIRION_OFFLINE=1 NODE_USE_ENV_PROXY=1
work=$(mktemp -d "$base/run-XXXXXXXX")
echo "Results folder is $work"
git clone -q https://github.com/Mohiit70/Night-Shift-Hackathon.git "$work/project"
cd "$work/project"
git checkout -q --detach "$sha"
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run gate
export HOME="$work/home"
mkdir -p "$HOME/.tirion/config"
cat > "$HOME/.tirion/config/user-settings.toml" <<'TOML'
# The host controls sleep. Avoid interactive systemd-inhibit prompts on WSL.
[session]
prevent_idle_sleep = false
[provider_profiles.llamacpp]
base_url = "http://127.0.0.1:9931/v1"
authentication = { primary = { source = "none" } }
[model_profiles.local]
provider_profile = "llamacpp"
base_model = "qwen3"
[roles]
build = "local"
TOML
tirion --version
pids=()
cleanup() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
trap 'exit 130' INT TERM
serve() {
  "$base/llama-b13551/llama-server" -m "$base/model.gguf" -c "$2" -np 1 -t "$3" --host 127.0.0.1 --port "$1" --alias qwen3 --jinja --temp 0 >"$work/server-$1.log" 2>&1 &
  local pid=$!
  pids+=("$pid")
  for i in {1..120}; do
    sleep 2
    kill -0 "$pid" 2>/dev/null || { tail "$work/server-$1.log"; exit 1; }
    if curl --max-time 3 -fs "http://127.0.0.1:$1/health" >/dev/null; then return; fi
  done
  echo "Server $1 not ready"; exit 1
}
serve 9931 16384 4
serve 9932 4096 2
if [[ ${1:-} == --check ]]; then echo 'Setup checks passed. No overnight mission started.'; exit; fi
echo 'Keep this terminal open, powered, online and awake until audit completes.'
status=0
node overnight.js "$sha" 2>&1 | tee "$work/console.log" || status=$?
logs=(.astra/night-*.jsonl)
[[ -f ${logs[0]} ]] || exit 1
node scripts/audit.js "${logs[0]}" 2>&1 | tee "$work/audit.txt" || status=1
python3 - "$work" <<'PY'
from pathlib import Path
import sys,zipfile
root=Path(sys.argv[1])
with zipfile.ZipFile(root/'evidence.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write(root/'audit.txt','audit.txt')
    for f in Path('.astra').glob('night-*.jsonl'): z.write(f)
    for d in Path('.astra').glob('night-*-*'):
        for name in ('events.jsonl','mission.json','before.tap','after.tap','morning.md','repair.txt','rejected.json','retry.txt','broken.js','nova/contracts.js','nova/refund.js'):
            if (d/name).is_file(): z.write(d/name)
print(root/'evidence.zip')
PY
exit "$status"
