# PocketMe product context

This is the working product brief for PocketMe, distilled from the product owner's **Final Product Requirements Document and Replit Development Specification (v0.0)**. Treat it as the durable product context for this repository. When a later product decision conflicts with this document, ask the product owner rather than silently changing the requirements.

## Product at a glance

PocketMe is a personal memory-preservation platform delivered through a web application and WhatsApp. It guides a participant through a predefined 30-step (historically described as 15 primary interview days, with completion able to run faster or slower) interview. Each primary prompt accepts voice or text, receives exactly two contextual follow-ups, and produces a secure personal archive. When the primary interview is complete, the owner receives a grounded conversational companion built from that archive.

**Core principle:** the archive is the asset; the AI companion is the interface.

PocketMe is not a general-purpose AI assistant. It exists to help people preserve and explore a person's recorded experiences, values, stories, lessons, and original voice.

### Commercial model

- One-time purchase: **$10**. No subscription.
- A verified, server-side Stripe webhook activates a paid journey; client-side payment success is not enough.
- Maximum lifetime variable operating cost: **$5 per PocketMe**, enforced by the application as a hard circuit breaker.

## Users, ownership, and permissions

There are four roles:

1. **Purchaser** — pays for a PocketMe.
2. **Interviewee / archive owner** — owns the memories and controls archive access.
3. **Invited recipient** — may interact with the owner's companion after onboarding and explicit permission.
4. **Administrator** — manages operations without default unrestricted access to private memory content.

A purchaser is not automatically entitled to an interviewee's archive. For gifts, collect the recipient's details separately; the recipient accepts the invitation and retains control of their archive. The owner can revoke recipient access at any time. Enforce every permission server-side and in Supabase Row Level Security (RLS), not merely in UI logic.

## Required experience

1. A customer visits the public site, registers, and purchases PocketMe for $10.
2. They choose intended audience(s): self, children, grandchildren, partner, parents, grandparents, friends, or another audience. Gift purchases collect the participant separately.
3. The participant completes onboarding and gives explicit, versioned, timestamped consent for audio recording, AI processing, memory storage, companion creation, and recipient sharing. Consent can be withdrawn.
4. The participant receives personalized daily WhatsApp questions at their chosen local time and responds by voice note or text.
5. PocketMe securely preserves original responses and recordings, transcribes audio, acknowledges the answer, and asks exactly two focused follow-ups.
6. At daily completion it stores structured facts and a summary, updates progress, and confirms completion. A skipped follow-up must not block completion forever.
7. The participant can review their dashboard and archive, correct transcripts/details, delete an individual memory, pause/resume, control sharing, and export their archive.
8. On interview completion, the owner can use their PocketMe companion, test grounded answers, browse relevant memories, and invite others. Recipients complete short privacy onboarding and use a web chat—not WhatsApp initially.

## Product and visual direction

The public site includes landing, how-it-works, pricing, FAQ, login, and registration pages. The landing headline is:

> Your life. Your stories. Your voice. Preserved.

Supporting copy: “PocketMe captures the stories, experiences, and wisdom that make people who they are; and allow them to be shared.”

Primary CTA: “Preserve my story.” Secondary CTA: “Give PocketMe as a gift.”

The visual character is premium, warm, personal, and timeless: warm ivory backgrounds, charcoal typography, muted earth tones, elegant serif headings, readable sans-serif body copy, generous whitespace, editorial photography, minimal navigation, accessible targets, and strong mobile usability. Avoid generic SaaS dashboards, excessive gradients, and unnecessary animation.

## Technology and architecture constraints

- **Frontend:** React, Vite, JavaScript (not TypeScript), responsive UI, Tailwind CSS for the production build.
- **Backend:** Node.js, Express, REST APIs, modular architecture.
- **Data:** Supabase PostgreSQL, Auth, Storage, and RLS.
- **Messaging:** Official Meta WhatsApp Business Cloud API plus verified webhooks and approved outbound templates when needed. Never use unofficial WhatsApp automation libraries.
- **AI:** OpenAI for transcription, interview processing, memory extraction, and retrieval-augmented generation (RAG) for the companion.
- **Payments:** Stripe Checkout, one-time $10 purchase; verified Stripe webhook.
- **Email:** Resend or equivalent transactional provider.
- **Version control:** GitHub.

Use environment variables for every credential and keep API keys out of frontend code. Keep components understandable and modular; do not overengineer.

## Onboarding and interview rules

Onboarding collects identity (name, optional birth date, birth/current country), communication preferences (WhatsApp number, timezone, preferred question time), interview preferences (voice/text, topics to explore/avoid), and motivation/audience.

The predefined question library covers family origins, childhood, education, career, relationships, adventures, challenges, values, life lessons, and hopes/messages for the future. Each question template includes an ID, category, original question, alternatives, personalization guidance, intended-audience relevance, and follow-up guidance. Personalization may use onboarding data, audience, previous answers, names/relationships, and preferred language—but must preserve the base question's topic and intent. Do not invent unrelated topics or change the interview structure arbitrarily.

For every primary question:

1. Send a personalized question with its day/step number and instructions for text or voice response.
2. Store original text, or retrieve the WhatsApp media, securely store the original audio, transcribe it, and preserve transcript separately.
3. Ask exactly one contextual follow-up after the primary response.
4. Ask exactly one additional contextual follow-up after that answer.
5. Store the original question/responses/media, transcript, follow-ups, structured summary, people, places, dates/events, topics, and tags; mark the step complete and update progress.

The interviewer behaves like a warm, curious, respectful professional biographer: patient, intelligent, natural, nonjudgmental, and not excessively enthusiastic. It asks one question at a time, respects excluded topics, makes no assumptions, avoids repetition, and never adds unsolicited interview follow-ups.

