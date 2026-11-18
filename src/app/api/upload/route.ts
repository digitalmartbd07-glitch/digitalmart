import { isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isCloudinaryConfigured) {
    return Response.json({ configured: false, error: "not_configured" }, { status: 503 });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return Response.json({ configured: true, error: "no_file" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return Response.json({ configured: true, error: "not_an_image" }, { status: 400 });
    }
    const url = await uploadToCloudinary(file);
    return Response.json({ configured: true, url });
  } catch (error) {
    return Response.json(
      { configured: true, error: error instanceof Error ? error.message : "upload_failed" },
      { status: 500 }
    );
  }
}
