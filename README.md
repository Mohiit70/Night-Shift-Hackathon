<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/astra-dark.svg">
    <img src="assets/astra-light.svg" alt="ASTRA" width="260">
  </picture>
</h1>

<p align="center"><strong>Can an agent retry a US$50 refund without paying US$100?</strong></p>

<p align="center">
  <a href="runs/README.md"><img alt="Unattended run of 6 hours 3 minutes 58 seconds" src="https://img.shields.io/badge/overnight-6h_03m_58s-2349ef"></a>
  <a href="runs/night-1797945923740.jsonl"><img alt="13 of 13 cycles approved" src="https://img.shields.io/badge/cycles-13%2F13_approved-097455"></a>
  <a href="https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591"><img alt="SonarQube gate passed on tested revision" src="https://img.shields.io/badge/SonarQube-passed_on_1da82d2-097455"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-51596b"></a>
</p>

<p align="center">
  <a href="https://mohiit70.github.io/Night-Shift-Hackathon/"><strong>Explore the dashboard ↗</strong></a> ·
  <a href="runs/README.md">Overnight report</a> ·
  <a href="runs/night-1797945923740.jsonl">Event log</a> ·
  <a href="docs/overnight.png">Still image</a>
</p>

ASTRA tests an AI agent’s refund repairs in a simulated store. When the bank pays but the receipt gets lost, the agent has to recover the original payment and still allow a second, legitimate refund on the same order.

Across **13 unattended cycles**, the number of passing checks rose from **48/70 to 70/70**. Each cycle started with a fresh fault. The verifier checked the repair against unchanged tests and a SonarQube-approved revision.

<p align="center">
  <a href="https://mohiit70.github.io/Night-Shift-Hackathon/"><img src="assets/tour.gif" width="960" alt="Archived ASTRA dashboard showing cycle 13, searching for cycle 3, and opening the repair that rejects a quoted approval"></a>
</p>

## Try it in 30 seconds

