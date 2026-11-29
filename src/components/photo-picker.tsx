"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

const OUTPUT_WIDTH = 1080; // 4:5 portrait → 1080 × 1350
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("load_failed"));
    img.src = src;
  });
}

/** Crops the selected area to a 4:5 JPEG data URL (≈200–500 KB). */
async function cropToJpeg(src: string, area: Area) {
  const img = await loadImage(src);
  const width = Math.min(OUTPUT_WIDTH, Math.round(area.width));
  const height = Math.round((width * 5) / 4);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no_canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export function PhotoPicker({
  hasPhoto,
  onChange,
  error,
}: {
  hasPhoto: boolean;
  onChange: (dataUrl: string) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => () => {
    if (source) URL.revokeObjectURL(source);
  }, [source]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setLocalError("Please choose an image file.");
    if (file.size > MAX_INPUT_BYTES) return setLocalError("That image is over 20 MB. Please choose a smaller one.");
    setLocalError(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setSource(URL.createObjectURL(file));
  };

  const onCropComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  const confirm = async () => {
    if (!source || !area) return;
    setBusy(true);
    try {
      onChange(await cropToJpeg(source, area));
      setSource(null);
    } catch {
      setLocalError("We couldn't read that photo. Try a JPG or PNG (iPhone HEIC photos may not work in every browser).");
      setSource(null);
    } finally {
      setBusy(false);
    }
  };

  const message = localError ?? error;

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={onFile} tabIndex={-1} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`flex w-full items-center gap-5 rounded-2xl border border-dashed p-5 text-left transition hover:border-violet/60 hover:bg-card ${
          message ? "border-red-400" : "border-line"
        }`}
      >
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-2xl text-white">
          ＋
        </span>
        <span>
          <span className="block font-medium text-ink">{hasPhoto ? "Change your photo" : "Upload your photo"}</span>
          <span className="mt-0.5 block text-sm text-muted">
            A clear, well-lit portrait works best. You’ll crop it to 4:5 next.
          </span>
        </span>
      </button>
      {message && <p className="mt-2 text-sm text-red-500">{message}</p>}

      {source && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Crop your photo">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-line">
            <div className="relative h-[26rem] bg-black sm:h-[30rem]">
              <Cropper
                image={source}
                crop={crop}
                zoom={zoom}
                aspect={4 / 5}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="space-y-5 p-6">
              <label className="block">
                <span className="kicker text-muted">Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-2 w-full accent-[#9b55f5]"
                />
              </label>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSource(null)}
                  className="rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={busy || !area}
                  className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper disabled:opacity-50"
                >
                  {busy ? "Cropping…" : "Use this photo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
