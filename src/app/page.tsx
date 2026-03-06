import { OperationsDashboard } from "@/components/operations-dashboard";

export default function Home() {
  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Storage Operations Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage students, totes, pickup, storage, and delivery status in one place.
          </p>
        </div>
        <OperationsDashboard />
      </div>
    </main>
  );
}
