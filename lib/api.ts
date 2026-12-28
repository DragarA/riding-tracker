import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { monthQuerySchema } from "@/lib/schemas";
import { requireSession } from "@/lib/session";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** A conflict found only at commit reaches us as a raw driver error, not as P2034. */
const isWriteConflict = (error: unknown) =>
  (error as { cause?: { kind?: string } } | null)?.cause?.kind === "TransactionWriteConflict";

/**
 * Wraps a data route: requires a session, and reports sign-in, input and
 * server problems as different errors instead of one catch-all.
 */
export function route<Context = unknown>(
  handler: (request: Request, context: Context) => Promise<Response>
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      await requireSession();
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) return fail(error.status, error.message);
      if (error instanceof Error && error.message === "UNAUTHORIZED") {
        return fail(401, "Your session has ended. Sign in again.");
      }
      if (error instanceof ZodError) return fail(400, error.issues[0]?.message ?? "Check the values.");
      if (error instanceof SyntaxError) return fail(400, "The request could not be read.");

      const code = (error as { code?: string } | null)?.code;
      if (code === "P2025") return fail(404, "This entry no longer exists. Reload the page.");
      if (code === "P2034" || isWriteConflict(error)) return fail(409, "Someone else saved at the same time. Try again.");

      // Log the kind of failure only: messages can contain client data.
      console.error("API error", request.method, new URL(request.url).pathname, (error as Error)?.name, code ?? "");
      return fail(500, "The server could not complete this. Try again.");
    }
  };
}

export type IdContext = { params: Promise<{ id: string }> };

export function monthFrom(request: Request) {
  const { searchParams } = new URL(request.url);
  return monthQuerySchema.parse({ month: searchParams.get("month"), year: searchParams.get("year") });
}
