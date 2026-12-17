import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { handleError } from "@/lib/http";
import type { ApplicantInput } from "@/lib/types";

/**
 * Adds made-up applicants for test calls, with some details deliberately
 * missing so the agent has to ask for them. Plus one sample finished interview
 * (marked "sample") so the results screens can be seen before a real call.
 */
const SAMPLE_APPLICANTS: ApplicantInput[] = [
  {
    full_name: "Rahul Sharma",
    college: "IIT Delhi",
    graduation_year: 2025,
    city: "Gurugram",
    preferred_language: "english",
    notes: "Test applicant: all basics on file except notice period.",
  },
  {
    full_name: "Priya Verma",
    college: "NIT Trichy",
    preferred_language: "hindi",
    notes: "Test applicant: Hindi speaker, graduation year and city missing.",
  },
  {
    full_name: "Arjun Nair",
    graduation_year: 2024,
    city: "Bengaluru",
    notice_period: "30 days",
    preferred_language: "english",
    notes: "Test applicant: college missing.",
  },
  {
    preferred_language: "english",
    notes: "Test applicant: no name or details on file.",
  },
];

export async function POST() {
  try {
    const db = repo();
    const created = [];
    for (const input of SAMPLE_APPLICANTS) created.push(await db.createApplicant(input));

    const sampleFor = created[0];
    const interview = await db.createInterview({ applicant_id: sampleFor.id, channel: "web" });
    await db.updateInterview(interview.id, {
      status: "completed",
      started_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      duration_secs: 512,
      call_outcome: "completed",
      recommendation: "yes",
      technical_score: 7,
      communication_score: 8,
      call_successful: "success",
      summary:
        "Sample interview. Rahul confirmed his details, gave a 30-day notice period and answered four technical questions with solid fundamentals.",
      data: {
        sample: true,
        call_outcome: "completed",
        identity_confirmed: true,
        candidate_name: "Rahul Sharma",
        college: "IIT Delhi",
        graduation_year: 2025,
        city: "Gurugram",
        notice_period: "30 days",
        notice_period_days: 30,
        current_status: "Final-year B.Tech student",
        interview_language: "english",
        questions_asked:
          "1. Project: built a campus marketplace in Next.js and Postgres; handled image uploads with a queue.\n2. Hash map vs array: explained O(1) lookup; described chaining for collisions.\n3. Repeated characters: proposed a set, O(n) time; follow-up sorted approach without extra memory.\n4. Process vs thread: correct; follow-up deadlock explained with lock ordering.",
        technical_score: 7,
        communication_score: 8,
        strengths: "Clear structured answers, real project ownership, good grasp of complexity.",
        concerns: "Less confident on database indexing trade-offs.",
        recommendation: "yes",
        hr_summary:
          "Final-year IIT Delhi student who can join in 30 days. Strong DSA basics and owned a full-stack project. Recommend a second round focused on system design and databases.",
      },
      transcript: [
        { role: "agent", time_in_call_secs: 0, message: "Hello Rahul! I'm Aria, an AI interviewer calling from HireRight Tech about your application for the Software Development Engineer role. Am I speaking with Rahul Sharma?" },
        { role: "user", time_in_call_secs: 8, message: "Yes, this is Rahul." },
        { role: "agent", time_in_call_secs: 11, message: "Great! This will take about ten minutes. Is now a good time?" },
        { role: "user", time_in_call_secs: 15, message: "Yes, sure." },
        { role: "agent", time_in_call_secs: 18, message: "I see you're at IIT Delhi, graduating in 2025, and based in Gurugram. Is that right?" },
        { role: "user", time_in_call_secs: 25, message: "Yes, that's correct." },
        { role: "agent", time_in_call_secs: 28, message: "Thanks. What's your notice period, or when could you join?" },
        { role: "user", time_in_call_secs: 33, message: "I can join about 30 days after my final exams." },
      ],
    });
    await db.updateApplicant(sampleFor.id, { status: "screened", notice_period: "30 days" });

    return NextResponse.json({ created: created.length }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
