# Setup guide

This guide takes you from an empty machine to a working AI interviewer, first on your computer and then live on Vercel. Allow 20–30 minutes.

**What you'll set up:**

| Service | What it's for | Needed for |
| --- | --- | --- |
| [Supabase](https://supabase.com) | Database for applicants and interviews | Production (optional locally) |
| [ElevenLabs](https://elevenlabs.io) | The voice agent "Aria" that runs the interviews | Any interview |
| [Vercel](https://vercel.com) | Hosting | Going live |
| Twilio number in ElevenLabs | Ringing real phones | Optional |

All keys stay on the server. None of them are sent to the browser.

---

## 1. Run it locally

**You need:** Node.js 20.9 or newer (check with `node -v`) and npm.

```bash
cd hireright-interviewer
npm install
cp .env.example .env    # then fill in the values from the steps below
npm run dev             # http://localhost:3000
```

The app starts even with an empty `.env`. Until Supabase is connected it saves data to `.data/db.json`, so you can click around straight away. Use **Add sample applicants** on the dashboard to load test data.

> If port 3000 is busy, run `npx next dev -p 3001`.
> Restart the dev server after every change to `.env`.

---

## 2. Supabase (database)

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Create the tables:
   1. Open **SQL Editor → New query**.
   2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql).
   3. Click **Run**. You should see "Success. No rows returned".
3. Copy two values into `.env`:

   | Variable | Where to find it |
   | --- | --- |
   | `SUPABASE_URL` | The **Connect** button at the top of the project, or **Project Settings → Data API**. It looks like `https://abcd1234.supabase.co`. |
   | `SUPABASE_SECRET_KEY` | **Project Settings → API Keys → Secret keys.** Copy the `sb_secret_…` key. **Not** the publishable key. |

   Older projects may only have a legacy `service_role` key. That works too, under the name `SUPABASE_SERVICE_ROLE_KEY`.

**Check:** the app's **Agent setup** page shows *Database: Supabase · Connected*.

---

## 3. ElevenLabs (the voice agent)

### 3.1 API key

1. Sign in at [elevenlabs.io](https://elevenlabs.io). The free plan is enough for testing.
2. Switch to **ElevenAgents** using the product switcher at the bottom left.
3. In the left sidebar, click **MCP and API → API Keys → Create API key**.
4. Set the permissions to **ElevenAgents: Write**, **Voices: Read** and **User: Read**. For a quick test you can turn off "Restrict key" instead.
5. Copy the key (`sk_…`). It's shown only once.

```env
ELEVENLABS_API_KEY=sk_...
```

Restart the dev server.

### 3.2 Create the agent

You don't need to build the agent by hand.

1. Open **Agent setup** (`/setup`) in the app.
2. Click **Create the agent in ElevenLabs**.
3. Copy the `ELEVENLABS_AGENT_ID=agent_…` line that appears into `.env`, then restart the dev server.

This sets up Aria's instructions, the personalised opening line, English and Hindi, the end-call and language-detection tools, and the 18 post-call data fields (scores, recommendation, notice period and so on).

**Already have an agent?** Put its ID in `ELEVENLABS_AGENT_ID`, restart, then click **Push config to my agent** on `/setup`. This **replaces** that agent's prompt and settings, and you need to do it: without it, the results pages stay empty.

**Changing the interview later:** edit [`src/lib/agent-config.ts`](src/lib/agent-config.ts), then click **Push config to my agent** again.

### 3.3 Optional settings

| Variable | What it does |
| --- | --- |
| `ELEVENLABS_VOICE_ID` | Chooses the interviewer's voice. Copy a voice ID from **Voices**, and pick one that sounds natural in both English and Hindi. Push the config again after you change it. |
| `ELEVENLABS_PHONE_NUMBER_ID` | Turns on **Call phone**. Import a Twilio number under **ElevenAgents → Phone Numbers**, assign this agent to it, and copy its ID (`phnum_…`). |
| `ELEVENLABS_WEBHOOK_SECRET` | See [section 6](#6-post-call-webhook-for-phone-calls). |

---

## 4. Sign-in

Set these to require a sign-in page in front of the dashboard:

```env
ADMIN_USER=admin
ADMIN_PASSWORD=a-long-random-password
# Optional: signs the session cookies. If you leave it out, it's derived from the password.
AUTH_SECRET=another-long-random-string
```

- If `ADMIN_PASSWORD` is empty, the app is open to anyone who can reach it. That's fine on your own laptop, but never do it in production.
- Sessions last 7 days. Changing the password signs everyone out.

---

## 5. Test an interview

1. Open an applicant and click **Start browser interview**.
2. Allow microphone access.
3. Talk to Aria as if you were the applicant. Try both English and Hindi.
4. When the call ends, the app waits for ElevenLabs to analyse it, which takes about 10–30 seconds. Then click **View results**.

To get a clean test, try one applicant with every detail filled in and one with only a name. Aria should confirm the first person's details and ask for the second person's.

---

## 6. Post-call webhook (for phone calls)

Browser interviews pull their results in automatically. Phone calls need ElevenLabs to send the results to the app, and ElevenLabs can't reach `localhost`, so this only works once the app is deployed (or behind a tunnel such as ngrok).

1. In ElevenLabs, open **ElevenAgents → Workspace settings → Post-call webhook**.
2. Add the URL `https://<your-domain>/api/webhooks/elevenlabs` and enable **transcription** events.
3. Copy the signing secret into `ELEVENLABS_WEBHOOK_SECRET`.

**Without the webhook:** open the interview and click **Refresh from ElevenLabs**.

---

## 7. Deploy to Vercel

Supabase must be connected before you deploy, because the local-file fallback doesn't work on Vercel.

```bash
cd hireright-interviewer
npx vercel login                      # approve in the browser
npx vercel link --yes --project hireright-interviewer
```

Add the production environment variables. Each command asks for the value:

```bash
npx vercel env add SUPABASE_URL production
npx vercel env add SUPABASE_SECRET_KEY production
npx vercel env add ELEVENLABS_API_KEY production
npx vercel env add ELEVENLABS_AGENT_ID production
npx vercel env add ADMIN_USER production
npx vercel env add ADMIN_PASSWORD production     # a strong one, not "admin"
npx vercel env add AUTH_SECRET production
```

You can also add them in the Vercel dashboard under **Project → Settings → Environment Variables**.

Then deploy:

```bash
npx vercel deploy --prod
```

After the first deploy:

1. Add `APP_URL` with your production URL, for example `https://hireright-interviewer.vercel.app`, so `/setup` shows the correct webhook address. Then run `npx vercel deploy --prod` again.
2. Set up the webhook from [section 6](#6-post-call-webhook-for-phone-calls) with your production URL, if you use phone calls.

**Later deploys:** run `npx vercel deploy --prod`. To deploy on every push instead, push the code to GitHub and import the repository in Vercel.

> `npx vercel link` writes a `VERCEL_OIDC_TOKEN` into `.env.local`. That's expected. Like `.env`, the file is ignored by git and never uploaded.

---

## Environment variables reference

| Variable | Required | Description |
| --- | --- | --- |
| `SUPABASE_URL` | In production | Supabase project URL |
| `SUPABASE_SECRET_KEY` | In production | Supabase secret key (`sb_secret_…`) |
| `ELEVENLABS_API_KEY` | Yes | ElevenLabs API key (`sk_…`) |
| `ELEVENLABS_AGENT_ID` | Yes | The interviewer agent (`agent_…`) |
| `ELEVENLABS_VOICE_ID` | No | Interviewer voice |
| `ELEVENLABS_PHONE_NUMBER_ID` | No | Turns on outbound phone calls |
| `ELEVENLABS_WEBHOOK_SECRET` | No | Verifies post-call webhooks |
| `APP_URL` | No | Public URL, used to show the webhook address |
| `ADMIN_USER` | No | Sign-in username (default `hr`) |
| `ADMIN_PASSWORD` | In production | Turns on the sign-in page |
| `AUTH_SECRET` | No | Signs session cookies |

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| *"Supabase: could not … relation does not exist"* | Run `supabase/schema.sql` in the Supabase SQL editor. |
| Setup page still says *Using local file* | Check the variable names in `.env`, then restart the dev server. |
| **Start browser interview** is greyed out | `ELEVENLABS_API_KEY` or `ELEVENLABS_AGENT_ID` is missing. Restart after adding them. |
| *"ElevenLabs 401"* | The API key is wrong or lacks the ElevenAgents permission. |
| *"Microphone access was blocked"* | Allow the microphone for the site in your browser settings. Browsers only allow the microphone on `https` or `localhost`. |
| Aria doesn't greet the applicant, or the results have no scores | The agent hasn't got this app's config. Click **Push config to my agent** on `/setup`. |
| A phone interview is stuck on *In progress* | The webhook isn't set up. Open the interview and click **Refresh from ElevenLabs**. |
| *"Your session has expired"* | Sign in again. Changing `ADMIN_PASSWORD` or `AUTH_SECRET` signs everyone out. |
| *"Too many attempts"* | Wait 10 minutes after 5 failed sign-ins. |
