/**
 * Browser-side: shrink large photos before upload. Hosting limits request bodies (Vercel ≈ 4.5 MB),
 * and the server re-encodes to WebP at ≤ 2400 px anyway, so nothing visible is lost. EXIF (incl. GPS)
 * is dropped by the canvas and again on the server. Non-images (video, PDF) are passed through.
 */
export const UPLOAD_LIMIT_BYTES = 4 * 1024 * 1024;

async function shrink(file: File, maxEdge = 2400): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 1.2 * 1024 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // the server will validate it and explain any problem
  }
}

/** Returns a copy of the form data with every file under `field` shrunk, plus the total upload size. */
export async function shrinkFormImages(fd: FormData, field = "files"): Promise<{ fd: FormData; bytes: number }> {
  const out = new FormData();
  let bytes = 0;
  for (const [k, v] of fd.entries()) {
    if (k === field && v instanceof File && v.size > 0) {
      const f = await shrink(v);
      bytes += f.size;
      out.append(k, f);
    } else out.append(k, v);
  }
  return { fd: out, bytes };
}
