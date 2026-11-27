import { z } from "zod";
import { SoapNoteSchema } from "@/domain/soap";
import { aiErrorResponse, structureNarration } from "@/server/ai";
import { KnownSchema } from "@/server/known";

/** Structures a Patient Narration (and any Follow-up answers) into the Subjective section. */
const RequestSchema = KnownSchema.extend({
  current: z.object({ patient: SoapNoteSchema.shape.patient, subjective: SoapNoteSchema.shape.subjective }),
  transcript: z.array(z.string().trim().min(1).max(20000)).min(1).max(2),
  askFollowUps: z.boolean(),
});

export async function POST(request: Request) {
  const body = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send what the Patient said." }, { status: 400 });
  const { current, transcript, askFollowUps, ...known } = body.data;
  try {
    return Response.json(await structureNarration(current, transcript, askFollowUps, known));
  } catch (error) {
    return aiErrorResponse(error);
  }
}
