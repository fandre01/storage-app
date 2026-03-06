import { NextResponse } from "next/server";
import {
  createSession,
  findAccountByCredentials,
  issueSessionCookie,
  sanitizeAccount,
} from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
  };

  if (!body.email || !body.password) {
    return NextResponse.json({ message: "email and password are required." }, { status: 400 });
  }

  const store = await readStore();
  const account = findAccountByCredentials({
    store,
    email: body.email,
    password: body.password,
  });

  if (!account) {
    return NextResponse.json({ message: "Invalid email or password." }, { status: 401 });
  }

  const session = createSession({ store, accountId: account.id });
  await writeStore(store);

  const response = NextResponse.json({ account: sanitizeAccount(account) });
  response.headers.set("Set-Cookie", issueSessionCookie(session.id));
  return response;
}
