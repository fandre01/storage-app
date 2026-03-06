import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { StorageStore, Student, Tote, ToteStatus } from "@/lib/types";

const STORE_PATH = path.join(process.cwd(), "data", "store.json");

const defaultStore: StorageStore = {
  accounts: [],
  sessions: [],
  students: [],
  totes: [],
};

function normalizeStore(parsed: unknown): StorageStore {
  const candidate = parsed as Partial<StorageStore>;

  const accounts = Array.isArray(candidate.accounts) ? candidate.accounts : [];
  const sessions = Array.isArray(candidate.sessions) ? candidate.sessions : [];
  const fallbackOwnerId = accounts[0]?.id ?? "";

  const students = Array.isArray(candidate.students)
    ? candidate.students.map((student) => ({
        ...student,
        ownerAccountId: student.ownerAccountId ?? fallbackOwnerId,
      }))
    : [];

  const totes = Array.isArray(candidate.totes)
    ? candidate.totes.map((tote) => ({
        ...tote,
        ownerAccountId: tote.ownerAccountId ?? fallbackOwnerId,
      }))
    : [];

  return {
    accounts,
    sessions,
    students,
    totes,
  };
}

async function ensureStoreFile() {
  const folder = path.dirname(STORE_PATH);
  await mkdir(folder, { recursive: true });

  try {
    await readFile(STORE_PATH, "utf-8");
  } catch {
    await writeFile(STORE_PATH, JSON.stringify(defaultStore, null, 2), "utf-8");
  }
}

export async function readStore(): Promise<StorageStore> {
  await ensureStoreFile();
  const raw = await readFile(STORE_PATH, "utf-8");
  return normalizeStore(JSON.parse(raw) as unknown);
}

export async function writeStore(store: StorageStore): Promise<void> {
  await ensureStoreFile();
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}

export function nextToteCode(existingTotes: Tote[]): string {
  const sequence = existingTotes.length + 1;
  return `TOTE-${sequence.toString().padStart(4, "0")}`;
}

export function makeStudent(input: Omit<Student, "id" | "toteIds" | "createdAt">): Student {
  return {
    id: crypto.randomUUID(),
    toteIds: [],
    createdAt: new Date().toISOString(),
    ...input,
  };
}

export function makeTote(input: {
  ownerAccountId: string;
  studentId: string;
  code: string;
  location?: string;
  notes?: string;
}): Tote {
  const initialStatus: ToteStatus = "created";

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: initialStatus,
    photoUrl: "",
    history: [{ status: initialStatus, at: new Date().toISOString(), note: "Tote created" }],
    ...input,
  };
}
