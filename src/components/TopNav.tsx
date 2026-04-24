import type { ContractInfo } from "@/lib/contract";

export default function TopNav({ info }: { info: ContractInfo }) {
  return (
    <header
      className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between bg-secondary px-4 shadow-md"
      role="banner"
    >
      <div className="flex items-center gap-3">
        <span className="text-lg font-semibold tracking-tight text-white">
          {info.title}
        </span>
        <span className="rounded border border-amber-400/40 px-1.5 py-0.5 text-xs text-amber-300">
          v{info.version}
        </span>
      </div>
      <div className="flex items-center gap-2" aria-label="Service status">
        <span
          className="h-2 w-2 rounded-full bg-success"
          aria-hidden="true"
        />
        <span className="text-xs text-stone-300">Ready</span>
      </div>
    </header>
  );
}
