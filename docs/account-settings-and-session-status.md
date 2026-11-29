# Account settings and session status

## Account settings page
- Profile details, learning preferences and password changes are shown on a dedicated Account settings page.
- The learner dashboard no longer embeds profile or password forms.
- Desktop users can open Account settings from the workspace sidebar.
- Mobile users can open the same navigation through the hamburger menu.
- Account settings can return to the learning workspace without signing out.

## Session status
- The authenticated header and workspace sidebar show whether a Supabase session is active.
- The countdown is based on the current Supabase access token's `expires_at` value, displayed as HH:MM:SS.
- Supabase Auth's automatic token refresh remains enabled. When Supabase emits a refreshed session, the countdown restarts from the new access-token expiry.
- The countdown reaching zero indicates the current access token's expiry time; it does not by itself mean the user's refreshable Supabase session has ended.
- When the session is cleared, account navigation and session status are reset.
