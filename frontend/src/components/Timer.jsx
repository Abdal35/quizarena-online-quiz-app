export function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function Timer({ secondsLeft }) {
  const urgent = secondsLeft <= 60;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold tabular-nums ${
        urgent
          ? "animate-pulse bg-red-500 text-white"
          : "bg-amber-400 text-slate-900"
      }`}
    >
      ⏱️ {formatTime(Math.max(0, secondsLeft))}
    </span>
  );
}
