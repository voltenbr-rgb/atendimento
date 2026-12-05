import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { lojas } from "@/db/schema";
import { diasRestantes, handle, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Sessão atual: usuário, status da assinatura e unidades acessíveis. */
export const GET = handle(async (req: Request) => {
  const { usuario, funeraria, status } = await requireUser(req, { allowBlocked: true });
  const lista =
    usuario.role === "supervisor"
      ? await db.select().from(lojas).where(eq(lojas.funerariaId, funeraria.id)).orderBy(asc(lojas.id))
      : usuario.lojaIds.length
        ? await db.select().from(lojas).where(inArray(lojas.id, usuario.lojaIds)).orderBy(asc(lojas.id))
        : [];
  return Response.json({
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      telefone: usuario.telefone,
      role: usuario.role,
      permissoes: usuario.role === "supervisor" ? { estoque: true, pagina: true, perfil: true } : usuario.permissoes,
    },
    funeraria: {
      id: funeraria.id,
      nome: funeraria.nome,
      status,
      diasRestantes: diasRestantes(funeraria),
      maxLojas: funeraria.maxLojas,
    },
    lojas: lista,
  });
});
