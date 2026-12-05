"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Btn, Field, Input, Marca, ThemeToggle } from "@/components/ui";
import { api, tokens } from "@/lib/client";

/** Login da equipe: Nome ou Telefone + Senha. */
export default function Entrar() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      const r = await api<{ token: string }>("/api/auth/login", { body: { login, senha } });
      tokens.set(r.token);
      router.push("/app");
    } catch (err) {
      setErro((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center gap-4 px-4">
      <div className="flex items-center justify-between rounded-full bg-nav px-4 py-2 text-nav-ink">
        <Marca />
        <ThemeToggle />
      </div>
      <form onSubmit={enviar} className="grid gap-4 rounded-[32px] bg-card p-7">
        <div>
          <h1 className="text-2xl font-semibold">Entrar</h1>
          <p className="mt-1 text-sm text-muted">Use seu nome ou telefone e a sua senha.</p>
        </div>
        <Field label="Nome ou telefone">
          <Input autoFocus required value={login} onChange={(e) => setLogin(e.target.value)} placeholder="Ex.: Maria ou (11) 99999-0000" />
        </Field>
        <Field label="Senha">
          <Input required type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Field>
        {erro && <p className="rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger">{erro}</p>}
        <Btn type="submit" variant="dark" loading={loading} className="h-12">
          Entrar
        </Btn>
        <p className="text-center text-sm text-muted">
          Ainda não tem conta?{" "}
          <Link href="/#teste" className="font-medium text-accent-strong">
            Teste grátis por 30 dias
          </Link>
        </p>
      </form>
    </main>
  );
}
