import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Applicant, Interview } from "../types";
import {
  APPLICANT_DEFAULTS,
  INTERVIEW_DEFAULTS,
  matchesQuery,
  type Repo,
} from "./repo";

/**
 * File-backed store used when Supabase credentials are not configured, so the
 * app is fully usable in local development. Not suitable for serverless hosts.
 */
type Store = { applicants: Applicant[]; interviews: Interview[] };

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Store> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    return { applicants: parsed.applicants ?? [], interviews: parsed.interviews ?? [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { applicants: [], interviews: [] };
    }
    throw error;
  }
}

async function save(store: Store) {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(store, null, 2));
  await rename(tmp, DATA_FILE);
}

/** Serialises read-modify-write cycles so concurrent requests don't clobber each other. */
function mutate<T>(fn: (store: Store) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const store = await load();
    const result = await fn(store);
    await save(store);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

async function read<T>(fn: (store: Store) => T): Promise<T> {
  await queue;
  return fn(await load());
}

const now = () => new Date().toISOString();

export const localRepo: Repo = {
  kind: "local",

  listApplicants(filter = {}) {
    return read((s) =>
      s.applicants
        .filter((a) => (filter.status ? a.status === filter.status : true))
        .filter((a) => (filter.q ? matchesQuery(a, filter.q) : true))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  },

  getApplicant(id) {
    return read((s) => s.applicants.find((a) => a.id === id) ?? null);
  },

  createApplicant(input) {
    return mutate((s) => {
      const applicant: Applicant = {
        ...APPLICANT_DEFAULTS,
        ...input,
        id: randomUUID(),
        created_at: now(),
        updated_at: now(),
      };
      s.applicants.push(applicant);
      return applicant;
    });
  },

  updateApplicant(id, input) {
    return mutate((s) => {
      const index = s.applicants.findIndex((a) => a.id === id);
      if (index === -1) return null;
      s.applicants[index] = { ...s.applicants[index], ...input, updated_at: now() };
      return s.applicants[index];
    });
  },

  deleteApplicant(id) {
    return mutate((s) => {
      s.applicants = s.applicants.filter((a) => a.id !== id);
      s.interviews = s.interviews.filter((i) => i.applicant_id !== id);
    });
  },

  listInterviews(filter = {}) {
    return read((s) => {
      const rows = s.interviews
        .filter((i) => (filter.applicantId ? i.applicant_id === filter.applicantId : true))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, filter.limit ?? Infinity);
      return rows.map((interview) => {
        const a = s.applicants.find((x) => x.id === interview.applicant_id);
        return {
          ...interview,
          applicant: a
            ? { id: a.id, full_name: a.full_name, phone: a.phone, college: a.college, status: a.status }
            : null,
        };
      });
    });
  },

  getInterview(id) {
    return read((s) => s.interviews.find((i) => i.id === id) ?? null);
  },

  getInterviewByConversationId(conversationId) {
    return read((s) => s.interviews.find((i) => i.conversation_id === conversationId) ?? null);
  },

  createInterview({ applicant_id, channel }) {
    return mutate((s) => {
      const interview: Interview = {
        ...INTERVIEW_DEFAULTS,
        id: randomUUID(),
        applicant_id,
        channel,
        created_at: now(),
        updated_at: now(),
      };
      s.interviews.push(interview);
      return interview;
    });
  },

  updateInterview(id, update) {
    return mutate((s) => {
      const index = s.interviews.findIndex((i) => i.id === id);
      if (index === -1) return null;
      s.interviews[index] = { ...s.interviews[index], ...update, updated_at: now() };
      return s.interviews[index];
    });
  },

  deleteInterview(id) {
    return mutate((s) => {
      s.interviews = s.interviews.filter((i) => i.id !== id);
    });
  },
};
