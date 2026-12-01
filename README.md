# VIZ SAGA NEXUS

VIZ SAGA NEXUS is a mobile-first gaming discovery and community platform. The rebrand is intentionally quiet: existing player accounts, profile identity and the core VIZ SAGA experience are preserved.

## Platform features

- Game discovery catalogue with genres, platforms, publisher filters, game profiles and official links.
- Game studio directory, developer histories and key-people profiles.
- Indian-developed and indie game discovery, verified upcoming-release calendar and Release Radar.
- Player accounts, creator profiles, avatars, public player directory, follows and leaderboard.
- VIZ ID game library, collection milestones, XP progression and player notifications.
- Community discussions with game communities, approved posts/comments, image/video attachments, reactions and reporting.
- Moderation review tools, account restrictions, appeals and moderation history.
- Free-entry tournaments with solo/team registration, invitations, brackets, match reporting and standings.
- Find Teammates (LFG) and Gaming Clans.
- Crossplay compatibility checker, Gamer Setup Advisor and browser-based gaming tools.
- Responsive shared navigation and mobile quick-navigation dock.

## Technology

- Static HTML, CSS and JavaScript deployed through Vercel.
- Supabase Auth, Postgres, Row Level Security and Storage.
- Supabase Edge Functions support the gaming-news workflow.
- The browser uses only the Supabase publishable key. Never commit service-role keys, access tokens or private credentials.

## Deployment and release

- Repository: https://github.com/vismayghadge9-web/viz-saga
- Existing production site: https://viz-saga.vercel.app
- Integration preview: https://viz-saga-8aoioct90-mulund-civics-hub.vercel.app
- Vercel project: `viz-saga`
- The integration branch is a release candidate; do not merge or promote until required CI checks, route checks, signed-in/anonymous RLS tests and mobile browser checks pass.

## Database and security boundaries

- RLS must remain enabled on every exposed user-data table.
- Player-owned records must be scoped to `auth.uid()`; privileged moderation and tournament operations must verify server-side role/organizer permissions.
- Catalogue expansion seeds are insert-only and must not overwrite existing player data or existing catalogue records.
- Direct messaging remains disabled; its draft schema is isolated from the live migration path.
- Membership plans are informational only. Checkout, payment collection and paid entitlements are not enabled.
- Advertisement placements are reserved but inactive until publisher approval and real account/slot identifiers are configured.
- Do not enable paid entry, betting, or prize-money flows without a separate legal and operational review.

## Required pre-launch checks

1. Confirm Supabase leaked-password protection is enabled in Auth settings.
2. Review Supabase Security and Performance Advisor findings. Confirm role checks on SECURITY DEFINER moderation RPCs; keep DM schema private and unused.
3. Run the repository validation workflows on the exact release commit.
4. Verify all public routes return the intended page, including `lfg.html`, `clans.html`, `tournaments.html`, `tournament.html`, `crossplay.html`, `gaming-tools.html` and `release-calendar.html`.
5. Test signup/login, email confirmation, password reset, avatar upload, profile editing and follow/unfollow using test accounts.
6. Test anonymous and authenticated RLS boundaries for community, media, LFG, clans, tournaments, notifications and the game library.
7. Test moderation submission/review/appeal and tournament registration/invitations/bracket/result flows with authorised test accounts.
8. Test navigation, keyboard accessibility, reduced motion and narrow Android/mobile layouts.
9. Promote only the exact previewed and tested release commit. Keep the current production deployment available for rollback.

## Editorial policy

Use official publisher/developer sources for release dates, platform availability and compatibility. Distinguish confirmed dates from windows and TBA announcements. Do not invent ratings, prices, release dates, people or trailer URLs. Recheck time-sensitive records before publishing.
