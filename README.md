# Juno — Research Dashboard

Juno runs without a build step. The configured app uses Google sign-in and Supabase. An installation with no cloud configuration uses local browser storage.

## Run it

Open `index.html` in a browser, or serve this folder with any static-file server.

## Research workspace

- In **Today**, choose **Customize Today** to set each widget's position, width or visibility. Start a timed session for an unblocked task or use unassigned focus. A running timer uses the system clock. Juno records elapsed seconds when you finish or the timer expires. Closed tabs process expiration on reopening. Only one timer per dashboard is supported.
- Press **Ctrl + Shift + Space** to capture an idea, question, paper, note or task. Open a task by its title to set a prerequisite within its workspace. Completing a recurring task creates its next occurrence, based on the previous due date or today. Reopening and completing the same instance does not create another copy.
- In **Research**, use the register for hypotheses, methods, decisions, datasets, questions, gaps and ideas. **Connections** opens a record map. Select **Manage links** to add a typed relationship or remove an existing one. The diagram shows up to ten neighbours. The list includes every connected item. Titles in double brackets resolve by title, so use unique page names or explicit links.
- Open an experiment title for the run, its inputs, results and linked evidence. Use **Link evidence** to add supporting or contradictory records. Follow-up tasks start in the experiment workspace and remain linked.
- In notes, select **Page settings** for an icon, color strip or parent. Add a subpage or database. Use the block handle to drag, or focus it and press Alt + Up/Down. Press / in an empty block for tables, equations, code, images and dividers. Image blocks use HTTPS URLs. Preview renders Markdown. Each page can store one editable pipe-delimited database, with filter, sort, table and card views. Use dashboard JSON backups for structured data.
- **Insights** offers weekly and monthly Markdown reports for the selected week or its Monday's month. Weekly trends use dated completions. Focus totals use measured seconds, separate from the duration of checked calendar sessions. Word counts include all text in pages last edited during the week. The heatmap counts log entries, including the first writing edit per page per day.

### Paper feed

Open **Paper feed** in the sidebar, Today or Literature. **Interests** accepts up to 15 topics. Existing interests take precedence over the suggested population genetics topics. Only the search terms and their public synonyms go into the requests to Crossref and Europe PMC. Set interests to topics you are comfortable querying publicly.

- The feed uses today and the previous 29 local calendar days. It excludes incomplete dates, future publications, saved records and hidden items. Choose **Hidden** to restore dismissed papers. **Newest** orders matches by publication date. **For you** weights title and abstract terms, related concepts, recency and shared words with active projects and up to 60 recent library titles. The match reason is descriptive, not an assessment of paper quality.
- **Semantic ranking** optionally downloads MiniLM and its browser runtime from Hugging Face and jsDelivr. A local worker compares up to 60 candidates with your interests and up to 30 project or paper descriptions. This extra ranking applies until the next refresh. If the download fails, ordinary topic matching still works.
- Refresh runs every three hours while visible, on a new day, or manually. Search results are sampled from both providers, merged by DOI or normalized title and cached in session storage per account. Coverage depends on available dates and abstracts. **Save to library** opens the existing paper form and creates a reading page on save.

### Reading and exchange

- Add a DOI to look up metadata on Crossref, or choose **+ PDF** to extract embedded metadata and a first-page DOI candidate. Check the fields before saving. PDF reading time is a rough extrapolation from first-page words at 220 words/minute. Edit details for comparison fields and estimates.
- PDF.js reads the selected file on this device. The paper record stores page bookmarks, selected text and notes. Reopen the local file after leaving its page. **Select text** switches from the rendered page to extracted text. Select a passage and choose **Highlight**. Matching uses page number, file fingerprint and quoted text. Repeated passages can match the first occurrence. Scans require an existing text layer.
- **Find citations** requests Crossref references for a DOI and displays matches within your saved library. Coverage depends on deposited identifiers. The comparison table uses the fields you enter. **Zotero import** reads CSL JSON. **BibTeX** exports journal article entries.
- **Planner** imports timed, same-day events from a Google Calendar or Outlook ICS export for the next 90 days. Choose a destination workspace. Re-imports skip identical occurrence IDs. All-day, overnight and unsupported timezone events are skipped. Review series exceptions and timezones before relying on imported schedules. Export creates a 90-day ICS snapshot. Calendar and Zotero exchange are manual.
- PDF.js and ical.js load from jsDelivr on demand. Imported events and annotations are saved like other dashboard data and may sync to your Supabase account. PDF binaries remain local.

### Assistant

Choose **Research > Assistant**, select sources and inspect **Preview prompt**. Search and prompt download work without a model. Meeting and weekly prompts include the review across all workspaces. **Generate locally** calls the Ollama chat endpoint at `http://127.0.0.1:11434/api/chat` with the displayed prompt. Use an installed local model and allow the dashboard origin in the service if necessary. Browser network restrictions may block this request. No model or credentials are bundled. Generated citations are suggestions to check against the linked records. Extracted tasks open for review before saving.

### Verification

Run `node studio-smoke.cjs` with Node 22+ and Chrome on Windows. Set the CHROME environment variable to override the browser path. The test starts an isolated temporary browser profile and a loopback server, disables the cloud config, and uses synthetic data. CDN access is needed for calendar and PDF tests. The assistant response is simulated.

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
