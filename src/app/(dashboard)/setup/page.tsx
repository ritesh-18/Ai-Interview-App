import type { Metadata } from "next";
import { headers } from "next/headers";
import clsx from "clsx";
import { CheckCircle2, Circle } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { CopyButton, ProvisionAgentButton } from "@/components/client-bits";
import { Badge, Card, CardHeader, PageHeader, Skeleton } from "@/components/ui/primitives";
import { DATA_COLLECTION, FIRST_MESSAGE, SYSTEM_PROMPT, buildDynamicVariables } from "@/lib/agent-config";
import { env, integrationStatus } from "@/lib/env";

export const metadata: Metadata = { title: "Agent setup" };

export default function SetupPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Configuration"
        title="Agent setup"
        description="Connect Supabase and ElevenLabs. Keys go in .env.local on the server and are never sent to the browser."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Checklist />
      </Suspense>
      <AgentReference />
    </div>
  );
}

async function Checklist() {
  const h = await headers();
  const status = integrationStatus();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = env.appUrl ?? `${proto}://${host}`;
  const webhookUrl = `${base}/api/webhooks/elevenlabs`;
  const isLocal = /localhost|127\.0\.0\.1/.test(base);

  return (
    <ol className="space-y-4">
      <Step
        n={1}
        done={status.supabase}
        title="Database: Supabase"
        badge={status.supabase ? "Connected" : "Using local file"}
      >
        <p>
          Create a Supabase project, open <b>SQL Editor</b> and run{" "}
          <code className="font-mono text-xs">supabase/schema.sql</code>. Then copy the <b>secret key</b>{" "}
          (<code className="font-mono text-xs">sb_secret_…</code>) from <b>Project Settings → API Keys</b>, and the project URL
          from the <b>Connect</b> button.
        </p>
        <Env lines={["SUPABASE_URL=https://xxxx.supabase.co", "SUPABASE_SECRET_KEY=sb_secret_..."]} />
        {!status.supabase && (
          <p className="text-xs text-muted">
            Until then, data is saved in <code className="font-mono">.data/db.json</code>, which only works on your own machine.
          </p>
        )}
      </Step>

      <Step n={2} done={status.elevenLabsKey} title="ElevenLabs API key" badge={status.elevenLabsKey ? "Found" : "Missing"}>
        <p>
          In ElevenLabs, go to <b>Developers → API keys</b>, create a key with access to <b>ElevenAgents</b> (read and
          write), and add it:
        </p>
        <Env lines={["ELEVENLABS_API_KEY=sk_..."]} />
      </Step>

      <Step n={3} done={status.elevenLabsAgent} title="Interviewer agent" badge={status.elevenLabsAgent ? "Ready" : "Not set"}>
        <p>
          One click creates the agent with the prompt, the Hindi and English settings, the end-call and language tools,
          and every post-call data field listed below. Once <code className="font-mono text-xs">ELEVENLABS_AGENT_ID</code>{" "}
          is set, the same button pushes any changes to the agent.
        </p>
        <ProvisionAgentButton hasAgent={status.elevenLabsAgent} hasKey={status.elevenLabsKey} />
        <p className="text-xs text-muted">
          Already built the agent in the dashboard? Paste its ID as <code className="font-mono">ELEVENLABS_AGENT_ID</code>. Optional:{" "}
          <code className="font-mono">ELEVENLABS_VOICE_ID</code> picks the voice. Choose one that sounds natural in Hindi and English.
        </p>
      </Step>

      <Step n={4} done={status.webhookSecret} optional title="Post-call webhook" badge={status.webhookSecret ? "Signed" : "Optional"}>
        <p>
          Results for <b>browser</b> calls are pulled in automatically. For <b>phone</b> calls, add this URL in ElevenLabs
          under <b>Agents → Settings → Post-call webhook</b> (transcription events), and paste its signing secret:
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="break-all rounded-lg bg-cream-100 px-2.5 py-1.5 font-mono text-xs text-wine-900 ring-1 ring-cream-300">
            {webhookUrl}
          </code>
          <CopyButton text={webhookUrl} />
        </div>
        <Env lines={["ELEVENLABS_WEBHOOK_SECRET=wsec_..."]} />
        {isLocal && (
          <p className="text-xs text-muted">
            ElevenLabs can&apos;t reach localhost. Deploy the app or use a tunnel such as ngrok. Until then, use{" "}
            <b>Refresh from ElevenLabs</b> on an interview.
          </p>
        )}
      </Step>

      <Step n={5} done={status.phoneCalls} optional title="Phone calls" badge={status.phoneCalls ? "Ready" : "Optional"}>
        <p>
          To ring real phones, import a Twilio number in ElevenLabs (<b>Phone numbers</b>), assign this agent, and add its ID.
          Browser interviews work without this.
        </p>
        <Env lines={["ELEVENLABS_PHONE_NUMBER_ID=phnum_..."]} />
      </Step>

      <Step n={6} done={status.passwordProtected} optional title="Protect the dashboard" badge={status.passwordProtected ? "On" : "Optional"}>
        <p>Before you deploy, set a username and password. Everyone then signs in on a login page, and sessions last 7 days.</p>
        <Env lines={["ADMIN_USER=hr", "ADMIN_PASSWORD=choose-a-strong-password"]} />
      </Step>
    </ol>
  );
}

