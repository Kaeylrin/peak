# Set up Peak Squad with Supabase

Peak’s solo workspace opens without sign-in. Squad turns on when you add your project’s URL and publishable key. The database receives shared tasks, dates, memberships, the group timer, and profile fields you save. Your solo tasks, notes, sessions, energy, and habits stay in your browser. Sharing your total focus minutes is a separate choice in Profile.

## 1. Create the project

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**. Paste the contents of [001_peak_squad.sql](./supabase/migrations/001_peak_squad.sql) and run it once on the new project. It creates Peak-specific tables, access rules, and the operations for joining and leaving a squad.
3. Leave the `peak_private` schema out of your Data API’s exposed schemas. The front end uses the `public` schema.

Free currently includes 500 MB of database space and 50,000 monthly active users. Squad refreshes its shared view every six seconds while the tab is visible. Check the current quotas before deploying to a large group. [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase)

## 2. Set the browser environment variables

Copy [.env.example](./.env.example) to `.env.local` in the Peak project. Under **Settings → API Keys**, copy the Project URL and the **publishable** key.

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Vite includes these values in the browser build. Keep your database password, Google client secret, Supabase secret key, and service-role key in their respective dashboards. For hosted Peak, set the two browser variables in the hosting service before rebuilding. [Supabase publishable keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)

## 3. Configure sign-in

1. Under **Authentication → URL Configuration**, set Site URL to your deployed Peak URL. Add the complete URLs Peak uses for local and deployed redirects. For local Vite, use `http://localhost:5173/#squad`. For a subfolder deployment, include the subfolder and trailing slash, for example `https://example.com/peak/#squad`.
2. Enable email and password in the Supabase Auth providers. Use addresses you control for verification. Configure custom SMTP if confirmation emails need to reach users outside your Supabase team.
3. For Google sign-in, create a Google OAuth web client. Add the callback URL shown in the Supabase Google provider settings to Google’s authorized redirect URIs. Paste the OAuth client ID and secret into the Supabase **Google** provider and enable it.
4. Run `npm ci`, then `npm run dev`. Open **Squad** from the landing page, choose **Create an account**, and confirm the email. The team workspace opens after sign-in. Restart Vite after changing the environment file.

[Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Password-based auth](https://supabase.com/docs/guides/auth/passwords), [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## 4. Check permissions with three accounts

Use three separate browser profiles and addresses you control. Use different profiles so the sessions stay separate. Keep credentials and private emails out of screenshots.

| Sign in as | Do this | Expected result |
|---|---|---|
| Owner | Create a squad, then choose **Create invite link**. | One invite works for one join and expires after 24 hours. |
| Member | Use the link, sign in, and select **Join squad**. | The owner and member see the same squad. Both can add and move tasks. Only the owner can issue invites and start or stop the group timer. |
| Outsider | Open Squad without accepting an invite. Try the used invite. | The squad does not appear, and the used invite is rejected. |
| Owner and member | Add a task to a selected calendar day. Move it on the board and start the timer as owner. | The other visible tab sees the task, date, stage, and timer on the next refresh. |
| Member | Set a display name and bio, then enable focus sharing and active status. Disable both after checking from the owner’s profile. | Teammates see optional values only while shared. Email stays out of the profile. |
| Member | Leave the squad and return to Squad. | Access to the board, timer, and former teammates’ squad profiles ends. |
| Guest | Select **Open solo workspace** after sign-out. | Your solo workspace still opens and keeps its browser data. |

For an API-level access check, sign in as the outsider in a separate browser profile and query the known squad ID with the outsider’s own session and the publishable key. `peak_squads`, `peak_squad_members`, and `peak_squad_items` must return zero matching rows. Querying the owner’s profile with the outsider’s session must also return zero rows unless they share a different squad. An outsider’s attempt to insert a task or call an owner-only operation must be rejected. SQL Editor runs as an administrator and is unsuitable for testing these browser permissions. [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Ownership and recovery

- An owner can invite members, control the group timer, and remove any shared task. A member can add and move shared tasks, and can remove tasks they created.
- When an owner leaves, ownership passes to the earliest remaining member and old invites are revoked. Leaving an empty squad removes its shared data.
- Solo backups are separate from Squad. Export and restore under **Settings** applies to browser data. Use Supabase’s dashboard for database backups.