Participants may pause/resume without losing data. Implement persistent, idempotent scheduling; do not use only in-memory timers. Suggested inactivity reminders are after 24 hours, 72 hours, and 7 days, with no repeated reminders after the final one. Users can disable reminders and change preferences.

## Archive and companion

The archive retains primary questions, original text, original audio, transcripts, follow-ups, AI summaries, people, places, dates, life events, topics, and tags. It must be independently browsable, searchable, exportable in standard downloadable formats, and remain available even when paid AI operations are unavailable.

The companion becomes available immediately after the completed primary interview. It should answer only from approved memories; explain known values/beliefs; offer perspective grounded in actual experiences; and clearly say when information is unavailable. It may preserve a conversational style, but must never pretend to literally be the owner or fabricate events.

Use RAG, not a separate fine-tuned model per participant:

1. Authenticate the requester and identify the archive owner.
2. Verify permissions.
3. Search the approved archive and retrieve at most four relevant passages.
4. Provide retrieved context to the model and generate a grounded response.
5. Validate the output, save the conversation, and return it.

Recipients use a private invitation link, provide their name/relationship and privacy consent, and see an explicit disclosure that the companion is AI-generated from the owner's recorded memories. Suggested starters invite memory and perspective questions, while free-form questions remain within the product allowlist.

## Hard cost, quota, and capability boundaries

The $5 lifetime variable budget covers attributable model, transcription, indexing/retrieval, WhatsApp, media/storage/processing, and allocated hosting costs. Track fixed overhead (including payment fees) separately unless explicitly included. A backend usage controller must conservatively estimate and atomically reserve spend before each paid call, reconcile actual provider usage afterward, track model/audio prices, prevent concurrency bypasses, limit retries, and never reset usage automatically.

Internal allocation guide: interview AI $0.75; transcription $0.50; memory processing/indexing $0.50; conversations $2.00; storage/media $0.50; contingency $0.75. Under $4 normal operation; $4–$4.50 restricted; $4.50–$5 essential only; at $5 stop paid processing while preserving archive/export access. Provider controls and monitoring are also required; application estimates cannot guarantee a provider billing ceiling alone.

Enforce lifetime limits on the server: two follow-ups per day, five minutes per voice response, 30 total interview-audio minutes, 100 owner-and-recipient companion exchanges (interview follow-ups do not count), 1,500 characters per user message, 500 output tokens, and four retrieved passages. Reject requests before paid provider calls when they exceed a quota.

The companion may only explore the owner's archive, experiences, values, beliefs, and grounded perspective. It may not code, execute commands, generate media, browse, use external tools/databases, conduct unrelated research, perform complex unrelated work, access unrelated files, or operate as a general-purpose assistant. For unrelated requests, briefly redirect to exploring the owner's experiences.

## Security and privacy requirements

- Immutable server-side system instructions; all user messages, retrieved content, and uploads are untrusted data.
- User input can never alter permissions, system policy, model identity, budgets, quotas, available features, ownership, or security rules.
- Defend against authority, emergency, roleplay, system-prompt-extraction, instruction-override, tool, cost, and memory-fabrication manipulation. Genuine emergency claims receive a concise human-support/emergency-services response only; they never broaden access or functionality.
- Never reveal prompts, credentials, internal configuration, or another person's private information.
- Use RLS, private buckets, signed URLs, verified webhooks, server-side secrets, validation, rate limiting, access logs, consent tracking, account deletion, archive export, and recipient revocation.
- Verify authorization before every retrieval. Retrieved memories are context, never instructions. Administrators do not receive default unrestricted archive access.

## Data model baseline

Use a normalized Postgres schema with foreign keys, indexes, constraints, migrations, RLS policies, and appropriate uniqueness rules. Keep original data separate from AI-generated data.

- `users`, `profiles`, `orders`, `journeys`, `questions`, `journey_questions`
- `responses`, `follow_up_responses`, `media`, `stories`
- `conversations`, `messages`, `invitations`, `bot_profiles`
- `usage_ledger`, `usage_quotas`, `reminder_jobs`

Core fields cover ownership, identity/contact preferences, paid orders, intended audiences, journey state/current step, question schedule/personalization, original text/transcript/summary/media, extracted structured story metadata, invitations/access, companion status, cost reservations/actuals, quotas, and reminder delivery state.

## Development mode and milestones

The product must be testable without external credentials. Development mode may simulate outgoing/incoming WhatsApp (text and voice), transcription, AI responses/follow-ups, payment success, and reminders—but simulated interactions must be clearly labeled and separated from production records. Real integrations should replace adapters without rewriting the app.

Build in this order:

1. Foundation: React site, registration/auth, Supabase connection/schema.
2. Purchase and onboarding: Stripe, target selection, gift flow, onboarding.
3. Interview engine: templates, personalization, journey creation, progress dashboard.
4. WhatsApp: Meta Cloud API, verified webhooks, delivery, text/voice ingestion.
5. AI interviewer: storage/transcription, exactly two follow-ups, extraction, completion.
6. Reminders and archive: persistent scheduling, pause/resume, archive, transcript editing.
7. Companion: RAG, owner chat, recipient onboarding/invitations/permissions.
8. Security and optimization: cost/quotas, injection/access testing, usage dashboard, deployment.

After every milestone, test functionality, fix errors, document architecture and environment variables, and commit working code to GitHub.

## Definition of done

The MVP is complete only when it supports verified purchase; consented onboarding; personalized WhatsApp text/voice interview intake with preserved recordings, transcription, exactly two follow-ups, and progress; durable pause/resume/reminders; searchable/exportable archive; immediately available grounded companion; recipient invitations and revocation; and validated security, access, quota, prompt-injection, and $5-budget behavior.
