import { SoapNoteSchema } from "@/domain/soap";
import { aiErrorResponse, reviewNote } from "@/server/ai";
import { KnownSchema } from "@/server/known";

/** The single Review of the whole SOAP Note before Sign-off. */
const RequestSchema = KnownSchema.extend({ note: SoapNoteSchema });

export async function POST(request: Request) {
  const body = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send a SOAP Note to Review." }, { status: 400 });
  const { note, ...known } = body.data;
  try {
    return Response.json(await reviewNote(note, known));
  } catch (error) {
    return aiErrorResponse(error);
  }
}
