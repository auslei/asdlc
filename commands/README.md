# Add slash commands here

Drop a command as `commands/<name>.md`, add a `command` entry to `manifest.json`
(`defaultScope: "project"`, `portable: false`), then run `node scripts/check.mjs`.
The installer copies it into the scope's `.claude/commands/`.

Commands are Claude-Code-native; other tools don't read them.
