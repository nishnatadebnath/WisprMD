import { z } from "zod";
import { SoapNoteSchema } from "@/domain/soap";
import { aiErrorResponse, placeLeftover } from "@/server/ai";
import { KnownSchema } from "@/server/known";

/** Places a Leftover: the part of a Dictation the local parser could not place. */
const RequestSchema = KnownSchema.extend({
  note: SoapNoteSchema,
  leftover: z.string().trim().min(1).max(20000),
});

export async function POST(request: Request) {
  const body = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send a SOAP Note and a non-empty Leftover." }, { status: 400 });
  const { note, leftover, ...known } = body.data;
  try {
    return Response.json(await placeLeftover(note, leftover, known));
  } catch (error) {
    return aiErrorResponse(error);
  }
}