1. Open [cycle 13](https://mohiit70.github.io/Night-Shift-Hackathon/#night-1797945923740-12). Find the two failed checks that pass after repair.
2. Press **Ctrl+K** or **⌘K**, or tap **Search**. Enter **3** to see what happens when an AI sends `"false"` as text.
3. Expand **Repair evidence** to inspect the code change. Select **Download report** for the timeline.

The dashboard replays archived results. No installation or API key is needed.

## Inspect the results locally

Use Node.js 24 and npm. The archived console and tests work without a model or API key.

```sh
git clone https://github.com/Mohiit70/Night-Shift-Hackathon.git
cd Night-Shift-Hackathon
npm ci
npm test
npm start
```

Open [cycle 13](http://127.0.0.1:3000/#night-1797945923740-12) and expand **Repair evidence**.
Compare it with `nova-03` in the [worker monitor](http://127.0.0.1:3000/monitor), where using the order ID blocked a valid partial refund.
The [final report](runs/night-1797945923740-12/morning.md) shows the accepted edit.

## What the overnight run proves

Every 30 minutes, ASTRA injected one of three known failures into a fresh copy of Nova,
a local commerce simulator. The 70 test executions include repeated cases.
No real customer data or funds were involved.

| Failure | What the verifier checks | Example |
| --- | --- | --- |
| A refund receipt is lost | Retries of one request pay once. Different requests on one order can both succeed. | [Cycle 13](runs/night-1797945923740-12/morning.md) |
| A bank changes its response format | Both nested and legacy receipts return the correct ID. | [Cycle 2](runs/night-1797945923740-1/morning.md) |
| An AI returns `"false"` as text | Only an actual boolean can express the approval decision. | [Cycle 3](runs/night-1797945923740-2/morning.md) |

## Architecture

The [Node.js scheduler](overnight.js) starts each cycle with a scenario, a fresh run ID
and a pinned Git commit. [Omega](engine.js) coordinates the work and ASTRA saves
each checkpoint to disk so the same run ID can resume after an interruption.

![ASTRA overnight workflow. Scout reproduces a fault, the Investigator diagnoses it, Tirion selects an edit, the Verifier reruns the tests, the Briefer summarizes the results and the gate checks the repaired file against a SonarQube-approved commit.](assets/architecture.png)

In [cycle 13](runs/night-1797945923740-12/morning.md), a lost receipt caused a duplicate
payment. The Investigator read the failed checks and passed a diagnosis to the repair step.
[Tirion](repair.js) chose `request.requestId` as the retry key. That lets the bank
recognize a retry while still allowing a second refund on the same order.

If a test rejects the edit, the [verifier](retry.js) sends the failed assertions back
to Tirion for one more attempt. After the tests pass, the [gate](scripts/gate.js)
compares the repaired file byte for byte with the version that passed SonarQube Cloud.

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

Built by [Mohit Bisht](https://github.com/Mohiit70) for [Night Shift](https://www.wemakedevs.org/hackathons/nightshift). Tirion with local
Qwen3 4B Instruct is the coding tool. Codex assists with architecture,
environment setup, test design, integration, debugging and documentation.

## Run a live repair

Run the commands from the repository root on Linux or macOS. Node 24 is
recommended. `npm test` needs no account, live model, or paid API.

1. Install dependencies and run the tests as shown above.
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

The [local worker monitor](http://127.0.0.1:3000/monitor) shows in-progress runs. You can start it in
another terminal during a shift. Set ASTRA_MODEL_PORT to use a separate
local model server for the advisory agents. Pick a new run ID for a fresh
experiment. Never run two workers against one ID concurrently.

## What actually runs

Use a fresh run ID for each exercise. The third CLI argument chooses the
fault. An empty second argument means local verification only.

| Exercise | Run locally | What must fail before repair |
| --- | --- | --- |
| Duplicate payout | `npm run shift -- lost-01` | Lost receipt and concurrent delivery |
| API migration | `npm run shift -- bank-01 "" receipt` | Nested bank receipts and malformed IDs |
| Invalid model output | `npm run shift -- model-01 "" decision` | A quoted boolean passes a weak type check |

1. Scout copies the selected module and independent tests to a run folder.
   It injects a fault in the copy. Reproduction requires the expected failing
   tests and a complete suite.
2. An Omega investigator receives the failing assertions and contract.
   Tirion receives its diagnosis, the source, and an allowlist of edits.
   Tirion selects an option by letter or supplies the exact expression. The worker applies only the matching property or expression. Arbitrary model-generated
   programs cannot run.
3. The verifier compares the tests to the original and runs a fresh process.
   A rejected assertion triggers **one** more Tirion attempt. The failed
   TAP, first proposal and failing test names are preserved in `rejected.json`.
   The retry removes the rejected choice and keeps the remaining labels stable. The second answer has its own cache, `retry.txt`. On restart the verifier
   uses the saved rejection to resume. A second failed patch, changed suite,
   malformed output or tool failure stops the workflow.
4. An Omega briefing agent receives measured counts. The optional final
   step checks the cloud gate and compares the repaired source to GitHub.

These are bounded fault exercises on local commerce fixtures. Candidates
stay under `.astra/<run-id>/`. No workflow pushes, merges or moves money.
Use the same scenario, SHA and run ID when recovering a checkpoint.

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
that will stay awake. The scheduler runs 13 checks rotating refund, receipt and decision faults, spaced
30 minutes apart, starting immediately. Each run uses a new ID and the
same pinned revision. The final cycle starts six hours after the first.
Keep the checkout unchanged. Look in `.astra/night-*.jsonl` for the batch
log and inside each successful run for `morning.md`. A stopped batch
does not count as an uninterrupted run. The scheduler exits nonzero if
any cycle was blocked. The smoke tests are separate from overnight proof.

## Inspect recorded runs

Run `npm start` after installing dependencies. The [dashboard](http://127.0.0.1:3000/)
shows the verified batch. Choose **Open the console** to compare the test grids,
filter cycles, inspect each role or read the morning report. Press Ctrl+K or
⌘K to search the archive or switch themes.

Open the [worker monitor](http://127.0.0.1:3000/monitor) for local work. The latest
local run appears first when available. Select `night-1797945923740-12`
for the final verified refund and use the numbered buttons to browse all
13 cycles in chronological order. The console labels saved runs as archived.
Choose `nova-02` for a verified repair or `nova-03` to see why the verifier
rejected an order-level key. The `night-1797798965312-0` record covers one
approved cycle of an interrupted batch. It does not document six hours.
Download the selected Markdown report or expand Repair evidence for raw TAP.
Geist, Instrument Serif and IBM Plex Mono are served locally with licenses in `docs/fonts`.
The archived console uses Lucide icons and a GitHub mark from Simple Icons.
Lovable provided visual references for the console redesign. Codex implemented the redesign and verified it in the browser. OpenAI image generation produced the architecture diagram.

## Coverage

Run `npm run coverage` on Node 24 to generate `coverage/lcov.info` and
print measurements for modules loaded by the Node test runner. This does
not measure unimported files, the browser UI or external model processes.
SonarQube Cloud automatic analysis does not import local reports. A CI
scanner can use `sonar.javascript.lcov.reportPaths=coverage/lcov.info`
after the tests in the same checkout. Keep the event quality gate intact.

Run `node scripts/audit.js .astra/night-<timestamp>.jsonl` with the
corresponding cycle directories alongside the log. The checker requires
13 paired cycles, six elapsed hours on both clocks, a consistent revision,
and local tests and gate events for each approval. It exits nonzero for
blocked cycles or incomplete evidence. This checks internal consistency.
It cannot independently prove that a person never intervened.
