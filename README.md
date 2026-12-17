# Juno — Research Dashboard

Juno runs without a build step. The configured app uses Google sign-in and Supabase. An installation with no cloud configuration uses local browser storage.

## Run it

Open `index.html` in a browser, or serve this folder with any static-file server.

## Current capabilities

- Drag tasks between To do, In progress and Done on Today or a workspace board. Use the status menu on touch screens or with a keyboard. Click a title to edit it. Today includes all active workspaces.
- Today shows priorities, scheduled sessions, deadlines and active projects. Ctrl/Cmd + K opens search.
- Planner supports day, week and month views. Select an open task or drag it to a day to schedule time. Weekly assignments retain the original morning and afternoon selections.
- Workspaces include a task board, milestones, resources, activity, experiments and linked papers.
- In a note, use + to insert a block or press / on an empty line to select a heading, bullet, numbered item, checklist or callout. Enter continues lists. Press Enter on an empty item to end the list. Switch to Markdown for direct editing. Notes with fenced code open in Markdown mode.
- Notebook supports daily and decision templates, Markdown export, autosave and up to 20 previous versions per note. Link pages with `[[Note title]]`. Preview loads KaTeX for dollar-delimited math and highlight.js for fenced code on demand.
- Literature supports Crossref discovery, DOI deduplication, multiple workspace links and reading notes.
- Insights uses Monday through Sunday and dated completions. Checked sessions count their scheduled duration. Earlier tasks without completion dates have no weekly attribution.
- Recovery restores deleted items. JSON imports merge into the current dashboard and preserve changed projects as separate copies. Export includes downloadable private images and retains storage paths for unavailable files.

## Cloud sync and Google sign-in

The Supabase cloud foundation is built into the app. Follow [CLOUD_SETUP.md](CLOUD_SETUP.md) to run the secure schema, enable Google sign-in, and add your project's URL and publishable key to `supabase-config.js`.

Once connected, the dashboard loads a private per-user cloud state on sign-in and securely syncs later changes. Google sign-in requests only basic identity; it does not request access to Google Drive, Gmail, or Calendar.

## Storage provider

The existing database schema and project IDs are supported. Pending cloud edits use account-specific browser keys. The legacy `fieldwork-data` key belongs to local mode.

For a future server, install `window.junoProvider` before `app.js` runs. The adapter in `storage.js` defines the contract. Implement `session()`, `listen(callback)`, `login()`, `logout()`, `read(userId)`, `save(snapshot, version)`, `upload(path, file)`, `download(path)` and `imageURL(path)`. Return a user with a stable ID, a snapshot with `data` and `version`, and the new version after each save. Enforce ownership from the authenticated session on the server. Compare versions atomically and reject conflicts with code `40001`. Use a null version for creation. Downloads return a Blob.
