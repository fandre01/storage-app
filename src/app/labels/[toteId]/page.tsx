import { notFound } from "next/navigation";
import Image from "next/image";
import { cookies } from "next/headers";
import { canAccessOwner, getAccountBySessionId, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { PrintButton } from "@/components/print-button";

export default async function ToteLabelPage({
  params,
}: {
  params: Promise<{ toteId: string }>;
}) {
  const { toteId } = await params;
  const store = await readStore();
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const account = getAccountBySessionId(store, sessionId);

  if (!account) {
    notFound();
  }

  const tote = store.totes.find((item) => item.id === toteId);

  if (!tote) {
    notFound();
  }

  if (!canAccessOwner(account, tote.ownerAccountId)) {
    notFound();
  }

  const student = store.students.find((item) => item.id === tote.studentId);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center p-8">
      <div className="w-full rounded-lg border p-6">
        <h1 className="text-2xl font-semibold">{tote.code}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Student storage tote label</p>

        <div className="mt-6 flex flex-col items-center gap-4">
          <Image
            src={`/api/labels/${tote.id}`}
            alt={`QR code for ${tote.code}`}
            width={176}
            height={176}
            unoptimized
            className="h-44 w-44"
          />
          <div className="w-full space-y-1 text-sm">
            <p>
              <span className="font-medium">Student:</span> {student?.fullName ?? "Unknown"}
            </p>
            <p>
              <span className="font-medium">Phone:</span> {student?.phone ?? "-"}
            </p>
            <p>
              <span className="font-medium">Apartment:</span> {student?.apartment ?? "-"}
            </p>
            <p>
              <span className="font-medium">Location:</span> {tote.location || "Not assigned"}
            </p>
            <p>
              <span className="font-medium">Status:</span> {tote.status.replaceAll("_", " ")}
            </p>
          </div>
        </div>

        <PrintButton />
      </div>
    </main>
  );
}
