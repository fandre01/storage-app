import { NextResponse } from "next/server";
import { canAccessOwner, getAuthenticatedAccount } from "@/lib/auth";
import { readStore } from "@/lib/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const student = store.students.find((item) => item.id === id);

  if (!student) {
    return NextResponse.json({ message: "Student not found." }, { status: 404 });
  }

  if (!canAccessOwner(account, student.ownerAccountId)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json(student);
}
