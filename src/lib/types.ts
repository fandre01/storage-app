export type ToteStatus =
  | "created"
  | "picked_up"
  | "in_storage"
  | "out_for_delivery"
  | "delivered";

export type AccountRole = "user" | "manager";

export interface Account {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: AccountRole;
  createdAt: string;
}

export interface Session {
  id: string;
  accountId: string;
  createdAt: string;
  expiresAt: string;
}

export interface ToteHistoryEntry {
  status: ToteStatus;
  at: string;
  note?: string;
}

export interface Student {
  id: string;
  ownerAccountId: string;
  fullName: string;
  phone: string;
  apartment: string;
  offTrackDate: string;
  returnDate: string;
  notes?: string;
  toteIds: string[];
  createdAt: string;
}

export interface Tote {
  id: string;
  ownerAccountId: string;
  code: string;
  studentId: string;
  status: ToteStatus;
  location?: string;
  photoUrl?: string;
  notes?: string;
  history: ToteHistoryEntry[];
  createdAt: string;
}

export interface StorageStore {
  accounts: Account[];
  sessions: Session[];
  students: Student[];
  totes: Tote[];
}
