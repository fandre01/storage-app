"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Student, Tote, ToteStatus } from "@/lib/types";

type PublicAccount = {
  id: string;
  fullName: string;
  email: string;
  role: "user" | "manager";
  isOwner: boolean;
  createdAt: string;
};

const statusOptions: ToteStatus[] = [
  "created",
  "picked_up",
  "in_storage",
  "out_for_delivery",
  "delivered",
];

function statusLabel(status: ToteStatus): string {
  return status.replaceAll("_", " ");
}

export function OperationsDashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [totes, setTotes] = useState<Tote[]>([]);
  const [account, setAccount] = useState<PublicAccount | null>(null);
  const [managerScope, setManagerScope] = useState<"all" | "mine">("all");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authForm, setAuthForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("Checking account session...");

  const [studentForm, setStudentForm] = useState({
    fullName: "",
    phone: "",
    apartment: "",
    offTrackDate: "",
    returnDate: "",
    notes: "",
  });

  const [toteForm, setToteForm] = useState({
    studentId: "",
    location: "",
    notes: "",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = (await meResponse.json()) as { account: PublicAccount | null };

        if (!meData.account) {
          setAccount(null);
          setMessage("Sign in to access your account.");
          return;
        }

        setAccount(meData.account);

        const [studentsResponse, totesResponse] = await Promise.all([
          fetch("/api/students", { cache: "no-store" }),
          fetch("/api/totes", { cache: "no-store" }),
        ]);

        if (!studentsResponse.ok || !totesResponse.ok) {
          if (studentsResponse.status === 401 || totesResponse.status === 401) {
            setAccount(null);
            setMessage("Sign in to access your account.");
            return;
          }
          throw new Error("Unable to load records");
        }

        const [studentsData, totesData] = await Promise.all([
          (await studentsResponse.json()) as Student[],
          (await totesResponse.json()) as Tote[],
        ]);

        setStudents(studentsData);
        setTotes(totesData);
        setMessage("Ready");
      } catch {
        setMessage("Unable to load data. Refresh and try again.");
      }
    };

    void load();
  }, []);

  const visibleStudents = useMemo(() => {
    if (!account) {
      return [];
    }

    if (!account.isOwner || managerScope === "all") {
      return students;
    }

    return students.filter((student) => student.ownerAccountId === account.id);
  }, [account, managerScope, students]);

  const visibleTotes = useMemo(() => {
    if (!account) {
      return [];
    }

    if (!account.isOwner || managerScope === "all") {
      return totes;
    }

    return totes.filter((tote) => tote.ownerAccountId === account.id);
  }, [account, managerScope, totes]);

  const studentLookup = useMemo(() => {
    return new Map(visibleStudents.map((student) => [student.id, student]));
  }, [visibleStudents]);

  async function refreshData() {
    const [studentsResponse, totesResponse] = await Promise.all([
      fetch("/api/students", { cache: "no-store" }),
      fetch("/api/totes", { cache: "no-store" }),
    ]);

    if (!studentsResponse.ok || !totesResponse.ok) {
      throw new Error("Unable to refresh records");
    }

    const [studentsData, totesData] = await Promise.all([
      (await studentsResponse.json()) as Student[],
      (await totesResponse.json()) as Tote[],
    ]);

    setStudents(studentsData);
    setTotes(totesData);
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthLoading(true);
    setMessage(authMode === "login" ? "Signing in..." : "Creating account...");

    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { email: authForm.email, password: authForm.password }
          : {
              fullName: authForm.fullName,
              email: authForm.email,
              password: authForm.password,
            };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { account?: PublicAccount; message?: string };

      if (!response.ok || !data.account) {
        throw new Error(data.message ?? "Authentication failed.");
      }

      setAccount(data.account);
      setAuthForm({
        fullName: "",
        email: "",
        password: "",
      });
      await refreshData();
      setMessage("Ready");
    } catch (error) {
      const nextMessage = error instanceof Error ? error.message : "Authentication failed.";
      setMessage(nextMessage);
    } finally {
      setAuthLoading(false);
    }
  }

  async function logout() {
    setLoading(true);
    setMessage("Signing out...");

    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAccount(null);
      setStudents([]);
      setTotes([]);
      setMessage("Signed out.");
    } finally {
      setLoading(false);
    }
  }

  async function submitStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("Creating student...");

    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentForm),
      });

      if (!response.ok) {
        throw new Error("Failed to create student");
      }

      setStudentForm({
        fullName: "",
        phone: "",
        apartment: "",
        offTrackDate: "",
        returnDate: "",
        notes: "",
      });

      await refreshData();
      setMessage("Student created");
    } catch {
      setMessage("Could not create student");
    } finally {
      setLoading(false);
    }
  }

  async function submitTote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("Creating tote...");

    try {
      const response = await fetch("/api/totes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toteForm),
      });

      if (!response.ok) {
        throw new Error("Failed to create tote");
      }

      setToteForm({
        studentId: "",
        location: "",
        notes: "",
      });

      await refreshData();
      setMessage("Tote created");
    } catch {
      setMessage("Could not create tote");
    } finally {
      setLoading(false);
    }
  }

  async function updateTote(id: string, payload: Partial<Pick<Tote, "status" | "location">>) {
    setLoading(true);
    setMessage("Updating tote...");

    try {
      const response = await fetch(`/api/totes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Failed to update tote");
      }

      await refreshData();
      setMessage("Tote updated");
    } catch {
      setMessage("Could not update tote");
    } finally {
      setLoading(false);
    }
  }

  if (!account) {
    return (
      <section className="mx-auto w-full max-w-md rounded-lg border p-4">
        <div>
          <h2 className="text-lg font-semibold">Account Access</h2>
          <p className="text-sm text-muted-foreground">
            Sign in to your account, or create one to manage your own storage record.
          </p>
        </div>
        <form onSubmit={submitAuth} className="mt-4 space-y-3">
          {authMode === "register" ? (
            <input
              className="w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Full name"
              value={authForm.fullName}
              onChange={(event) => setAuthForm((prev) => ({ ...prev, fullName: event.target.value }))}
              required
            />
          ) : null}
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(event) => setAuthForm((prev) => ({ ...prev, email: event.target.value }))}
            required
          />
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(event) => setAuthForm((prev) => ({ ...prev, password: event.target.value }))}
            required
          />
          <button
            disabled={authLoading}
            type="submit"
            className="w-full rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            {authMode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
        <button
          type="button"
          className="mt-3 text-sm underline"
          onClick={() => setAuthMode((prev) => (prev === "login" ? "register" : "login"))}
        >
          {authMode === "login" ? "Need an account? Register" : "Already have an account? Sign in"}
        </button>
        <p className="mt-3 text-xs text-muted-foreground">Status: {message}</p>
      </section>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px,1fr]">
      <section className="space-y-6 rounded-lg border p-4">
        <div className="flex flex-col gap-2 rounded-md border p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <p>
              Signed in as <span className="font-medium">{account.fullName}</span> ({account.role})
            </p>
            {account.isOwner ? (
              <span className="rounded-md border px-2 py-0.5 text-xs font-medium">Owner View</span>
            ) : null}
          </div>

          {account.isOwner ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setManagerScope("all")}
                className={`rounded-md border px-2 py-1 text-xs ${
                  managerScope === "all" ? "bg-foreground text-background" : ""
                }`}
              >
                All Accounts
              </button>
              <button
                type="button"
                onClick={() => setManagerScope("mine")}
                className={`rounded-md border px-2 py-1 text-xs ${
                  managerScope === "mine" ? "bg-foreground text-background" : ""
                }`}
              >
                My Account
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void logout()}
            className="w-fit rounded-md border px-2 py-1 text-xs"
            disabled={loading}
          >
            Sign out
          </button>
        </div>

        <div>
          <h2 className="text-lg font-semibold">Create Student</h2>
          <p className="text-sm text-muted-foreground">Set up off-track storage record.</p>
        </div>
        <form onSubmit={submitStudent} className="space-y-3">
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            placeholder="Full name"
            value={studentForm.fullName}
            onChange={(event) => setStudentForm((prev) => ({ ...prev, fullName: event.target.value }))}
            required
          />
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            placeholder="Phone"
            value={studentForm.phone}
            onChange={(event) => setStudentForm((prev) => ({ ...prev, phone: event.target.value }))}
            required
          />
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            placeholder="Apartment"
            value={studentForm.apartment}
            onChange={(event) => setStudentForm((prev) => ({ ...prev, apartment: event.target.value }))}
            required
          />
          <label className="block text-xs text-muted-foreground">
            Off-track move-out
            <input
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              type="date"
              value={studentForm.offTrackDate}
              onChange={(event) =>
                setStudentForm((prev) => ({ ...prev, offTrackDate: event.target.value }))
              }
              required
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            Return move-in
            <input
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              type="date"
              value={studentForm.returnDate}
              onChange={(event) =>
                setStudentForm((prev) => ({ ...prev, returnDate: event.target.value }))
              }
              required
            />
          </label>
          <textarea
            className="w-full rounded-md border px-3 py-2 text-sm"
            placeholder="Notes"
            value={studentForm.notes}
            onChange={(event) => setStudentForm((prev) => ({ ...prev, notes: event.target.value }))}
            rows={3}
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            Save Student
          </button>
        </form>

        <div className="border-t pt-6">
          <h2 className="text-lg font-semibold">Create Tote</h2>
          <p className="text-sm text-muted-foreground">Assign a numbered tote to a student.</p>
          <form onSubmit={submitTote} className="mt-3 space-y-3">
            <select
              className="w-full rounded-md border px-3 py-2 text-sm"
              value={toteForm.studentId}
              onChange={(event) => setToteForm((prev) => ({ ...prev, studentId: event.target.value }))}
              required
            >
              <option value="">Select student</option>
              {visibleStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.fullName}
                </option>
              ))}
            </select>
            <input
              className="w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Storage location (A1-R2-S3)"
              value={toteForm.location}
              onChange={(event) => setToteForm((prev) => ({ ...prev, location: event.target.value }))}
            />
            <textarea
              className="w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Tote notes"
              value={toteForm.notes}
              onChange={(event) => setToteForm((prev) => ({ ...prev, notes: event.target.value }))}
              rows={2}
            />
            <button
              disabled={loading}
              type="submit"
              className="w-full rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-50"
            >
              Save Tote
            </button>
          </form>
        </div>

        <p className="text-xs text-muted-foreground">Status: {message}</p>
      </section>

      <section className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Tote Operations</h2>
          <p className="text-sm text-muted-foreground">{visibleTotes.length} totes in system</p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-4">Tote #</th>
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Apartment</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Label</th>
              </tr>
            </thead>
            <tbody>
              {visibleTotes.map((tote) => {
                const student = studentLookup.get(tote.studentId);

                return (
                  <tr key={tote.id} className="border-b align-top">
                    <td className="py-2 pr-4 font-medium">{tote.code}</td>
                    <td className="py-2 pr-4">{student?.fullName ?? "Unknown"}</td>
                    <td className="py-2 pr-4">{student?.apartment ?? "-"}</td>
                    <td className="py-2 pr-4">
                      <input
                        className="w-full rounded-md border px-2 py-1"
                        value={tote.location ?? ""}
                        onChange={(event) =>
                          setTotes((prev) =>
                            prev.map((item) =>
                              item.id === tote.id ? { ...item, location: event.target.value } : item,
                            ),
                          )
                        }
                        onBlur={(event) => {
                          void updateTote(tote.id, { location: event.target.value });
                        }}
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <select
                        className="w-full rounded-md border px-2 py-1"
                        value={tote.status}
                        onChange={(event) => {
                          const nextStatus = event.target.value as ToteStatus;
                          setTotes((prev) =>
                            prev.map((item) =>
                              item.id === tote.id ? { ...item, status: nextStatus } : item,
                            ),
                          );
                          void updateTote(tote.id, { status: nextStatus });
                        }}
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {statusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-4">
                      <Link className="underline" href={`/labels/${tote.id}`} target="_blank">
                        Print
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
