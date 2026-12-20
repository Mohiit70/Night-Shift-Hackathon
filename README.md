# ASTRA · Night Shift

A refund goes through. The receipt times out. What happens when an AI support
agent tries again?

ASTRA exercises that failure against Nova, a local commerce fixture. The
independent check counts ledger entries, even if the caller only sees one
successful response. No real money or customer data is involved.

## Acceptance criteria

- One logical refund creates one ledger entry across lost acknowledgements
  and concurrent deliveries.
- Different requests against the same order can both succeed.
- A permanent decline is never retried.
- A stopped run can resume without replaying completed work.
- A passing local test is separate from the SonarQube Cloud decision.

## Development

Use Node.js 22.18+ and install the locked dependencies with `npm ci`.
The workflow SDK is `@future-agi/omega-core`. The CLI is a separate package.

This is a Night Shift hackathon project in development. Tirion with local
Qwen3 4B Instruct is the coding tool. Codex assists with architecture,
environment setup, test design, integration, debugging and documentation.

## Try it

Run the commands from the repository root on Linux or macOS. Node 24 is
recommended. `npm test` needs no account, live model, or paid API.

1. Run `npm ci && npm test`.
2. For a live shift, install [Tirion CLI](https://www.tirioncode.com/docs/)
   and configure a Build model. This project was developed with Tirion
   0.5.0.983 and llama.cpp serving Qwen3 4B Instruct 2507 (Q4_K_M).
3. Start a local OpenAI-compatible endpoint for the two Omega agents.
   With llama.cpp, run the following in a separate terminal.

```sh
llama-server -m /path/to/model.gguf -c 32768 -np 1 --port 9931 --alias qwen3 --jinja
```

Tirion can share this server. In its user settings, merge these entries
with your configuration if you're using llama.cpp.

```toml
[provider_profiles.llamacpp]
base_url = "http://127.0.0.1:9931/v1"
authentication = { primary = { source = "none" } }
[model_profiles.local]
provider_profile = "llamacpp"
base_model = "qwen3"
[roles]
build = "local"
```

```sh
export TIRION_BIN="$(command -v tirion)"
export TIRION_OFFLINE=1   # for a loopback Tirion provider
npm run shift -- demo-01
npm start
```

The local console listens on 127.0.0.1 port 3000. You can start it in
another terminal during a shift. Set ASTRA_MODEL_PORT to use a separate
local model server for the advisory agents. Pick a new run ID for a fresh
experiment. Never run two workers against one ID concurrently.

## What actually runs

1. Scout copies the refund module and its tests to an isolated run directory
   and removes the payment key from that copy.
2. Reproduction requires the lost-receipt and concurrent-delivery assertions
   to fail. Crashes and empty test runs cannot satisfy it.
3. An Omega diagnosis agent reads the failing test names. Its finding goes
   to Tirion with the broken source and bank contract.
4. Tirion proposes one JavaScript property. The worker accepts only a field
   mapping from a short allowlist. Arbitrary generated code cannot run.
5. The verifier checks that the test file is unchanged and runs the tests
   in a fresh process. An order-level key fails the partial-refund check.
6. An Omega briefing agent receives the measured counts. The console shows
   its advisory text beside the original TAP results.

The exercise targets this one refund adapter. Candidates stay in
`.astra/<run-id>/`. No workflow pushes, merges, or touches a real bank.
A rejected patch needs inspection and a fresh run.

## SonarQube Cloud

`npm run gate` reads GitHub's SonarQube Cloud check on the local HEAD SHA.
For a gated exercise on the canonical public repository use
`npm run shift -- gated-01 "$(git rev-parse HEAD)"`. This adds an Omega step
that requires a passing cloud decision and compares the repaired file
byte-for-byte with the approved revision. A novel patch needs a separate
scan. The local test result alone never approves it.

## Pull the plug

```sh
ASTRA_PAUSE_BEFORE=repair npm run shift -- drill-01
# During the 30-second pause, interrupt with Ctrl+C. Then run
npm run shift -- drill-01
```

Read `.astra/drill-01/events.jsonl` and compare the two process runs.
Completed steps should occur once. The interrupted step may start again.
The automated recovery test sends SIGKILL after settlement and starts a
fresh Node process. The checkpoint is renamed atomically. A cached Tirion
response can be reapplied if the worker stopped during the file update.

## Overnight exercise

With both local services configured, run `npm run overnight` in a machine
that will stay awake. The scheduler runs 13 independent checks spaced
30 minutes apart, starting immediately. Each run uses a new ID and the
same pinned revision. The final cycle starts six hours after the first.
Keep the checkout unchanged. Look in `.astra/night-*.jsonl` for the batch
log and inside each successful run for `morning.md`. A stopped batch
does not count as an uninterrupted run. The scheduler exits nonzero if
any cycle was blocked. The smoke tests are separate from overnight proof.

## Inspect recorded runs

For a quick tour, run `npm start` after installing dependencies. When there
are no local run logs, the console labels the included records as archived.
Choose `nova-02` for a verified repair or `nova-03` to see why the verifier
rejected an order-level key. The `night-1797798965312-0` record covers one
approved cycle of an interrupted batch. It does not document six hours.
Download the selected Markdown report or expand Repair evidence for raw TAP.
Geist and IBM Plex Mono are served locally with licenses in `web/fonts`.
Codex also contributed the console redesign and browser verification.

## Coverage

Run `npm run coverage` on Node 24 to generate `coverage/lcov.info` and
print measurements for modules loaded by the Node test runner. This does
not measure unimported files, the browser UI or external model processes.
SonarQube Cloud automatic analysis does not import local reports. A CI
scanner can use `sonar.javascript.lcov.reportPaths=coverage/lcov.info`
after the tests in the same checkout. Keep the event quality gate intact.
