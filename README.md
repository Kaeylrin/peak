# Peak v1.0.0

Peak is a local-first productivity app. Plan your day, start a focus session, and review how your time went.

## Run locally

Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. If Vite reports another dev process for this project, open the URL in that message to use the running server.

Run `npm test` for the workspace tests and `npm run lint` to check the source. Use `npm run build` to create the static site in `dist/` and `npm run preview` to serve that build locally.

## Solo workspace

Open **Guide** from the landing page or workspace for step-by-step tutorials and a short visual walkthrough.

- Open Peak from the landing page. Clear the example data when you’re ready to use your own tasks.
- Add tasks from Today or Backlog. Enter an estimate and watch Auto weight update, or type a shortcut like `Write intro 45m heavy`. Select **Edit** beside a task to update its details.
- Open **Notes** to write, format, and search standalone notes. **Quick Capture** saves ideas there too and can turn them into tasks.
- Check in on Today to get an energy-matched task. Throttle shows up to three Light tasks when energy is low. Start focus, take a cooldown, and check in again.
- Use Pipeline to see queued, active, cooling-down, and completed tasks. Energy Map shows your typical energy by hour and suggests open times to schedule a task.
- Edit task notes with the formatting toolbar. Review shows all-time and monthly focus, weekly patterns, and filterable history. Log past focus to record completed time from outside Peak.
- Peak starts in Light mode and remembers your choice when you switch themes with Appearance. Settings controls interface sounds and timer alerts individually.
- Use the Focus Music card on Today or beside the focus timer. Pick a track with Next and press Play to load YouTube.
- Export or restore a workspace backup in Settings. Restore replaces the current workspace after confirmation. Earlier workspace data is migrated when Peak opens, then saved on the next edit.

## Source layout

- `index.html` and `src/peak.css` contain the landing page, workspace shell, and shared styles.
- `src/peak.js` renders the preview and workspace, and handles workspace interactions.
- `src/workspace/peak-plan.js` validates backups and migrates earlier workspace data.

Peak’s solo workspace runs without sign-in. Follow the [Supabase setup guide](./SUPABASE.md) to enable the optional Squad workspace. Solo records stay in the browser.
