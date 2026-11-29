import Image from "next/image";

const RATIO = 5938 / 1228;

/**
 * 10Alytics AI School wordmark.
 * "auto" swaps to the white-text version in dark mode; "onDark" always uses it.
 */
export function Logo({ height = 30, variant = "auto" }: { height?: number; variant?: "auto" | "onDark" }) {
  const width = Math.round(height * RATIO);
  const alt = "10Alytics AI School";

  if (variant === "onDark") {
    return <Image src="/brand/logo-light-text.png" alt={alt} width={width} height={height} priority />;
  }

  return (
    <>
      <Image src="/brand/logo-dark-text.png" alt={alt} width={width} height={height} priority className="dark:hidden" />
      <Image
        src="/brand/logo-light-text.png"
        alt={alt}
        width={width}
        height={height}
        priority
        className="hidden dark:block"
      />
    </>
  );
}

export function Mark({ size = 28 }: { size?: number }) {
  return <Image src="/brand/mark.png" alt="" width={Math.round(size * (2477 / 1192))} height={size} />;
}
