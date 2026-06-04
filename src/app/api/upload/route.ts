import { NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";
import {
  ALLOWED_IMAGE_TYPES,
  DEFAULT_MAX_IMAGE_MB,
} from "@/lib/upload";

export const runtime = "nodejs";

const MAX_BYTES = DEFAULT_MAX_IMAGE_MB * 1024 * 1024;

export async function GET() {
  return NextResponse.json({ status: "ok", route: "/api/upload" });
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      return NextResponse.json(
        { error: "Invalid image format. Use JPEG, PNG, WebP, GIF, or AVIF." },
        { status: 400 },
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `File too large (max ${DEFAULT_MAX_IMAGE_MB}MB).` },
        { status: 400 },
      );
    }

    const rawName = String(form.get("filename") ?? file.name ?? "upload");
    const filename = rawName.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    const key = `${Date.now()}_${filename}`;

    const arrayBuffer = await file.arrayBuffer();
    const store = getStore("uploads");
    await store.set(key, arrayBuffer, {
      metadata: { contentType: file.type },
    });

    const url = `/api/images/${key}`;
    return NextResponse.json({ url, key });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
