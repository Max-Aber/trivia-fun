# Decisions

Short log of choices the build instructions did not settle, and why.

- **Question files moved** from `questions/` to `data/questions/` (contents unchanged) to match the
  folder map.
- **`all.json` left in the root.** It looks like a combined copy of the 20 category files. The app
  never reads it. Delete it if it is no longer needed.
- **TypeScript 6.0.3, not 7.** TypeScript 7 is the newest, but typescript-eslint (an allowed
  package) only supports TypeScript below 6.1.
- **`@types/node` 24.x** to match the Node 24 LTS target, not the newest 26.x types.
- **`.gitattributes` forces LF line endings** so Prettier's check passes on Windows checkouts.
- **`.prettierignore`** skips the question data, generated files and the lock file.
- **`ignore-scripts=true` works with every allowed package.** Vite 8 ships its native bundler as
  a normal optional package, so no install script is needed and no exception is required.
- **`.github/` is excluded from lint.** It holds an editor tool's files, not app code.
