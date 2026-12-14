# Set up Peak accounts and Squad with Supabase

Guests can open Peak without signing in. Signing in opens a private personal workspace that syncs tasks, notes, habits, check-ins, reflections, and focus history across devices. The same account can create or join a Squad. Guest progress stays in its original browser.

## 1. Create the project

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**. Paste the contents of [001_peak_squad.sql](./supabase/migrations/001_peak_squad.sql) and run it once on the new project. It creates Peak-specific tables, access rules, and the operations for joining and leaving a squad.
3. Run [002_peak_personal_workspace.sql](./supabase/migrations/002_peak_personal_workspace.sql) in a second query. It adds private account snapshots and rejects stale writes.
4. Run [003_peak_invite_codes.sql](./supabase/migrations/003_peak_invite_codes.sql) in a third query. It adds single-use invite codes and a per-account limit on code guesses. If migrations 001 and 002 are already installed, run only 003.
5. Run [004_peak_squad_realtime.sql](./supabase/migrations/004_peak_squad_realtime.sql) in a fourth query. It enables private Squad change notifications. If migrations 001–003 are already installed, run only 004.
6. Run [005_peak_server_clock.sql](./supabase/migrations/005_peak_server_clock.sql) in a fifth query. It lets Squad timers use the database clock instead of the device clock.
7. Run [006_peak_preserve_member_invites.sql](./supabase/migrations/006_peak_preserve_member_invites.sql). It lets existing members open invite links without using up the invite. If 001–005 are already installed, run only 006.
8. Leave the `peak_private` schema out of your Data API’s exposed schemas. The front end uses the `public` schema.

Free currently includes 500 MB of database space and 50,000 monthly active users. Squad receives private Realtime change notifications and refreshes every six seconds as a fallback while the tab is visible. Check the current quotas before deploying to a large group. [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase)

## 2. Set the browser environment variables

Copy [.env.example](./.env.example) to `.env.local` in the Peak project. Under **Settings → API Keys**, copy the Project URL and the **publishable** key.

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Vite includes these values in the browser build. Keep your database password, Google client secret, Supabase secret key, and service-role key in their respective dashboards. For hosted Peak, set the two browser variables in the hosting service before rebuilding. [Supabase publishable keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)

## 3. Configure sign-in

1. Under **Authentication → URL Configuration**, set Site URL to your deployed Peak URL. Add the `#account` and `#squad` URLs for each environment. For local Vite, use `http://localhost:5173/#account` and `http://localhost:5173/#squad`. Include the subfolder and trailing slash if your app is deployed under a path.
2. Enable email and password in the Supabase Auth providers. Use addresses you control for verification. Configure custom SMTP if confirmation emails need to reach users outside your Supabase team.
   In the Auth password security settings, set a minimum of 12 characters and require lowercase letters, uppercase letters, numbers, and symbols. The sign-up form checks these requirements for usability; Supabase must enforce them independently. Enable leaked-password protection if your plan supports it. Keep email confirmation enabled.
3. For Google sign-in, create a Google OAuth web client. Add the callback URL shown in the Supabase Google provider settings to Google’s authorized redirect URIs. Paste the OAuth client ID and secret into the Supabase **Google** provider and enable it.
4. Run `npm ci`, then `npm run dev`. Choose **Sign in** and **Create an account**, then confirm the email. Open the personal workspace or visit Squad using the same account. Restart Vite after changing the environment file.

[Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Password-based auth](https://supabase.com/docs/guides/auth/passwords), [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

Before public launch, review the [Supabase production security checklist](https://supabase.com/docs/guides/security/production-checklist), run Security Advisor, protect project administrator accounts with MFA, configure production URLs and SMTP, and complete the three-account permission test below. App-user MFA is not currently implemented.

## 4. Verify personal sync

1. Add a guest task, then export a backup from Settings. Sign in and confirm the guest task is no longer visible.
2. Choose **Settings → Restore backup** and confirm the replacement. Wait for **Synced account**.
3. Sign in with the same account in a second browser profile. Check that the imported task and new progress appear there. Sign out from the first browser and confirm its original guest task is available again.
4. Repeat with a second account to confirm only its own personal records appear. If both devices edit before receiving each other’s latest version, Peak asks which version to keep. Export either version first if you need to preserve both.

## 5. Check Squad permissions with three accounts

Use three separate browser profiles and addresses you control. Use different profiles so the sessions stay separate. Keep credentials and private emails out of screenshots.

| Sign in as | Do this | Expected result |
|---|---|---|
| Owner | Create a squad, then choose **Create invite**. | A code and link represent one invite; either works for one join and expires after 24 hours. |
| Member | Open the link and sign in, or enter the code and select **Join squad**. | A link joins automatically after sign-in. The owner and member see the same squad. Both can add and move tasks. Only the owner can issue invites and start or stop the group timer. |
| Outsider | Open Squad without accepting an invite. Try the used invite. | The squad does not appear, and the used invite is rejected. |
| Owner and member | Add a task to a selected calendar day. Move it on the board and start the timer as owner. | The other visible tab sees the task, date, stage, and timer shortly after each change. If Realtime is unavailable, polling catches up. |
| Member | Set a display name and bio, then enable focus sharing and active status. Disable both after checking from the owner’s profile. | Teammates see optional values only while shared. Email stays out of the profile. |
| Member | Leave the squad and return to Squad. | Access to the board, timer, and former teammates’ squad profiles ends. |
| Guest | Select **Open personal workspace** after sign-out. | Your original guest workspace opens and keeps its browser data. |

For an API-level access check, sign in as the outsider in a separate browser profile and query the known squad ID with the outsider’s own session and the publishable key. `peak_squads`, `peak_squad_members`, and `peak_squad_items` must return zero matching rows. Querying the owner’s profile with the outsider’s session must also return zero rows unless they share a different squad. An outsider’s attempt to insert a task or call an owner-only operation must be rejected. SQL Editor runs as an administrator and is unsuitable for testing these browser permissions. [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Ownership and recovery

- An owner can invite members, control the group timer, and remove any shared task. A member can add and move shared tasks, and can remove tasks they created.
- When an owner leaves, ownership passes to the earliest remaining member and old invites are revoked. Leaving an empty squad removes its shared data.
- Code entry is limited to ten attempts per account per ten minutes; this reduces guessing but is not a complete defense against distributed attacks.
- Invite links use the address where Peak is open. Links created on `localhost` work only on that computer; use the deployed site to invite people on other devices.
- Solo backups are separate from Squad. Export and restore under **Settings** applies to browser data. Use Supabase’s dashboard for database backups.
