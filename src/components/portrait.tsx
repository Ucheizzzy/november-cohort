import Image from "next/image";

const GRADIENTS = [
  "linear-gradient(140deg, #f73bf5, #9b55f5)",
  "linear-gradient(140deg, #9b55f5, #0a7cff)",
  "linear-gradient(140deg, #f73bf5, #0a7cff)",
  "linear-gradient(140deg, #6a5cff, #0a7cff)",
  "linear-gradient(140deg, #c44cf6, #5b6cff)",
];

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "✦";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function pick(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

/** A 4:5 portrait: the student's photo, or a monogram on a brand gradient. */
export function Portrait({
  src,
  name,
  seed,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw",
  priority = false,
  className = "",
}: {
  src: string | null;
  name: string;
  seed?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-paper-2 ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={`Portrait of ${name || "a classmate"}`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ backgroundImage: pick(seed ?? name) }}
          role="img"
          aria-label={`Monogram for ${name || "a classmate"}`}
        >
          <span className="font-serif text-[clamp(3rem,9vw,6.5rem)] leading-none text-white/95 italic">
            {initials(name)}
          </span>
        </div>
      )}
    </div>
  );
}
