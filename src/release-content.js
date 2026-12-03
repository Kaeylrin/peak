import { version } from '../package.json'

export const releaseLabel = 'v' + version

const changelog = ['Changelog', `
  <section class="document-release">
    <div class="document-release-meta"><span class="chip">First release</span><time datetime="2026-12-02">December 2, 2026</time></div>
    <h3>Peak ${releaseLabel}</h3>
    <p>A solo workspace for planning around your energy, focusing on a task, and reviewing how your week went.</p>
  </section>
  <section><h3>Plan your day</h3><ul><li>Today and Backlog for daily work, with progress counts, a visible Edit action, and estimate-based Auto weight.</li><li>A dedicated Notes view with search, formatting, and automatic saving. Quick Capture can save ideas or turn them into tasks.</li><li>Clock Speed, Throttle, and Energy Map for picking work and finding a time that fits.</li></ul></section>
  <section><h3>Focus and follow through</h3><ul><li>Pipeline, focus timers, Cooldown, distraction logging, and optional Focus Music.</li><li>Formatted task and session notes, daily habits, and end-of-day reflection.</li></ul></section>
  <section><h3>Review and manage your workspace</h3><ul><li>All-time totals, monthly focus, weekly patterns, and filterable session history with manual logging.</li><li>Local backups, Dark and Light themes, Bubble sound effects, and a step-by-step Guide.</li></ul></section>`]

export const documents = {
  '#changelog': changelog,
  '#changelog-v1.0.0': changelog,
  '#changelog-v0.1.0': changelog,
  '#privacy': ['Privacy', `
    <p class="document-intro">Guest data stays in your browser. Signed-in personal progress syncs to your account.</p>
    <section><h3>Guest workspace</h3><p>Peak stores guest tasks, notes, habits, check-ins, focus history, settings, and reflections in browser storage. Your guest workspace returns when you sign out. To transfer it to an account, export a backup from the original browser, sign in, and restore that backup.</p></section>
    <section><h3>Personal account data</h3><p>When you sign in, Peak syncs your personal progress with the configured Supabase project. Your personal workspace is private to your account. A running timer and pending edits can temporarily remain in browser storage. A running timer stays on the device where it started. Completed focus history syncs across devices.</p></section>
    <section><h3>Squad data</h3><p>If you sign in to Squad, the configured Supabase project stores your account, shared tasks, membership, timer, and the profile details you save. Squad members can see your display name, photo or initials, and bio. Shared focus totals and active status are optional. Your sign-in email stays out of member profiles.</p></section>
    <section><h3>Export, restore, or delete</h3><p>Exporting creates a file on your device. Keep that file somewhere you trust because it can contain your notes and history. Restoring replaces the current workspace after confirmation. Use <strong>Settings → Delete all my data</strong> to clear workspace content, or clear Peak’s site data through your browser to remove stored workspace data and preferences.</p></section>
    <section><h3>External services</h3><p>The page requests its fonts from Google Fonts. Pressing <strong>Play</strong> or choosing <strong>Open in YouTube</strong> in Focus Music connects to YouTube. Google describes how these services handle information in its <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p></section>
  `],
  '#terms': ['Terms of use', `
    <p class="document-intro">Peak is a planning and focus tool for guest, account, and Squad workspaces.</p>
    <section><h3>Your workspace</h3><p>You’re responsible for the content you add and for keeping copies of anything important. Browser cleanup, device changes, and restoring a backup can remove or replace work. Use <strong>Export backup</strong> if you need a copy.</p></section>
    <section><h3>Planning and timers</h3><p>Peak offers suggestions based on your check-ins and activity. You decide what to schedule and when to take a break. Browser and device settings can affect timers and alerts.</p></section>
    <section><h3>Optional music</h3><p>Focus Music uses a third-party player. Playback depends on YouTube and your connection. Use of the player is governed by the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>.</p></section>
    <section><h3>Feedback</h3><p>Report a bug or share feedback on <a href="https://github.com/Kaeylrin/peak/issues" target="_blank" rel="noopener noreferrer">Peak’s GitHub issue tracker</a>. Leave personal workspace information out of public reports.</p></section>
  `],
}
