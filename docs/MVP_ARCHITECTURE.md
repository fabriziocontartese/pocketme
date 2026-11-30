# Recipient-first MVP architecture

PocketMe has two separate entry points:

1. A purchaser checks out for themselves or names a gift recipient.
2. The recipient receives a private invitation, accepts consent, and becomes the archive owner.

The recipient experience must never ask them to describe themselves as someone else's parent, partner, or friend. It speaks directly to them: “Your stories”, “Who would you like to preserve them for?”, and “You control who can access them.”

## First release

- React/Vite: public landing, invitation acceptance, recipient onboarding, the 30-question interview, archive, and account settings.
- Express: invitation validation, authenticated journey and response APIs, and the existing interview-message adapter boundary.
- Supabase: Auth, Postgres, private Storage, and RLS. Required tables are `profiles`, `journeys`, `consent_records`, `responses`, and `invitations`.
- Hosting: deploy the Vite app and Express API behind HTTPS; configure the app URL, Supabase URL, Supabase anon key, and server-only Supabase service-role key as environment variables.

## Security-sensitive pieces

- Invitation tokens are random, single-use, and verified server-side.
- The recipient must authenticate and record consent before creating or reading a journey.
- RLS makes the archive owner the only default reader/writer. A purchaser has no archive access merely because they paid.
- Audio and exports live in private buckets behind signed URLs; server keys never reach the browser.

## Delivery sequence

1. Replace the current dashboard with the recipient-first flow and second-person copy.
2. Add Supabase schema, RLS, authenticated Express endpoints, and server-side invitation redemption.
3. Add checkout and transactional invitation delivery.
4. Deploy to the selected host and use a real invitation URL for testing.

This repository currently completes step 1. Steps 2–4 require the project’s Supabase, payment, email, and hosting credentials.
