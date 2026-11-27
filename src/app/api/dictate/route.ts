import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { SoapNoteSchema } from "@/domain/soap";
import { structureDictation } from "@/server/structureDictation";

const RequestSchema = z.object({
  note: SoapNoteSchema,
  dictation: z.string().trim().min(1).max(20000),
});

export async function POST(request: Request) {
  const body = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send a SOAP Note and a non-empty Dictation." }, { status: 400 });

  try {
    const result = await structureDictation(body.data.note, body.data.dictation);
    return Response.json(result);
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "Missing or invalid ANTHROPIC_API_KEY on the server." }, { status: 500 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Rate limited by the AI service. Try again in a moment." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      return Response.json({ error: `AI service error (${error.status ?? "network"}).` }, { status: 502 });
    }
    if (error instanceof Error && /credentials|api key|apiKey/i.test(error.message)) {
      return Response.json({ error: "Missing ANTHROPIC_API_KEY on the server." }, { status: 500 });
    }
    return Response.json({ error: error instanceof Error ? error.message : "Unknown error." }, { status: 500 });
  }
}
