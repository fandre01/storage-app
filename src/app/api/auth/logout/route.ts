import { NextResponse } from "next/server";
import { clearSessionCookie, deleteSession } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";

export async function POST(request: Request) {
  const store = await readStore();
  deleteSession(request, store);
  await writeStore(store);

  const response = NextResponse.json({ ok: true });
  response.headers.set("Set-Cookie", clearSessionCookie());
  return response;
}
