# HireRight Tech · AI Interviewer

A Next.js app for HR teams. A voice AI interviewer, "Aria", runs first-round SDE screening calls in English or Hindi. HR then shortlists from the details she captures, without listening to the calls.

- **Voice:** ElevenLabs Agents. Calls run in the browser over WebRTC, or as outbound phone calls through Twilio.
- **Data:** Supabase (Postgres). Without Supabase keys, the app saves to `.data/db.json`, which works for local development only.
- **Stack:** Next.js 16 (App Router, Cache Components), Tailwind CSS v4, TypeScript, Zod.

> **New here?** Follow [SETUP.md](SETUP.md) for step-by-step setup, from running it locally to going live on Vercel.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev                  # http://localhost:3000
```

The app works before any keys are set. You can add applicants, use **Add sample applicants**, and browse the results screens. Interviews start once ElevenLabs is connected.

## Connect the services

The **Agent setup** page (`/setup`) walks through each step and shows what's connected.

1. **Supabase:** run `supabase/schema.sql` in the SQL editor, then set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (the `sb_secret_…` key under Project Settings → API Keys).
2. **ElevenLabs:** set `ELEVENLABS_API_KEY`. On `/setup`, click **Create the agent in ElevenLabs**, then paste the agent ID it returns as `ELEVENLABS_AGENT_ID` and restart the server.
3. **Optional:**
   - `ELEVENLABS_PHONE_NUMBER_ID` for real phone calls.
   - A post-call webhook pointing at `/api/webhooks/elevenlabs`, with its signing secret in `ELEVENLABS_WEBHOOK_SECRET`.
   - `ADMIN_USER` and `ADMIN_PASSWORD` to require sign-in on a login page.

## How a call works

1. HR opens an applicant and clicks **Start browser interview** or **Call phone**.
2. The server creates an interview record and sends ElevenLabs per-call variables: `known_details` for Aria to confirm, `missing_details` for her to ask about, and the opening line in the applicant's language. Empty fields are never sent as blanks, so Aria never reads them out.
3. Aria confirms the details, asks for what's missing (including notice period), asks 3–5 technical questions with follow-ups, and closes by saying the applicant will be notified if selected. She doesn't promise any result. She also handles busy applicants, wrong numbers and people who aren't interested.
4. After the call, ElevenLabs fills in 18 data-collection fields. These include outcome, scores, recommendation, notice period, Q&A and the HR summary. The app pulls them in, either by polling after a browser call or from the webhook, then fills the applicant's missing details and updates their status.

## Where things live

| Path | What |
| --- | --- |
| `src/lib/agent-config.ts` | System prompt, first message, data-collection fields, dynamic variables |
| `src/lib/interview-sync.ts` | Maps an ElevenLabs conversation onto the interview and applicant |
| `src/lib/elevenlabs.ts` | Server-side ElevenLabs API calls and webhook signature check |
| `src/lib/db/` | Storage layer: Supabase, or the local JSON file as a fallback |
| `src/components/interview-launcher.tsx` | Browser call UI (`@elevenlabs/react`) and the phone call button |
| `src/app/api/` | Route handlers for applicants, interviews, sync, audio, webhook and agent setup |

To change the interview, edit `src/lib/agent-config.ts`, then click **Push config to my agent** on `/setup`.
