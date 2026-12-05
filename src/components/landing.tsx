"use client";
/** Partes interativas da landing: cadastro de teste grátis e acesso Master (rodapé). */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, tokens } from "@/lib/client";
import { Btn, Field, Icon, Input, Modal } from "@/components/ui";

export function SignupForm() {
  const router = useRouter();
  const [f, setF] = useState({ empresa: "", responsavel: "", telefone: "", email: "", senha: "" });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      const r = await api<{ token: string }>("/api/auth/register", { body: f });
      tokens.set(r.token);
      router.push("/app");
    } catch (err) {
      setErro((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-3 sm:grid-cols-2">
      <Field label="Nome da funerária" className="sm:col-span-2">
        <Input required value={f.empresa} onChange={set("empresa")} placeholder="Ex.: Funerária Paz e Luz" />
      </Field>
      <Field label="Seu nome (supervisor)">
        <Input required value={f.responsavel} onChange={set("responsavel")} placeholder="Nome completo" />
      </Field>
      <Field label="Telefone / WhatsApp (será seu login)">
        <Input required type="tel" value={f.telefone} onChange={set("telefone")} placeholder="(11) 99999-0000" />
      </Field>
      <Field label="E-mail (opcional)">
        <Input type="email" value={f.email} onChange={set("email")} placeholder="contato@empresa.com" />
      </Field>
      <Field label="Senha simples">
        <Input required type="password" minLength={4} value={f.senha} onChange={set("senha")} placeholder="Mínimo 4 caracteres" />
      </Field>
      {erro && <p className="rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{erro}</p>}
      <Btn type="submit" variant="dark" loading={loading} className="h-12 sm:col-span-2">
        Começar teste gratuito de 30 dias
      </Btn>
      <p className="text-xs text-muted sm:col-span-2">Sem cartão de crédito. Ao final do teste, o acesso é renovado manualmente pela nossa equipe.</p>
    </form>
  );
}

/** Gatilho discreto no rodapé que abre o modal de autenticação Master. */
export function MasterTrigger() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      const r = await api<{ token: string }>("/api/master/auth", { body: { senha } });
      tokens.set(r.token, true);
      router.push("/master");
    } catch (err) {
      setErro((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-muted/60 transition hover:text-muted" aria-label="Acesso administrativo">
        <Icon name="lock" className="h-3 w-3" /> Master
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Acesso Master" size="sm">
        <form onSubmit={entrar} className="grid gap-3">
          <p className="text-sm text-muted">Área exclusiva do administrador geral do sistema.</p>
          <Field label="Senha de acesso">
            <Input autoFocus type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••" />
          </Field>
          {erro && <p className="rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger">{erro}</p>}
          <Btn type="submit" variant="primary" loading={loading}>
            Entrar
          </Btn>
        </form>
      </Modal>
    </>
  );
}
