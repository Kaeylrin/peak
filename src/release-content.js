import { version } from '../package.json'

export const releaseLabel = 'v' + version

const changelog = ['Changelog', `
  <section class="document-release">
    <div class="document-release-meta"><span class="chip">Latest release</span><time datetime="2026-12-15">December 15, 2026</time></div>
    <h3>Peak ${releaseLabel}</h3>
    <div class="release-group"><h4><span class="release-type">New</span></h4><ul>
      <li>Create or join a Squad to share tasks, plan work on a calendar, and focus together. Board edits and timer changes update across signed-in sessions.</li>
      <li>Share a single-use invite link or code that expires after 24 hours. Invite links open the Squad after sign-in.</li>
      <li>Use a Peak account to sync your personal workspace across devices. Choose whether to share your focus minutes or active status with Squad teammates.</li>
      <li>Watch the continuous Full HD Squad walkthrough at 60 fps and follow the written setup steps in the Guide.</li>
    </ul></div>
    <div class="release-group"><h4><span class="release-type">Fixed</span></h4><ul>
      <li>Existing members can open an invite without using it up. Reopening a link after a temporary error retries the join.</li>
      <li>The group timer uses the server clock across devices, and removing a shared task requires confirmation.</li>
    </ul></div>
  </section>
  <section class="document-release">
    <div class="document-release-meta"><time datetime="2026-12-04">December 4, 2026</time></div>
    <h3>Peak v1.0.1</h3>
    <div class="release-group"><h4><span class="release-type">New</span></h4><ul><li>Open the Guide inside the workspace.</li><li>Read the Privacy Policy and Terms of Use on dedicated pages.</li></ul></div>
    <div class="release-group"><h4><span class="release-type">Improved</span></h4><ul><li>Cycle through three Focus Music options with Next, including from the floating player.</li><li>Updated the mobile task form and glass surfaces for readability.</li><li>A document-style Notes editor with separate Write and Read views, an expanding title and writing area, and save status in the header.</li><li>Full HD Guide video at 60 fps with native-resolution capture, a refreshed Notes sequence, captions, and original music.</li></ul></div>
    <div class="release-group"><h4><span class="release-type">Fixed</span></h4><ul><li>Removed shadow-related rendering bands on glass cards and the sidebar in both themes while retaining their blur and translucency.</li><li>Note rows retain their identity while typing, with a static selection indicator instead of a restarting shadow animation.</li><li>Production builds preserve the same glass and modal background blur as the local app, with a build-time check for missing blur declarations.</li><li>Guide video playback stops when its dialog closes or the page is hidden.</li><li>The landing announcement and app preview no longer open the workspace.</li></ul></div>
  </section>
  <section class="document-release">
    <div class="document-release-meta"><span class="chip">First release</span><time datetime="2026-12-03">Updated December 3, 2026</time></div>
    <h3>Peak v1.0.0</h3>
    <p>A solo workspace for planning around your energy, focusing on a task, and reviewing how your week went.</p>
  </section>
  <section><h3>Plan your day</h3><ul><li>Today and Backlog for daily work, with progress counts, a visible Edit action, and estimate-based Auto weight.</li><li>A dedicated Notes view with search, formatting, and automatic saving. Quick Capture can save ideas or turn them into tasks.</li><li>Clock Speed, Throttle, and Energy Map for picking work and finding a time that fits.</li></ul></section>
  <section><h3>Focus and follow through</h3><ul><li>Pipeline, focus timers, Cooldown, distraction logging, and optional Focus Music with a movable player that stays available across workspace pages.</li><li>Formatted task and session notes, daily habits, and end-of-day reflection.</li></ul></section>
  <section><h3>Recent improvements</h3><ul><li>Task drafts survive navigation, and browser Back returns to the previous workspace page.</li><li>Energy and focus duration controls update in place. Task weights use a neutral effort meter.</li><li>Focus Music continues across sidebar navigation and supports draggable controls and optional picture-in-picture.</li><li>Async guards protect workspace loading and profile updates.</li></ul></section><section><h3>Review and manage your workspace</h3><ul><li>All-time totals, monthly focus, weekly patterns, and filterable session history with manual logging.</li><li>Export and restore backups, Light and Dark themes, Bubble sound effects with mute controls, and an updated continuous 60 fps Guide video.</li></ul></section>`]

export const documents = {
  '#changelog': changelog,
  '#changelog-v1.1.0': changelog,
  '#changelog-v1.0.1': changelog,
  '#changelog-v1.0.0': changelog,
  '#changelog-v0.1.0': changelog,
}
