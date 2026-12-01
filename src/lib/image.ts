function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read this image"));
    image.src = src;
  });
}

/**
 * Uploads are stored in localStorage, so oversized photos are downscaled before
 * they are turned into data URLs. Animated GIFs and SVGs are kept as-is.
 */
export async function fileToDataUrl(file: File, maxDimension = 1920) {
  const raw = await readAsDataUrl(file);
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
    return raw;
  }

  try {
    const image = await loadImage(raw);
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    if (scale >= 1 && raw.length < 900_000) return raw;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return raw;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.88);
  } catch {
    return raw;
  }
}

/**
 * Preferred upload path: the image goes to Cloudinary through /api/upload and the
 * returned URL is shared by every visitor. Falls back to a local data URL when
 * Cloudinary is not configured or the request fails.
 */
export async function uploadImageFile(file: File, maxDimension = 1920) {
  const dataUrl = await fileToDataUrl(file, maxDimension);
  if (dataUrl.startsWith("data:") && dataUrl.length < 3_500_000) {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append("file", blob, file.name || "image");
      const response = await fetch("/api/upload", { method: "POST", body: form });
      if (response.ok) {
        const body = (await response.json()) as { url?: string };
        if (body.url) return body.url;
      }
    } catch {
      /* Cloudinary unavailable — keep the local data URL */
    }
  }
  return dataUrl;
}

/** Uploads an image or video to Cloudinary and returns the hosted URL. */
export async function uploadMediaFile(file: File) {
  if (!file.type.startsWith("video/")) {
    return uploadImageFile(file);
  }
  const form = new FormData();
  form.append("file", file, file.name || "video");
  let body: { url?: string; error?: string; configured?: boolean } = {};
  try {
    const response = await fetch("/api/upload", { method: "POST", body: form });
    body = (await response.json()) as typeof body;
    if (response.ok && body.url) return body.url;
  } catch {
    /* handled below */
  }
  throw new Error(
    body.error === "not_configured"
      ? "Video uploads need Cloudinary keys in .env.local — paste a video link instead."
      : "Video upload failed. Try a smaller clip or paste a video link."
  );
}
