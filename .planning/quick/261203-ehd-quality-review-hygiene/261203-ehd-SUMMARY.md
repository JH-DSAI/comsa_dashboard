---
status: complete
quick_id: 261203-ehd
---

# Quick 261203-ehd: Quality review hygiene

- Untracked and gitignored Rplots.pdf.
- Moved reference.md to docs/troubleshooting.md (100% rename); added README Troubleshooting link.
- Rewrote the stale test.yml comment: the suite is excluded because vacalibration needs rstan (long compile). Local run commands are included. The false "halts at section 2b" claim is gone. Non-comment YAML is unchanged.
- `Rscript tests/test_vacalibration_backend.R --input-only`: `Tests: 515 | Passed: 515 | Failed: 0`, exit 0.

Deviations: none.
