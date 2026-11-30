import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import type { Facilitator, Profile } from "@/lib/types";
import { YearbookDocument, type PdfImages } from "./yearbook-document";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
const BRAND_DIR = path.join(process.cwd(), "public/brand");

let fontsRegistered = false;

function registerFonts() {
  if (fontsRegistered) return;
  const f = (name: string) => path.join(FONT_DIR, name);
  Font.register({
    family: "Serif",
    fonts: [
      { src: f("InstrumentSerif-400.ttf") },
      { src: f("InstrumentSerif-400-italic.ttf"), fontStyle: "italic" },
    ],
  });
  Font.register({
    family: "Sans",
    fonts: [
      { src: f("Geist-400.ttf"), fontWeight: 400 },
      { src: f("Geist-500.ttf"), fontWeight: 500 },
      { src: f("Geist-600.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "Mono", src: f("GeistMono-400.ttf") });
  // Keep words whole: no automatic hyphenation.
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

const PHOTO_W = 600; // px; printed at ~200pt wide, so ~3x for crisp output
const PHOTO_H = 750;

/** Downloads a Drive photo and normalises it to a 4:5 JPEG (react-pdf can't read WebP). */
async function loadPhoto(url: string | null): Promise<Buffer | null> {
  if (!url) return null;
  try {
    const res = await fetch(url.replace(/=w\d+$/, `=w${PHOTO_W * 2}`), { cache: "no-store" });
    if (!res.ok) return null;
    const input = Buffer.from(await res.arrayBuffer());
    return await sharp(input)
      .rotate()
      .flatten({ background: "#ffffff" }) // transparent PNGs would otherwise turn black
      .resize(PHOTO_W, PHOTO_H, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch (err) {
    console.warn("PDF: could not load photo", url, err);
    return null;
  }
}

/** Runs async jobs with a small concurrency limit so Drive isn't flooded. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

async function loadBrand(file: string, width: number) {
  const buf = await readFile(path.join(BRAND_DIR, file));
  return sharp(buf).resize({ width }).png().toBuffer();
}

export async function renderYearbookPdf(profiles: Profile[], facilitators: Facilitator[]): Promise<Buffer> {
  registerFonts();

  const people = [...facilitators.map((f) => ({ id: `f:${f.id}`, url: f.photoUrl })), ...profiles.map((p) => ({ id: p.id, url: p.photoUrl }))];
  const [photos, logoOnDark, logoOnLight, mark] = await Promise.all([
    mapLimit(people, 6, (p) => loadPhoto(p.url)),
    loadBrand("logo-light-text.png", 1200),
    loadBrand("logo-dark-text.png", 1200),
    loadBrand("mark.png", 600),
  ]);

  const images: PdfImages = { photos: new Map(), logoOnDark, logoOnLight, mark };
  people.forEach((p, i) => {
    const photo = photos[i];
    if (photo) images.photos.set(p.id, photo);
  });

  return renderToBuffer(<YearbookDocument profiles={profiles} facilitators={facilitators} images={images} />);
}
