import { NextResponse } from "next/server";
import { getAuthenticatedAccount, hasGlobalAccess } from "@/lib/auth";
import { makeStudent, readStore, writeStore } from "@/lib/store";

export async function GET(request: Request) {
  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const students =
    hasGlobalAccess(account)
      ? store.students
      : store.students.filter((student) => student.ownerAccountId === account.id);

  return NextResponse.json(students);
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    fullName?: string;
    phone?: string;
    apartment?: string;
    offTrackDate?: string;
    returnDate?: string;
    notes?: string;
  };

  if (!body.fullName || !body.phone || !body.apartment || !body.offTrackDate || !body.returnDate) {
    return NextResponse.json({ message: "Missing required fields." }, { status: 400 });
  }

  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const student = makeStudent({
    ownerAccountId: account.id,
    fullName: body.fullName,
    phone: body.phone,
    apartment: body.apartment,
    offTrackDate: body.offTrackDate,
    returnDate: body.returnDate,
    notes: body.notes ?? "",
  });

  store.students.unshift(student);
  await writeStore(store);

  return NextResponse.json(student, { status: 201 });
}
