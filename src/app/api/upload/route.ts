import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";
import { requireStaff } from "@/lib/server/auth";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "media");

async function saveLocalImage(file: Blob) {
  const source = Buffer.from(await file.arrayBuffer());
  const optimized = await sharp(source)
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 85, effort: 4 })
    .toBuffer();
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const hash = crypto.createHash("sha1").update(optimized).digest("hex").slice(0, 16);
  const name = `${hash}.webp`;
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, name), optimized);
  return `/uploads/media/${name}`;
}

export async function POST(request: Request) {
  try {
    await requireStaff();
  } catch {
    return Response.json({ configured: true, error: "unauthorized" }, { status: 401 });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return Response.json({ configured: isCloudinaryConfigured, error: "no_file" }, { status: 400 });
    }
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      return Response.json({ configured: isCloudinaryConfigured, error: "unsupported_type" }, { status: 415 });
    }
    const limit = isVideo ? 100 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > limit) {
      return Response.json({ configured: isCloudinaryConfigured, error: "file_too_large" }, { status: 413 });
    }
    if (isVideo && !isCloudinaryConfigured) {
      return Response.json({ configured: false, error: "not_configured" }, { status: 503 });
    }
    if (!isCloudinaryConfigured) {
      const url = await saveLocalImage(file);
      return Response.json({ configured: true, local: true, url });
    }
    const url = await uploadToCloudinary(file, "digitalmart", isVideo ? "video" : "image");
    return Response.json({ configured: true, url });
  } catch (error) {
    return Response.json(
      { configured: isCloudinaryConfigured, error: error instanceof Error ? error.message : "upload_failed" },
      { status: 500 }
    );
  }
}
