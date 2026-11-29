# VIZ SAGA

VIZ SAGA is a static gaming discovery and community website deployed on Vercel, with Supabase Auth, Postgres and Storage powering player accounts, game catalogue, studio profiles and community ratings.

## Current features
- Responsive dashboard and expanded game catalogue, including PC, Indian-made and indie discovery filters
- Upcoming release calendar with confirmed dates, release windows, announced titles and source links
- Dedicated game profiles with release details, genres, platforms and official links
- Game studio directory and studio histories with key people
- Community emoji ratings (one rating per authenticated account per game)
- Gaming news directory linking to original publishers
- Supabase email/password authentication
- Player profiles, public directory and follow/unfollow
- XP leaderboard based on server-stored profile XP
- Privacy, terms and copyright pages; password recovery page

## Game catalogue data\n- `supabase-pc-game-catalogue-expansion.sql` is an idempotent seed for 30 additional well-known PC games and their developer studios. Apply it only as part of an approved production release.\n- Game release dates and platform support are labelled separately; early-access dates are noted where relevant.\n\n## Project structure
- Static HTML pages are served directly by Vercel.
- `style.css` contains shared design and responsive styles.
- `script.js` contains shared navigation and existing site interactions.
- `game-hub.js` powers game catalogue, game details, studio directory, studio profiles and emoji ratings.
- `auth.js` handles signup, login, profile bootstrap and password reset requests.
- Supabase Edge Functions collect gaming news into `gaming_news`.

## Deployment
- Production: https://viz-saga.vercel.app
- Repository: https://github.com/vismayghadge9-web/viz-saga
- Preview builds are created by Vercel for branches and pull requests.

## Supabase configuration and security
- Frontend uses the Supabase URL and publishable key only. Never commit service-role or secret keys.
- RLS is enabled on game, studio, credit and rating tables.
- Game and studio reference data is publicly readable; ratings are writable only by the authenticated user for their own account.
- Public rating summaries expose aggregate emoji counts, not individual account IDs.
- Keep RLS enabled on every exposed table.
- Enable leaked-password protection where supported.
- Confirm the password reset redirect URL: `https://viz-saga.vercel.app/reset-password.html`.

## Editorial data policy
Game release dates, regional launch notes and platform availability can vary by territory, edition and service status. Each catalogue entry carries a source URL where possible. Unconfirmed or region-dependent release dates are labelled rather than guessed. Studio biographies are concise editorial summaries; key people and roles should be updated when reliable sources change.

## Feature boundaries
Community posts, comments, direct messages, clans and tournaments are not yet implemented. XP remains controlled by the platform; the client must not be allowed to award itself XP.

## Pre-launch test checklist
- Test game catalogue search and category filters.
- Open a game page and verify studio, date, platforms and official links.
- Open studio pages and check portfolio and people sections.
- Test emoji ratings while signed in, signed out and after changing a rating.
- Confirm one account cannot submit multiple ratings for the same game.
- Create an account and confirm email when required.
- Edit profile details and upload a valid avatar.
- Follow/unfollow another account; verify directory, network and leaderboard.
- Complete a password reset on the production domain.
- Test narrow mobile screens and keyboard navigation.
