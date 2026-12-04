import { version } from '../package.json'

export const releaseLabel = 'v' + version

const changelog = ['Changelog', `
  <section class="document-release">
    <div class="document-release-meta"><span class="chip">Latest release</span><time datetime="2026-12-04">December 4, 2026</time></div>
    <h3>Peak ${releaseLabel}</h3>
    <ul><li>Choose between Focus Music options and skip to the next track from the floating player.</li><li>Open the Guide in a dialog inside the workspace.</li><li>Improved the mobile task form and improved the frosted backgrounds of dialogs and floating controls for better readability.</li><li>Made the landing page announcement and app preview non-clickable.</li></ul>
  </section>
  <section class="document-release">
    <div class="document-release-meta"><span class="chip">First release</span><time datetime="2026-12-03">Updated December 3, 2026</time></div>
    <h3>Peak v1.0.0</h3>
    <p>A solo workspace for planning around your energy, focusing on a task, and reviewing how your week went.</p>
  </section>
  <section><h3>Plan your day</h3><ul><li>Today and Backlog for daily work, with progress counts, a visible Edit action, and estimate-based Auto weight.</li><li>A dedicated Notes view with search, formatting, and automatic saving. Quick Capture can save ideas or turn them into tasks.</li><li>Clock Speed, Throttle, and Energy Map for picking work and finding a time that fits.</li></ul></section>
  <section><h3>Focus and follow through</h3><ul><li>Pipeline, focus timers, Cooldown, distraction logging, and optional Focus Music with a movable player that stays available across workspace pages.</li><li>Formatted task and session notes, daily habits, and end-of-day reflection.</li></ul></section>
  <section><h3>Recent improvements</h3><ul><li>Task drafts survive navigation, and browser Back returns to the previous workspace page.</li><li>Energy and focus duration controls update in place. Task weights use a neutral effort meter.</li><li>Focus Music continues across sidebar navigation and supports draggable controls and optional picture-in-picture.</li><li>Async guards protect workspace loading and profile updates.</li></ul></section><section><h3>Coming soon</h3><p>Account sync and Squad are in development. A production database has not been connected, and live account and shared-workspace flows are pending verification.</p></section><section><h3>Review and manage your workspace</h3><ul><li>All-time totals, monthly focus, weekly patterns, and filterable session history with manual logging.</li><li>Export and restore backups, Light and Dark themes, Bubble sound effects with mute controls, and an updated continuous 60 fps Guide video.</li></ul></section>`]

export const documents = {
  '#changelog': changelog,
  '#changelog-v1.0.1': changelog,
  '#changelog-v1.0.0': changelog,
  '#changelog-v0.1.0': changelog,
  '#privacy': ['Privacy', `
    <p class="document-intro">Peak currently saves your guest workspace in this browser. Account sync and Squad are coming soon.</p>
    <section><h3>Guest workspace</h3><p>Peak stores guest tasks, notes, habits, check-ins, focus history, settings, and reflections in browser storage. To transfer your progress now, export a backup and restore it in Peak on your other browser or device.</p></section>
    <section><h3>Accounts and Squad are coming soon</h3><p>A production database has not been connected. Automatic cross-device sync and shared Squad workspaces are pending setup and live verification. This notice will be updated before those features launch to explain the information stored and shared.</p></section>
    <section><h3>Export, restore, or delete</h3><p>Exporting creates a file on your device. Keep that file somewhere you trust because it can contain your notes and history. Restoring replaces the current workspace after confirmation. Use <strong>Settings → Delete all my data</strong> to clear workspace content, or clear Peak’s site data through your browser to remove stored workspace data and preferences.</p></section>
    <section><h3>External services</h3><p>The page requests its fonts from Google Fonts. Pressing <strong>Play</strong> or choosing <strong>Open in YouTube</strong> in Focus Music connects to YouTube. Google describes how these services handle information in its <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p></section>
  `],
  '#terms': ['Terms of use', `
    <p class="document-intro">Peak currently provides a guest workspace for personal planning, notes, habits, and focus. Updated December 3, 2026.</p>
    <section><h3>Your workspace</h3><p>You’re responsible for the content you add and for keeping copies of anything important. Browser cleanup, device changes, and restoring a backup can remove or replace work. Use <strong>Export backup</strong> if you need a copy.</p></section>
    <section><h3>Feature availability</h3><p>Account sign-in, automatic sync, and Squad are coming soon. Use the guest workspace and backup export and restore to manage your progress today. Features may change as Peak develops.</p></section><section><h3>Planning and timers</h3><p>Peak offers suggestions based on your check-ins and activity. You decide what to schedule and when to take a break. Browser and device settings can affect timers and alerts.</p></section>
    <section><h3>Optional music</h3><p>Focus Music uses a third-party player. Playback depends on YouTube and your connection. Picture-in-picture and background playback also depend on your browser and its permissions. Use of the player is governed by the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>.</p></section>
    <section><h3>Feedback</h3><p>Report a bug or share feedback on <a href="https://github.com/Kaeylrin/peak/issues" target="_blank" rel="noopener noreferrer">Peak’s GitHub issue tracker</a>. Leave personal workspace information out of public reports.</p></section>
  `],
}
