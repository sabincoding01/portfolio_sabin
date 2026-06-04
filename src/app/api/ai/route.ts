import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/sanitize";

type AiAction = "title" | "content" | "improve" | "seo";

const PROMPTS: Record<AiAction, (ctx: Record<string, unknown>) => string> = {
  title: (ctx) =>
    `Suggest 3 catchy blog post titles (return only the best one, no numbering) about: ${ctx.topic ?? ctx.title ?? "web development"}. Categories: ${(ctx.categories as string[])?.join(", ") || "general"}.`,
  content: (ctx) =>
    `Write a blog post draft in Markdown (400-600 words) with headings. Topic: ${ctx.title || "web development"}. Excerpt hint: ${ctx.excerpt || ""}. Tags: ${(ctx.tags as string[])?.join(", ") || ""}. Use professional tone for Sabin Timalsina's portfolio.`,
  improve: (ctx) =>
    `Improve this blog Markdown for clarity, flow, and engagement. Keep the same structure where possible. Return only the improved Markdown:\n\n${ctx.content}`,
  seo: (ctx) =>
    `Write an SEO meta description (max 155 characters) for a blog post titled "${ctx.title}". Excerpt: ${ctx.excerpt || ""}. Return only the description text.`,
};

function fallback(action: AiAction, ctx: Record<string, unknown>): string {
  const title = String(ctx.title || "Web Development Insights");
  switch (action) {
    case "title":
      return `${title}: A Practical Guide`;
    case "content":
      return `# ${title}\n\nIn this article, we explore practical ideas for modern web development.\n\n## Key takeaways\n\n- Focus on user experience\n- Ship incrementally\n- Measure what matters\n\n## Conclusion\n\nGreat software comes from consistent learning and thoughtful execution.`;
    case "improve":
      return String(ctx.content || "");
    case "seo":
      return `Read ${title} — practical insights on development, design, and teaching from Sabin Timalsina.`;
    default:
      return "";
  }
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const limit = rateLimit(`ai:${ip}`, 15, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const action = body.action as AiAction;
    if (!action || !PROMPTS[action]) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const context = {
      title: sanitizeText(body.context?.title ?? "", 200),
      excerpt: sanitizeText(body.context?.excerpt ?? "", 500),
      content: sanitizeText(body.context?.content ?? "", 8000),
      categories: Array.isArray(body.context?.categories)
        ? body.context.categories.map((c: string) => sanitizeText(c, 50))
        : [],
      tags: Array.isArray(body.context?.tags)
        ? body.context.tags.map((t: string) => sanitizeText(t, 50))
        : [],
      topic: sanitizeText(body.context?.topic ?? "", 200),
    };

    if (action === "improve" && !context.content) {
      return NextResponse.json(
        { error: "Content is required to improve" },
        { status: 400 },
      );
    }

    const prompt = PROMPTS[action](context);

    if (process.env.OPENAI_API_KEY) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are a helpful writing assistant for a developer portfolio blog. Be concise and professional.",
            },
            { role: "user", content: prompt },
          ],
          max_tokens: action === "content" ? 1200 : 300,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const result = data.choices?.[0]?.message?.content?.trim();
        if (result) return NextResponse.json({ result });
      }
    }

    return NextResponse.json({ result: fallback(action, context) });
  } catch {
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}
