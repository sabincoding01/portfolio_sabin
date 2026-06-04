import { NextResponse } from "next/server";
import { addComment, getComments } from "@/lib/blog-engagement";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = sanitizeText(searchParams.get("slug") ?? "", 120);
  if (!slug) {
    return NextResponse.json({ error: "Slug required" }, { status: 400 });
  }

  const comments = await getComments(slug);
  return NextResponse.json({ comments });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const limit = rateLimit(`blog-comment:${ip}`, 10, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const slug = sanitizeText(body.slug ?? "", 120);
    const name = sanitizeText(body.name ?? "", 80);
    const message = sanitizeText(body.message ?? "", 1000);

    if (!slug || !name || !message) {
      return NextResponse.json(
        { error: "Slug, name, and message are required" },
        { status: 400 },
      );
    }

    if (message.length < 3) {
      return NextResponse.json(
        { error: "Message is too short" },
        { status: 400 },
      );
    }

    const comment = await addComment(slug, name, message);
    return NextResponse.json({ comment });
  } catch {
    return NextResponse.json({ error: "Failed to add comment" }, { status: 500 });
  }
}
