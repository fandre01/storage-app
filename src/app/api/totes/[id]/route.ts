import { NextResponse } from "next/server";
import { canAccessOwner, getAuthenticatedAccount } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";
import { ToteStatus } from "@/lib/types";

const validStatuses: ToteStatus[] = [
  "created",
  "picked_up",
  "in_storage",
  "out_for_delivery",
  "delivered",
];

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

  const tote = store.totes.find((item) => item.id === id);

  if (!tote) {
    return NextResponse.json({ message: "Tote not found." }, { status: 404 });
  }

  if (!canAccessOwner(account, tote.ownerAccountId)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json(tote);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = (await request.json()) as {
    status?: ToteStatus;
    location?: string;
    notes?: string;
    photoUrl?: string;
  };

  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const tote = store.totes.find((item) => item.id === id);

  if (!tote) {
    return NextResponse.json({ message: "Tote not found." }, { status: 404 });
  }

  if (!canAccessOwner(account, tote.ownerAccountId)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  if (body.status && !validStatuses.includes(body.status)) {
    return NextResponse.json({ message: "Invalid status." }, { status: 400 });
  }

  if (body.status && body.status !== tote.status) {
    tote.status = body.status;
    tote.history.unshift({
      status: body.status,
      at: new Date().toISOString(),
      note: body.notes ?? `Status updated to ${body.status}`,
    });
  }

  if (body.location !== undefined) {
    tote.location = body.location;
  }

  if (body.notes !== undefined) {
    tote.notes = body.notes;
  }

  if (body.photoUrl !== undefined) {
    tote.photoUrl = body.photoUrl;
  }

  await writeStore(store);

  return NextResponse.json(tote);
}
