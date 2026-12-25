"use client";

export type ShutterPhase = "ready" | "closing" | "opening";

interface EditorialShutterProps {
  phase: ShutterPhase;
  tone?: "crimson" | "cinema";
}

/**
 * Physical editorial curtain transition (380ms, cubic-bezier(0.76, 0, 0.24, 1))
 * Sweeps up from below to cover cleanly, swaps screen behind curtain, then lifts away.
 */
export function EditorialShutter({
  phase,
  tone = "crimson",
}: EditorialShutterProps) {
  const bgClass = tone === "cinema" ? "bg-[#090808]" : "bg-[#7A0811]";

  const transform =
    phase === "ready"
      ? "translate3d(0, 102%, 0)"
      : phase === "closing"
        ? "translate3d(0, 0%, 0)"
        : "translate3d(0, -102%, 0)";

  const transition =
    phase === "ready"
      ? "none"
      : phase === "closing"
        ? "transform 240ms cubic-bezier(0.76, 0, 0.24, 1)"
        : "transform 380ms cubic-bezier(0.76, 0, 0.24, 1)";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      <div
        className={`h-full w-full ${bgClass} border-t border-b border-[#F5F2EB]/20 will-change-transform`}
        style={{ transform, transition }}
      >
        <div className="flex h-full w-full items-center justify-center">
          <div className="h-[1px] w-28 bg-[#F5F2EB]/25" />
        </div>
      </div>
    </div>
  );
}
