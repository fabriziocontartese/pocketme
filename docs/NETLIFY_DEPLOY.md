# Netlify feedback preview

This repository can now be deployed directly from GitHub to Netlify.

## What Netlify runs

- `npm run build` builds the Vite frontend into `dist/`.
- `netlify/functions/` serves the AI API routes without exposing the OpenAI key to the browser.
- `netlify.toml` preserves the app's existing `/api/interview/follow-up`, `/api/chat`, and `/api/health` URLs.

## Deploy

1. In Netlify, select **Add new project** and import `fabriziocontartese/pocketme` from GitHub.
2. Leave the detected build command as `npm run build` and publish directory as `dist`.
3. In **Project configuration → Environment variables**, create `OPENAI_API_KEY` with your platform key. Scope it to Functions/runtime. Do not create a `VITE_OPENAI_API_KEY` variable.
4. Optionally create `OPENAI_MODEL` and set it to `gpt-5.5`; the application already uses that value by default.
5. Do not add `PORT`. Netlify assigns runtime ports itself.
6. Deploy the site, then open `/.netlify/functions/health`. It should return `{"ok":true,"aiConnected":true}`.

## Feedback-preview boundary

This is suitable for controlled product feedback with non-sensitive example answers. It is not a production memory archive:

- Account setup and responses still live in each visitor's browser.
- Authentication, durable storage, consent records, sharing permissions, rate limits, and cost controls are not connected.
- A public site with an AI function can incur OpenAI usage. Restrict access in Netlify or keep the preview link limited to a small invited group.

Do not add secrets to GitHub, `netlify.toml`, or any `VITE_*` environment variable.
