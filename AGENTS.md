# PocketMe project guidance

Read [the product context](docs/PRODUCT_CONTEXT.md) before planning or changing product behavior. It contains the durable requirements for this application.

## Product guardrails

- Build a real, testable web product—not a visual-only demo—incrementally by milestone.
- Use JavaScript, React/Vite, Node/Express, and a modular architecture. Do not introduce TypeScript, microservices, native mobile apps, autonomous agents, animated avatars, or per-user model fine-tuning.
- Treat privacy, authorization, consent, cost limits, and prompt-injection defense as backend concerns; never rely on the frontend for them.
- Keep all credentials server-side and documented as environment variables. Never add secrets to the repository.
- Development-mode integrations are allowed only when they are visibly labeled and segregated from production data.
- Before beginning a new milestone, present the architecture, data model, folder structure, security-sensitive components, external credentials, and milestone plan. Make a sensible MVP recommendation when a requirement is ambiguous; ask only when it materially changes product behavior or architecture.
