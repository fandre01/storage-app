import { NextResponse } from "next/server";
import {
  createAccount,
  createSession,
  issueSessionCookie,
  sanitizeAccount,
} from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    fullName?: string;
    email?: string;
    password?: string;
  };

  if (!body.fullName || !body.email || !body.password) {
    return NextResponse.json({ message: "fullName, email, and password are required." }, { status: 400 });
  }

  if (body.password.length < 6) {
    return NextResponse.json({ message: "Password must be at least 6 characters." }, { status: 400 });
  }

  const store = await readStore();

  try {
    const account = createAccount({
      store,
      fullName: body.fullName,
      email: body.email,
      password: body.password,
    });

    const session = createSession({ store, accountId: account.id });
    await writeStore(store);

    const response = NextResponse.json({ account: sanitizeAccount(account) }, { status: 201 });
    response.headers.set("Set-Cookie", issueSessionCookie(session.id));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create account.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
