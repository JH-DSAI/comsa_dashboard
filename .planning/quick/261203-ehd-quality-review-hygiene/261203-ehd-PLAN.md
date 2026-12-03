---
phase: quick-261203-ehd
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - Rplots.pdf
  - .gitignore
  - reference.md
  - docs/troubleshooting.md
  - README.md
  - .github/workflows/test.yml
autonomous: true
requirements: [QUICK-261203-ehd]

must_haves:
  truths:
    - "Rplots.pdf is no longer tracked and is ignored by git going forward"
    - "The Known Issues and Solutions doc lives at docs/troubleshooting.md (history preserved via git mv) and README.md links to it"
    - "test.yml states the true reason tests/test_vacalibration_backend.R is excluded from CI (vacalibration -> rstan -> long compile) and how to run it locally, with no false 'halts at section 2b' claim"
    - "Rscript tests/test_vacalibration_backend.R --input-only still passes with 0 failures"
  artifacts:
    - path: "docs/troubleshooting.md"
      provides: "Known Issues and Solutions doc (moved from reference.md, content unchanged)"
    - path: ".gitignore"
      contains: "Rplots.pdf"
    - path: "README.md"
      contains: "docs/troubleshooting.md"
    - path: ".github/workflows/test.yml"
      contains: "--input-only"
  key_links:
    - from: "README.md"
      to: "docs/troubleshooting.md"
      via: "markdown link in a Troubleshooting section"
      pattern: "\\]\\(docs/troubleshooting\\.md\\)"
---

<objective>
Repo hygiene for the DSAI Transition-phase quality review: remove a stray committed R
graphics artifact, relocate the root-level troubleshooting doc into docs/ and link it
from README, and correct a stale, false CI comment about the vacalibration test suite.

Purpose: reviewers see a clean repo root, a discoverable troubleshooting doc, and CI
comments that match reality.
Output: Rplots.pdf removed + ignored, docs/troubleshooting.md, README link, corrected
test.yml comment.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.github/workflows/test.yml
@README.md
@.gitignore

Facts verified during planning (do not re-investigate):
- Branch `chore/quality-review-hygiene` is already checked out. Do NOT switch branches.
- `git ls-files` confirms both `Rplots.pdf` and `reference.md` are tracked at repo root.
- `docs/` already exists (demo-feedback.md, plans/, specs/, superpowers/).
- `reference.md` starts with `# Reference: Known Issues and Solutions`; section 1 is
  "Stan Model Compilation Issue (vacalibration)".
- Grep for `reference.md` outside `.planning/`, `node_modules/`, `.git/` returns no hits —
  no other file links to it.
- Grep for `comsamoz_CCVAoutput' not found` and `section 2b` outside `.planning/` returns
  exactly ONE hit: `.github/workflows/test.yml` (~line 55). CLAUDE.md and
  `.claude/skills/test/` contain no copy of the stale claim — no edit expected there
  (executor re-runs the grep once as a final check).
- README.md ends with the `## Project Structure` section (a fenced tree block). Sections
  use `## Title` headings with short prose paragraphs.
- The stale block in test.yml is the `# DELIBERATELY NOT RUN HERE: ...` comment paragraph
  directly above `  backend:`. Its current text: "It needs the vacalibration package (hence
  rstan, hence a long compile) AND it currently halts at section 2b on `object
  'comsamoz_CCVAoutput' not found` — that dataset was restructured in vacalibration 2.x into
  comsamoz_public_broad / comsamoz_public_openVAout. Naming it here rather than globbing
  tests/ keeps that a stated exclusion instead of a silent skip (CLAUDE.md), and means adding
  a suite to tests/ does not quietly go uncovered — it just has to be listed, which is the
  point where you notice whether it needs vacalibration."
- Installed vacalibration 2.2 still ships `comsamoz_CCVAoutput`; `--input-only` passed
  515/515 on 2026-12-03.
- tests/test_vacalibration_backend.R prints a final line
  `Tests: N | Passed: N | Failed: N` and exits with status 1 on any failure, 0 otherwise.
</context>

<tasks>

<task type="auto">
  <name>Task 1: Remove Rplots.pdf, move reference.md to docs/troubleshooting.md, link from README</name>
  <files>Rplots.pdf, .gitignore, reference.md, docs/troubleshooting.md, README.md</files>
  <action>
