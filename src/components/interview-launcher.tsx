"use client";

import { ConversationProvider, useConversation } from "@elevenlabs/react";
import clsx from "clsx";
import { CheckCircle2, Loader2, Mic, MicOff, Phone, PhoneOff, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/format";
import type { Interview } from "@/lib/types";
import { Dialog } from "./ui/dialog";
import { Button, buttonClass } from "./ui/primitives";

type Phase = "idle" | "preparing" | "connecting" | "live" | "finishing" | "done" | "error";
type Line = { id: number; role: "agent" | "user"; text: string };

type StartResponse = {
  interview: Interview;
  dynamicVariables: Record<string, string>;
  conversationToken?: string;
  signedUrl?: string;
  conversationId?: string;
  error?: string;
};

export type LauncherProps = {
  applicantId: string;
  applicantName: string;
  phone: string | null;
  webReady: boolean;
  phoneReady: boolean;
};

export function InterviewLauncher(props: LauncherProps) {
  return (
    <ConversationProvider>
      <Launcher {...props} />
    </ConversationProvider>
  );
}

async function patchInterview(id: string, body: Record<string, unknown>) {
  await fetch(`/api/interviews/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => undefined);
}

function Launcher({ applicantId, applicantName, phone, webReady, phoneReady }: LauncherProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [seconds, setSeconds] = useState(0);
  const interviewRef = useRef<Interview | null>(null);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const lineId = useRef(0);
  const transcriptEnd = useRef<HTMLDivElement>(null);

  const setPhaseBoth = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const conversation = useConversation({
    onConnect: ({ conversationId }) => {
      setPhaseBoth("live");
      const interview = interviewRef.current;
      if (interview) patchInterview(interview.id, { conversation_id: conversationId, status: "in_progress" });
    },
    onMessage: ({ message, role }) => {
      if (!message?.trim()) return;
      setLines((prev) => [...prev, { id: ++lineId.current, role: role === "user" ? "user" : "agent", text: message }]);
    },
    onDisconnect: () => {
      if (phaseRef.current === "live") void finish();
    },
    onError: (message) => {
      if (phaseRef.current === "live" || phaseRef.current === "finishing") return;
      fail(message || "The voice session could not start.");
    },
  });

  function fail(message: string) {
    setError(message);
    setPhaseBoth("error");
    const interview = interviewRef.current;
    if (interview) patchInterview(interview.id, { status: "failed", error: message.slice(0, 500) });
  }

  /** After the call: poll until ElevenLabs has finished the analysis. */
  async function finish() {
    setPhaseBoth("finishing");
    const interview = interviewRef.current;
    if (!interview) return;
    await patchInterview(interview.id, { status: "processing" });
    for (let attempt = 0; attempt < 40 && phaseRef.current === "finishing"; attempt++) {
      await new Promise((r) => setTimeout(r, attempt === 0 ? 2500 : 3000));
      try {
        const res = await fetch(`/api/interviews/${interview.id}/sync`, { method: "POST" });
        const json = await res.json();
        if (res.ok && (json.interview?.status === "completed" || json.interview?.status === "failed")) {
          setPhaseBoth("done");
          router.refresh();
          return;
        }
      } catch {
        /* keep polling */
      }
    }
    if (phaseRef.current === "finishing") setPhaseBoth("done");
  }

  async function startBrowserInterview() {
    setOpen(true);
    setError(null);
    setLines([]);
    setSeconds(0);
    interviewRef.current = null;
    setInterviewId(null);
    setPhaseBoth("preparing");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setError("Microphone access was blocked. Allow the microphone in your browser and try again.");
      setPhaseBoth("error");
      return;
    }

    let data: StartResponse;
    try {
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ applicant_id: applicantId, channel: "web" }),
      });
      data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start the interview.");
    } catch (e) {
      setError((e as Error).message);
      setPhaseBoth("error");
      return;
    }

    interviewRef.current = data.interview;
    setInterviewId(data.interview.id);
    setPhaseBoth("connecting");
    const common = { dynamicVariables: data.dynamicVariables, userId: applicantId };
    if (data.conversationToken) {
      conversation.startSession({ ...common, conversationToken: data.conversationToken, connectionType: "webrtc" });
    } else if (data.signedUrl) {
      conversation.startSession({ ...common, signedUrl: data.signedUrl, connectionType: "websocket" });
    } else {
      fail("ElevenLabs did not return session credentials.");
    }
  }

  function endCall() {
    conversation.endSession();
    if (phaseRef.current === "live") void finish();
    else if (phaseRef.current === "connecting") fail("Call cancelled before it connected.");
  }

  // Call timer
  useEffect(() => {
    if (phase !== "live") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    transcriptEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines.length]);

  // End the session if the component unmounts mid-call.
  const endRef = useRef(conversation.endSession);
  useEffect(() => {
    endRef.current = conversation.endSession;
  });
  useEffect(() => () => endRef.current(), []);

  const busy = phase === "preparing" || phase === "connecting" || phase === "live" || phase === "finishing";

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button size="lg" onClick={startBrowserInterview} disabled={!webReady || busy} className="w-full sm:w-auto">
        <Mic className="size-5" aria-hidden />
        Start browser interview
      </Button>
      <PhoneCallButton applicantId={applicantId} phone={phone} ready={phoneReady} />

      <Dialog
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        dismissible={!busy}
        size="lg"
        title={`Interview · ${applicantName}`}
        description="Speak as the applicant. Aria follows whichever language you use: English or Hindi."
      >
        <div className="bg-wine-gradient relative overflow-hidden rounded-2xl px-6 py-8 text-center text-white">
          <Orb phase={phase} speaking={conversation.isSpeaking} />
          <p className="mt-6 text-lg font-semibold">
            {phase === "preparing" && "Preparing the interview…"}
            {phase === "connecting" && "Connecting to Aria…"}
            {phase === "live" && (conversation.isSpeaking ? "Aria is speaking" : "Listening…")}
            {phase === "finishing" && "Analysing the interview…"}
            {phase === "done" && "Interview saved"}
            {phase === "error" && "Couldn't run the interview"}
          </p>
          <p className="mt-1 text-sm text-wine-200">
            {phase === "live" && <span className="font-mono tabular-nums">{formatClock(seconds)}</span>}
            {phase === "finishing" && "Extracting scores and details for HR. This usually takes 10–30 seconds."}
            {phase === "done" && "Transcript, scores and recording are ready."}
            {phase === "preparing" && "Checking your microphone."}
          </p>

          {phase === "live" && (
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => conversation.setMuted(!conversation.isMuted)}
                className={clsx(
                  "grid size-12 place-items-center rounded-full ring-1 ring-inset transition-colors",
                  conversation.isMuted ? "bg-white text-wine-800 ring-white" : "bg-white/10 text-white ring-white/20 hover:bg-white/20",
                )}
                aria-label={conversation.isMuted ? "Unmute microphone" : "Mute microphone"}
                aria-pressed={conversation.isMuted}
              >
                {conversation.isMuted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </button>
              <button
                type="button"
                onClick={endCall}
                className="flex h-12 items-center gap-2 rounded-full bg-coral-500 px-6 font-medium text-white hover:bg-coral-600"
              >
                <PhoneOff className="size-5" aria-hidden />
                End call
              </button>
            </div>
          )}
          {phase === "connecting" && (
            <button type="button" onClick={endCall} className="mt-6 text-sm text-wine-200 underline underline-offset-4 hover:text-white">
              Cancel
            </button>
          )}
        </div>

        {phase === "error" && error && (
          <div className="mt-4 flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-inset ring-red-200" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{error}</p>
          </div>
        )}

        {lines.length > 0 && (
          <div className="mt-5">
            <p className="eyebrow text-muted">Live transcript</p>
            <div className="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-2xl bg-cream-100 p-3" aria-live="polite">
              {lines.map((line) => (
                <div key={line.id} className={clsx("flex", line.role === "user" ? "justify-end" : "justify-start")}>
                  <p
                    className={clsx(
                      "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                      line.role === "user" ? "rounded-br-md bg-wine-800 text-white" : "rounded-bl-md bg-white text-ink ring-1 ring-cream-300",
                    )}
                  >
                    {line.text}
                  </p>
                </div>
              ))}
              <div ref={transcriptEnd} />
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {phase === "finishing" && interviewId && (
            <Link href={`/interviews/${interviewId}`} className={buttonClass("secondary")}>
              Don&apos;t wait, open the interview
            </Link>
          )}
          {(phase === "done" || phase === "error") && (
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Close
            </Button>
          )}
          {phase === "error" && (
            <Button onClick={startBrowserInterview}>Try again</Button>
          )}
          {phase === "done" && interviewId && (
            <Link href={`/interviews/${interviewId}`} className={buttonClass("primary")}>
              <CheckCircle2 className="size-4" aria-hidden />
              View results
            </Link>
          )}
        </div>
      </Dialog>
    </div>
  );
}

function Orb({ phase, speaking }: { phase: Phase; speaking: boolean }) {
  const active = phase === "live";
  return (
    <div className="relative mx-auto grid size-32 place-items-center">
      {active && (
        <>
          <span className="absolute inset-0 rounded-full bg-coral-400/40" style={{ animation: "pulse-ring 1.8s ease-out infinite" }} />
          <span className="absolute inset-0 rounded-full bg-coral-400/30" style={{ animation: "pulse-ring 1.8s ease-out 0.9s infinite" }} />
        </>
      )}
      <span
        className={clsx(
          "relative grid size-28 place-items-center rounded-full transition-transform duration-300",
          "bg-[radial-gradient(circle_at_35%_30%,#ffc2cf,#f74468_45%,#6e2340)] shadow-[0_0_60px_rgb(247_68_104/0.45)]",
          active && speaking && "scale-110",
          phase === "error" && "grayscale",
        )}
      >
        {(phase === "preparing" || phase === "connecting" || phase === "finishing") && (
          <Loader2 className="size-9 animate-spin text-white/90" aria-hidden />
        )}
        {phase === "done" && <CheckCircle2 className="size-10 text-white" aria-hidden />}
        {phase === "error" && <TriangleAlert className="size-9 text-white" aria-hidden />}
        {(phase === "live" || phase === "idle") && <Mic className="size-9 text-white" aria-hidden />}
      </span>
    </div>
  );
}

function PhoneCallButton({ applicantId, phone, ready }: { applicantId: string; phone: string | null; ready: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function call() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ applicant_id: applicantId, channel: "phone" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not place the call.");
      router.push(`/interviews/${json.interview.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const disabledReason = !ready
    ? "Add ELEVENLABS_PHONE_NUMBER_ID to enable phone calls"
    : !phone
      ? "Add a phone number to call this applicant"
      : undefined;

  return (
    <>
      <Button
        size="lg"
        variant="secondary"
        onClick={() => setOpen(true)}
        disabled={Boolean(disabledReason)}
        title={disabledReason}
        className="w-full sm:w-auto"
      >
        <Phone className="size-5" aria-hidden />
        Call phone
      </Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} dismissible={!busy} title="Call the applicant?" description={`Aria will call ${phone} now from your ElevenLabs number.`}>
        {error && (
          <p className="mb-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={call} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Phone className="size-4" aria-hidden />}
            {busy ? "Placing call…" : "Call now"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
