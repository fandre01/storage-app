import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { canAccessOwner, getAuthenticatedAccount } from "@/lib/auth";
import { readStore } from "@/lib/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ toteId: string }> },
) {
  const { toteId } = await context.params;
  const store = await readStore();
  const account = getAuthenticatedAccount(request, store);

  if (!account) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const tote = store.totes.find((item) => item.id === toteId);

  if (!tote) {
    return NextResponse.json({ message: "Tote not found." }, { status: 404 });
  }

  if (!canAccessOwner(account, tote.ownerAccountId)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const origin = new URL(request.url).origin;
  const payload = `${origin}/labels/${tote.id}`;

  const svg = await QRCode.toString(payload, {
    type: "svg",
    width: 180,
    margin: 1,
  });

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "no-store",
    },
  });
}