1. Run `git rm Rplots.pdf` (stray R graphics-device artifact from afc5701). Add `Rplots.pdf`
   to `.gitignore` right after the `__pycache__/` line, preceded by a one-line comment
   `# R graphics device default output` (matches the file's existing comment style).
2. Run `git mv reference.md docs/troubleshooting.md`. Do NOT edit its contents.
3. Append a final section to README.md after the Project Structure block: a
   `## Troubleshooting` heading followed by one sentence such as "Known issues and fixes
   (for example, Stan model compilation errors in vacalibration) are collected in
   [docs/troubleshooting.md](docs/troubleshooting.md)." Any topics named in the sentence
   must actually appear as section headings in docs/troubleshooting.md (check with
   `grep '^## ' docs/troubleshooting.md`).
4. Do NOT touch any file under `.planning/` (historical references to reference.md stay).
   No other README changes (CLAUDE.md: simplest change, no extras).
  </action>
  <verify>
    <automated>cd /Users/ericliu/projects5/comsa_dashboard && test ! -e Rplots.pdf && test ! -e reference.md && test -f docs/troubleshooting.md && ! git ls-files --error-unmatch Rplots.pdf 2>/dev/null && git check-ignore -q Rplots.pdf && grep -q '](docs/troubleshooting.md)' README.md && git diff --cached -M --name-status | grep -E '^R100\s+reference.md\s+docs/troubleshooting.md' && test -z "$(git status --porcelain .planning/)" && echo OK</automated>
  </verify>
  <done>Rplots.pdf untracked and gitignored; git records a 100% rename reference.md -> docs/troubleshooting.md; README has a Troubleshooting section linking to it; no .planning/ files modified.</done>
</task>

<task type="auto">
  <name>Task 2: Correct stale vacalibration-suite comment in test.yml and prove the suite passes</name>
  <files>.github/workflows/test.yml</files>
  <action>
1. In `.github/workflows/test.yml`, rewrite ONLY the `# DELIBERATELY NOT RUN HERE:` comment
   paragraph above `  backend:`. The new paragraph must:
   - State that the suite is excluded because it needs the vacalibration package, hence
     rstan, hence a long compile on a fresh runner.
   - State how to run it locally: `Rscript tests/test_vacalibration_backend.R --input-only`
     (skips MCMC, under ~10s) or the same command without the flag for the full run
     including MCMC (a few minutes).
   - Keep the existing rationale: naming it here rather than globbing tests/ keeps it a
     stated exclusion instead of a silent skip (CLAUDE.md), and a new suite added to tests/
     has to be listed, which is where you notice whether it needs vacalibration.
   - Drop the false claim entirely: no "halts at section 2b", no `comsamoz_CCVAoutput`,
     no mention of dataset restructuring or comsamoz datasets.
   No changes to YAML keys, steps, or any other comment. Keep `#` comment style, same
   indentation, ~88-column wrap.
2. Re-run the stale-claim grep across the repo excluding `.planning/`, `node_modules/`,
   `.git/` for `comsamoz_CCVAoutput' not found` and `section 2b`. Expected: zero hits. If a
   hit appears in CLAUDE.md or `.claude/skills/test/`, fix it with the same corrected wording.
3. Run the suite from the repo root: `Rscript tests/test_vacalibration_backend.R --input-only`
   and confirm the final line reports `Failed: 0` and the exit status is 0. Record the
   Tests/Passed/Failed counts in the SUMMARY. If it fails, stop and report — do not alter
   the comment to describe a failure without investigating.
  </action>
  <verify>
    <automated>cd /Users/ericliu/projects5/comsa_dashboard && ! grep -rn "comsamoz_CCVAoutput' not found\|section 2b\|comsamoz" --exclude-dir=.planning --exclude-dir=node_modules --exclude-dir=.git .github CLAUDE.md .claude/skills/test && grep -q -- '--input-only' .github/workflows/test.yml && diff <(grep -v '^[[:space:]]*#' .github/workflows/test.yml) <(git show HEAD:.github/workflows/test.yml | grep -v '^[[:space:]]*#') && Rscript tests/test_vacalibration_backend.R --input-only 2>&1 | tail -3 | grep -E 'Failed: 0$'</automated>
  </verify>
  <done>test.yml comment states the true exclusion reason (vacalibration -> rstan -> long compile) and local run commands; the non-comment YAML is byte-identical to HEAD; no stale claim remains outside .planning/; `--input-only` run reports Failed: 0.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| none new | Docs/comment/gitignore changes only; no code paths, inputs, or CI logic change |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-ehd-01 | T | .github/workflows/test.yml | mitigate | Verify step diffs non-comment lines against HEAD so no workflow logic or permissions change slips in with the comment edit |
| T-ehd-02 | I | Rplots.pdf removal | accept | Plot artifact contains no secrets; removing it from the tip does not need history rewriting |
</threat_model>

<verification>
- `git status` shows: D Rplots.pdf, R reference.md -> docs/troubleshooting.md, M .gitignore, M README.md, M .github/workflows/test.yml — nothing else (and nothing under .planning/ besides this quick-task's own SUMMARY).
- Both task verify commands exit 0.
</verification>

<success_criteria>
- Repo root no longer contains Rplots.pdf or reference.md; Rplots.pdf is gitignored.
- README.md has a Troubleshooting section linking docs/troubleshooting.md.
- test.yml's exclusion comment is accurate and actionable; workflow behavior unchanged.
- vacalibration backend suite `--input-only` passes with 0 failures (counts recorded).
</success_criteria>

<output>
After completion, create `.planning/quick/261203-ehd-quality-review-hygiene/261203-ehd-SUMMARY.md`
</output>
