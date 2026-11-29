# VIZ SAGA

VIZ SAGA is a static gaming discovery and community website deployed on Vercel, with Supabase Auth, Postgres and Storage powering player accounts and social profiles.

## Current features

- Responsive dashboard and game catalogue
- Gaming news directory linking to original publishers
- Supabase email/password authentication
- Player profiles with editable gamer details and avatar uploads
- Public player directory and follow/unfollow
- Personal followers/following network
- XP leaderboard based on server-stored profile XP
- Privacy, terms and copyright pages
- Password recovery page

## Project structure

- HTML pages are static and served directly by Vercel.
- `style.css` contains shared design and responsive styles.
- `script.js` contains shared navigation and game catalogue interactions.
- `auth.js` handles signup, login, profile bootstrap and password reset requests.
- `profile-auth.js` handles authenticated profile editing, avatar uploads and logout.
- `players.js`, `player.js` and `network.js` power player discovery and social connections.
- Supabase Edge Functions collect gaming news into `gaming_news`.

## Deployment

- Production: https://viz-saga.vercel.app
- Repository: https://github.com/vismayghadge9-web/viz-saga
- Preview builds are created by Vercel for branches and pull requests.

## Supabase configuration

The frontend uses the Supabase project URL and a publishable key. A publishable key is expected to be visible in browser code; never place a service-role key, secret API key, database password or cron secret in this repository.

Required dashboard checks:
1. Keep RLS enabled on every exposed table.
2. Enable leaked-password protection in Supabase Auth.
3. Add the production password reset URL to Auth's allowed redirect URLs: `https://viz-saga.vercel.app/reset-password.html`.
4. Test signup with email confirmation both enabled and disabled.
5. Confirm avatar bucket policies restrict writes to the signed-in user's own folder.

## Feature boundaries

The Community Hub currently links to existing player and network features. Posts, comments, direct messages, clans and tournament systems are not yet implemented. XP remains controlled by the platform; the client must not be allowed to award itself XP.

## Pre-launch test checklist

- Create an account and confirm email when required.
- Log in and verify profile creation for an existing Auth user with no profile row.
- Edit profile details and upload a valid avatar.
- Confirm invalid/oversized avatar files are rejected.
- Follow and unfollow another account.
- Verify the directory, public profile, network and leaderboard.
- Request a password reset and complete it on the production domain.
- Test the site on narrow mobile screens and with keyboard navigation.
- Review the policies and publish a monitored support/contact channel before public launch.
