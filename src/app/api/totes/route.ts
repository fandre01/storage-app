import { NextResponse } from "next/server";
import { canAccessOwner, getAuthenticatedAccount, hasGlobalAccess } from "@/lib/auth";
import { makeTote, nextToteCode, readStore, writeStore } from "@/lib/store";

export async function GET(request: Request) {
  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const totes =
    hasGlobalAccess(account)
      ? store.totes
      : store.totes.filter((tote) => tote.ownerAccountId === account.id);

  return NextResponse.json(totes);
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    studentId?: string;
    location?: string;
    notes?: string;
  };

  if (!body.studentId) {
    return NextResponse.json({ message: "studentId is required." }, { status: 400 });
  }

  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const student = store.students.find((item) => item.id === body.studentId);

  if (!student) {
    return NextResponse.json({ message: "Student not found." }, { status: 404 });
  }

  if (!canAccessOwner(account, student.ownerAccountId)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const tote = makeTote({
    ownerAccountId: student.ownerAccountId,
    studentId: body.studentId,
    code: nextToteCode(store.totes),
    location: body.location ?? "",
    notes: body.notes ?? "",
  });

  store.totes.unshift(tote);
  student.toteIds.unshift(tote.id);

  await writeStore(store);

  return NextResponse.json(tote, { status: 201 });
}
