import { HttpError, checkMasterSenha, handle, readJson, requireMaster, setMasterSenha, signToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Login Master (senha padrão inicial: 1989). */
export const POST = handle(async (req: Request) => {
  const b = await readJson(req);
  if (!(await checkMasterSenha(String(b.senha ?? "")))) {
    await new Promise((r) => setTimeout(r, 500));
    throw new HttpError(401, "Senha Master incorreta.");
  }
  return Response.json({ token: signToken({ t: "master" }, 12 * 3600) });
});

/** Alterar a senha Master. */
export const PUT = handle(async (req: Request) => {
  requireMaster(req);
  const b = await readJson(req);
  if (!(await checkMasterSenha(String(b.atual ?? "")))) throw new HttpError(401, "Senha atual incorreta.");
  const nova = String(b.nova ?? "");
  if (nova.length < 4) throw new HttpError(400, "A nova senha deve ter ao menos 4 caracteres.");
  await setMasterSenha(nova);
  return Response.json({ ok: true });
});
