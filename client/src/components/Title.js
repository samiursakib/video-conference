export default function Title({
  socketId,
  socketUsername,
  conference,
  transited,
}) {
  return (
    <header className="px-4 h-14 shrink-0 bg-lightblue flex items-center justify-between gap-3">
      <strong className="truncate">
        {transited ? conference : "Video conference"}
      </strong>
      <span className="flex items-center gap-2 text-sm text-slate-300 min-w-0">
        <span
          className={
            socketId
              ? "size-2 rounded-full bg-teal-300"
              : "size-2 rounded-full bg-amber-400"
          }
        />
        <span className="truncate">
          {socketId ? socketUsername || "Guest" : "Connecting…"}
        </span>
      </span>
    </header>
  );
}
