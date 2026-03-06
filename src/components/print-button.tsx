"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="mt-6 w-full rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
    >
      Print Label
    </button>
  );
}
