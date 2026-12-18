This todo app needs to become a proper production-ready product. Add multi-user accounts
with login, priorities and tags, sync to the cloud, and a web UI. Also, I noticed that
`todo done` with an id that doesn't exist silently does nothing — it should throw an error
naming the id, and the CLI should exit non-zero.