function Step({
  n,
  title,
  done,
  optional,
  badge,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  optional?: boolean;
  badge: string;
  children: ReactNode;
}) {
  return (
    <li>
      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span className="mt-0.5" aria-hidden>
            {done ? (
              <CheckCircle2 className="size-6 text-emerald-500" />
            ) : (
              <span className="relative grid size-6 place-items-center">
                <Circle className={clsx("size-6", optional ? "text-cream-300" : "text-coral-400")} />
                <span className="absolute text-[11px] font-semibold text-wine-700">{n}</span>
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-wine-900">{title}</h2>
              <Badge tone={done ? "green" : optional ? "neutral" : "amber"}>{badge}</Badge>
            </div>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-wine-800">{children}</div>
          </div>
        </div>
      </Card>
    </li>
  );
}

function Env({ lines }: { lines: string[] }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-wine-950 px-4 py-3 font-mono text-xs leading-relaxed text-coral-100">
      <span className="text-wine-400"># .env.local</span>
      {"\n"}
      {lines.join("\n")}
    </pre>
  );
}

function AgentReference() {
  const sample = buildDynamicVariables(
    { full_name: "Priya Verma", college: "NIT Trichy", graduation_year: null, city: null, notice_period: null, preferred_language: "hindi" },
    "<interview id>",
  );

  return (
    <section className="space-y-4" aria-labelledby="agent-config">
      <div>
        <p className="eyebrow text-coral-600">Reference</p>
        <h2 id="agent-config" className="mt-1 text-xl font-semibold text-wine-900">
          Agent configuration
        </h2>
        <p className="mt-1 text-sm text-muted">
          This is exactly what the button above sends. To set the agent up by hand, copy each part into the ElevenLabs
          dashboard. Use the <b>Gemini 2.5 Flash</b> LLM, the <b>Flash v2.5</b> voice model, English as the default
          language with Hindi added, and turn on the <b>End call</b> and <b>Language detection</b> tools.
        </p>
      </div>

      <Card>
        <CardHeader eyebrow="Agent" title="First message" action={<CopyButton text={FIRST_MESSAGE} />} />
        <div className="space-y-2 px-5 pb-5 pt-3 text-sm text-wine-800">
          <code className="rounded-lg bg-cream-100 px-2 py-1 font-mono text-xs">{FIRST_MESSAGE}</code>
          <p className="text-muted">
            Filled in for each applicant, in their opening language. For example:{" "}
            <span className="text-wine-900">“{sample.opening_line}”</span>
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader eyebrow="Agent" title="System prompt" action={<CopyButton text={SYSTEM_PROMPT} />} />
        <pre className="mx-5 mb-5 mt-3 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-xl bg-cream-50 p-4 font-mono text-xs leading-relaxed text-wine-900 ring-1 ring-cream-300">
          {SYSTEM_PROMPT}
        </pre>
      </Card>

      <Card>
        <CardHeader
          eyebrow="Analysis"
          title={`Post-call data collection (${Object.keys(DATA_COLLECTION).length} fields)`}
          action={<CopyButton text={JSON.stringify(DATA_COLLECTION, null, 2)} label="Copy JSON" />}
        />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-y border-cream-200 bg-cream-50">
                <th scope="col" className="eyebrow px-5 py-2.5 font-normal text-muted">Identifier</th>
                <th scope="col" className="eyebrow px-5 py-2.5 font-normal text-muted">Type</th>
                <th scope="col" className="eyebrow px-5 py-2.5 font-normal text-muted">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 align-top">
              {Object.entries(DATA_COLLECTION).map(([key, field]) => (
                <tr key={key}>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-wine-900">{key}</td>
                  <td className="px-5 py-3 text-xs text-muted">{field.type}</td>
                  <td className="min-w-72 px-5 py-3 text-xs leading-relaxed text-wine-800">
                    {field.description}
                    {field.enum && <span className="mt-1 block text-muted">One of: {field.enum.join(", ")}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader eyebrow="Per call" title="Dynamic variables sent at call start" />
        <p className="px-5 pt-2 text-sm text-muted">
          Built from the applicant’s record. Missing details are listed for Aria to ask, never read out. Example for an
          applicant whose graduation year, city and notice period are missing:
        </p>
        <dl className="mt-3 divide-y divide-cream-200">
          {Object.entries(sample).map(([key, value]) => (
            <div key={key} className="grid gap-1 px-5 py-2.5 sm:grid-cols-3">
              <dt className="font-mono text-xs text-wine-900">{key}</dt>
              <dd className="text-xs text-wine-800 sm:col-span-2">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  );
}
