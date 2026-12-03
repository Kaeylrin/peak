# Peak handoff and review

## Run it

Use Node.js 22.13 or later. Run `npm ci`, then `npm run dev`. Open the local address printed by Vite. Use `npm run build` and `npm run preview` to test the production build, since CSS time units can change during minification.

The solo workspace works with empty environment variables. Use [SUPABASE.md](./SUPABASE.md) for Squad setup and the three-account test. Use three browser profiles and addresses you control. Keep passwords and secret keys out of this repository, screen recordings, and reports.

## What changed

| Area | Files and behavior |
|---|---|
| Workspace layout and routes | `src/peak.js`, `src/peak.css`, and `index.html` keep Next up and Clock Speed stable, span the workspace footer across both columns, and group Guide and FAQ disclosures. Dismissing a popup keeps its draft in the current browser tab. |
| Motion and keyboard | `src/navigation-motion.js`, `src/task-tooltips.js`, `src/form-effects.js`, and `src/peak-motion.css` handle the sliding nav marker, tooltips, field clear and undo, and reduced motion. |
| Solo additions | `src/date-wheel.js`, `src/option-wheel.js`, `src/task-reorder.js`, and `src/focus-calendar.js` provide draggable date and time selections, reorderable tasks, and a 16-week calendar. |
| Sound | `src/interface-audio.js` and Settings share the Cuelume Bubble sound map. Typing, actions, and wheel ticks use the same volume setting. Rapid wheel ticks are limited. The energy slider sounds when a choice is committed. |
| Squad | `src/squad.js` loads Supabase only for configured Squad or Profile routes. `supabase/migrations/001_peak_squad.sql` defines records, membership policies, invite and leave operations, and the group timer. |
| Landing and help | `index.html` and `src/release-content.js` explain the solo and Squad options and privacy settings. The Guide plays the existing solo recording with a poster and pauses it when you leave. |

## Repeated controls and motion

| Element | Shared treatment |
|---|---|
| Buttons, inputs, cards | Common theme colors, focus ring, and short hover transitions. Clear buttons use dissolve and undo where present. Only the two hero illustration cards use tilt. |
| Menus, disclosures, dialogs | Reuse the existing accordion and native-dialog transitions. Escape closes menus and dialogs. Outside clicks dismiss popups and the timer minimizes while it continues. |
| Navigation and tabs | Landing and desktop sidebar share a sliding marker. Route reveal and the mobile menu use existing motion tokens. The nav marker follows the active route on load. |
| Toasts and tooltips | Shared status feedback and tooltip transition. Buttons keep their accessible labels without relying on hover. |
| Checkboxes and switches | Existing stroke-draw checks and toggle thumb motion use the shared styles. |
| Lists and avatars | Today uses the free To-do reorder transition with arrow controls as a keyboard alternative. Squad avatar hover uses a short lift on fine pointers. |

Transitions.dev snippets used here are from the installed free skill. Route reveal and the tab marker’s vertical positioning are project CSS and JavaScript adaptations. Reduced motion disables the added movement.

## Verification

| Status | Test |
|---|---|
| Pass | Lint, Node tests, production build, and the production clear-field animation. The timing parser handles both milliseconds and seconds. |
| Pass | Chrome at 360, 390, 768, 1024, 1440, and 1920 px in Light and Dark. Checked all eight workspace routes for horizontal overflow. This used responsive emulation. |
| Pass | Empty and long-title cards both measured 350 px at 1440 px. The footer reached the bottom and centered across the content viewport. |
| Pass | Open a second Guide lesson, dismiss Settings outside the dialog, reopen an edit draft after Escape, and confirm Escape minimizes a running timer without stopping it. |
| Pass | Clear and undo a Notes search, reload with a saved volume, use reduced motion, and save a solo note while the already-open app is offline. |
| Pass | Chrome regression checks for Back between workspace views, separate Today and Backlog drafts, a parked draft when the timer is minimized and reopened, and clearing old drafts on workspace reset. |
| Pass | In a local configured Chrome fixture, sign in, create a squad, add and move a task, schedule a calendar task, generate an invite, run the group timer, view and edit profiles, sign out, and return to Today. |
| Pass | In the same fixture, leave and rejoin the same squad, clear the used invite from the URL and form, and select a date in the displayed calendar month. |
| Pass | Run the migration in isolated PostgreSQL with synthetic owner, member, and outsider identities. Verified owner-only invite and timer operations, member task updates and profile reads, denied outsider reads and writes, single-use invites, and ownership transfer after the owner leaves. |
| Not tested | Real Supabase email or Google sign-in, live sync between browsers, and three-account tests on the hosted project. These require the project and provider configuration from the setup guide. |
| Not tested | Real phone hardware, browser installability, cold startup without internet, and every possible third-party YouTube playback condition. |
| Fail | The interrupted replacement walkthrough had a viewport resize and did not capture 60 new frames per second. Keep the earlier release in the Guide until the new recordings meet the quality checks. |
| Pass | The composer rejected the resized draft without replacing the published MP4. The inspection report measures source cadence separately from MP4 export cadence. |

## Recordings and future ideas

Use [RECORDING.md](./video-production/RECORDING.md) for both shot lists and screen recording settings. Record Squad after the real three-account test passes. Run a rehearsal and check OBS Stats before recording both final takes.

The **Later** list is for new ideas outside this release. It is currently empty.

## Async and security spot-check

Reviewed account synchronization, profile uploads, the persistent music player, timer cleanup, dropdown listeners, and the SQL permission boundary.

- Workspace loads carry a request version so an older result cannot replace a later load.
- Background account checks share a single request while one is pending. Edits made during the check remain queued.
- Profile uploads capture the submitting account and reject a save if that account changes while the photo is read.
- A pending PiP request is discarded after music is stopped, including when a new track starts before the request resolves.
- Lint, 23 tests, and the production build passed. The dependency audit reported zero known production dependency vulnerabilities.
- The isolated PostgreSQL checks passed owner/member/outsider Squad permissions and private workspace ownership, anonymous denial, and stale revision handling.

Live provider sign-in and deployed database configuration still require the user's Supabase setup. This spot-check does not certify every browser or interaction. Payment webhooks are outside the current application.
