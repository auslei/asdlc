From: docs/completed/workflow-sizing-20261223.md (found while running the benchmark, 2026-12-22).

# Benchmark: let a run use its chosen stack's test runner

**Why:** t4 lets the model pick the stack. The unattended run only allows `node`, `npm`, `git`, `ls` and `mkdir`. When the model picks Python it cannot run its own tests, so it ships code it never ran and says so.

**Idea:** allow the common runners (`python3`, `pytest`, `go`, `cargo`) in `bench/run.mjs`, or tell the model in the t4 prompt which runtimes it may use.

**Open points:**
- A wider allow-list changes arm A too, so earlier t4 numbers stop being comparable. Re-run both arms.
