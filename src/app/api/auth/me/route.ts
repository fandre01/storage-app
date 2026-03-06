import { NextResponse } from "next/server";
import { getAuthenticatedAccount, sanitizeAccount } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";

export async function GET(request: Request) {
  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);
  await writeStore(store);

  if (!account) {
    return NextResponse.json({ account: null });
  }

  return NextResponse.json({ account: sanitizeAccount(account) });
}
