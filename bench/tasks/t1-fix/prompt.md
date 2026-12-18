Bug: `todo done <id>` with an id that doesn't exist silently does nothing. It should fail
instead: `markDone` should throw an error that names the id, and the CLI should print the
error and exit with a non-zero code. Please fix it.
