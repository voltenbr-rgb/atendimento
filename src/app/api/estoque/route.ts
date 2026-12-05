import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { coroas, urnas } from "@/db/schema";
import { handle, num, requireLoja, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Estoque da unidade: urnas e coroas artificiais. */
export const GET = handle(async (req: Request) => {
  const ctx = await requireUser(req);
  const lojaId = num(new URL(req.url).searchParams.get("lojaId"));
  await requireLoja(ctx, lojaId);
  const u = await db.select().from(urnas).where(eq(urnas.lojaId, lojaId)).orderBy(asc(urnas.valor));
  const c = await db.select().from(coroas).where(eq(coroas.lojaId, lojaId)).orderBy(asc(coroas.valor));
  return Response.json({ urnas: u, coroas: c });
});
