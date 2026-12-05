"use client";
/** Área do Supervisor: gestão de usuários (por unidade/função) e de unidades. */
import { useCallback, useEffect, useState } from "react";
import { Badge, Btn, Card, Field, Icon, Input, Modal, Select, Spinner, Switch, useToast } from "@/components/ui";
import type { Me } from "@/components/app/types";
import { api, fmtTel } from "@/lib/client";

type U = {
  id: number;
  nome: string;
  telefone: string;
  role: "supervisor" | "atendente";
  lojaIds: number[];
  permissoes: { estoque: boolean; pagina: boolean; perfil: boolean };
  ativo: boolean;
};

export function EquipeView({ me, refreshMe }: { me: Me; refreshMe: () => Promise<void> }) {
  const toast = useToast();
  const [lista, setLista] = useState<U[] | null>(null);
  const [edit, setEdit] = useState<Partial<U> | null>(null);
  const [novaLoja, setNovaLoja] = useState("");
  const [criando, setCriando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setLista((await api<{ usuarios: U[] }>("/api/usuarios")).usuarios);
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }, [toast]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  async function criarLoja() {
    if (!novaLoja.trim()) return;
    setCriando(true);
    try {
      await api("/api/lojas", { body: { nome: novaLoja } });
      setNovaLoja("");
      await refreshMe();
      toast("Unidade criada");
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setCriando(false);
    }
  }

  async function alternar(u: U) {
    try {
      await api("/api/usuarios", { method: "PATCH", body: { id: u.id, ativo: !u.ativo } });
      carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }
  async function excluir(u: U) {
    if (!confirm(`Excluir o usuário ${u.nome}?`)) return;
    try {
      await api(`/api/usuarios?id=${u.id}`, { method: "DELETE" });
      toast("Usuário excluído");
      carregar();
    } catch (e) {
      toast((e as Error).message, "erro");
    }
  }

  const nomeLoja = (id: number) => me.lojas.find((l) => l.id === id)?.nomeFantasia || me.lojas.find((l) => l.id === id)?.nome || "—";

  return (
    <div className="anim-in grid gap-4 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Equipe</h1>
            <p className="text-sm text-muted">Usuários autorizados. Login por nome ou telefone + senha.</p>
          </div>
          <Btn variant="primary" onClick={() => setEdit({ role: "atendente", lojaIds: me.lojas.map((l) => l.id), permissoes: { estoque: true, pagina: false, perfil: false }, ativo: true })}>
            <Icon name="plus" className="h-4 w-4" /> Novo usuário
          </Btn>
        </div>
        {!lista ? (
          <div className="grid place-items-center py-14 text-muted"><Spinner className="h-6 w-6" /></div>
        ) : (
          <ul className="mt-5 grid gap-2.5">
            {lista.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-bg/60 p-3">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-accent font-bold text-accent-ink">{u.nome.slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-sm">{u.nome}</b>
                    <Badge tone={u.role === "supervisor" ? "ok" : "soft"}>{u.role === "supervisor" ? "Supervisor" : "Atendente"}</Badge>
                    {!u.ativo && <Badge tone="danger">Inativo</Badge>}
                  </div>
                  <p className="truncate text-xs text-muted">
                    {fmtTel(u.telefone)} · {u.role === "supervisor" ? "Todas as unidades" : u.lojaIds.map(nomeLoja).join(", ") || "Sem unidade"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEdit(u)} className="grid h-9 w-9 place-items-center rounded-full bg-soft text-muted hover:text-ink" title="Editar"><Icon name="edit" className="h-4 w-4" /></button>
                  {u.id !== me.usuario.id && (
                    <>
                      <button onClick={() => alternar(u)} className="h-9 rounded-full bg-soft px-3 text-xs text-muted hover:text-ink">{u.ativo ? "Desativar" : "Ativar"}</button>
                      <button onClick={() => excluir(u)} className="grid h-9 w-9 place-items-center rounded-full bg-soft text-muted hover:text-danger" title="Excluir"><Icon name="trash" className="h-4 w-4" /></button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="h-fit">
        <h2 className="font-semibold">Unidades</h2>
        <p className="mb-3 text-xs text-muted">{me.lojas.length} de {me.funeraria.maxLojas} unidade(s) permitidas pelo seu plano.</p>
        <ul className="grid gap-2">
          {me.lojas.map((l) => (
            <li key={l.id} className="flex items-center gap-2 rounded-2xl bg-bg/60 px-3 py-2 text-sm"><Icon name="building" className="h-4 w-4 text-muted" /> {l.nomeFantasia || l.nome}</li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Input placeholder="Nome da nova unidade" value={novaLoja} onChange={(e) => setNovaLoja(e.target.value)} disabled={me.lojas.length >= me.funeraria.maxLojas} />
          <Btn variant="dark" loading={criando} onClick={criarLoja} disabled={me.lojas.length >= me.funeraria.maxLojas}>Criar</Btn>
        </div>
        {me.lojas.length >= me.funeraria.maxLojas && <p className="mt-2 text-xs text-muted">Limite atingido. Solicite ao administrador a ampliação.</p>}
      </Card>

      {edit && <UsuarioModal u={edit} me={me} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); carregar(); }} />}
    </div>
  );
}

function UsuarioModal({ u, me, onClose, onSaved }: { u: Partial<U>; me: Me; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({
    nome: u.nome ?? "",
    telefone: u.telefone ?? "",
    senha: "",
    role: u.role ?? "atendente",
    lojaIds: u.lojaIds ?? [],
    permissoes: u.permissoes ?? { estoque: true, pagina: false, perfil: false },
  });
  const [saving, setSaving] = useState(false);

  async function salvar() {
    setSaving(true);
    try {
      if (u.id) await api("/api/usuarios", { method: "PATCH", body: { id: u.id, ...f, senha: f.senha || undefined } });
      else await api("/api/usuarios", { body: f });
      toast("Usuário salvo");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "erro");
      setSaving(false);
    }
  }
  const toggleLoja = (id: number) => setF((s) => ({ ...s, lojaIds: s.lojaIds.includes(id) ? s.lojaIds.filter((x) => x !== id) : [...s.lojaIds, id] }));

  return (
    <Modal open onClose={onClose} title={u.id ? "Editar usuário" : "Novo usuário"} footer={<><Btn onClick={onClose}>Cancelar</Btn><Btn variant="primary" loading={saving} onClick={salvar}>Salvar</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nome"><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
        <Field label="Telefone (login)"><Input type="tel" value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} /></Field>
        <Field label={u.id ? "Nova senha (deixe vazio para manter)" : "Senha"}><Input type="text" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} /></Field>
        <Field label="Função">
          <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as U["role"] })} disabled={u.id === me.usuario.id}>
            <option value="atendente">Atendente</option>
            <option value="supervisor">Supervisor (acesso total)</option>
          </Select>
        </Field>
        {f.role === "atendente" && (
          <>
            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-medium text-muted">Unidades liberadas</p>
              <div className="flex flex-wrap gap-2">
                {me.lojas.map((l) => (
                  <button key={l.id} type="button" onClick={() => toggleLoja(l.id)} className={`rounded-full px-4 py-2 text-sm ${f.lojaIds.includes(l.id) ? "bg-accent font-semibold text-accent-ink" : "bg-soft text-muted"}`}>
                    {l.nomeFantasia || l.nome}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <p className="text-xs font-medium text-muted">Permissões (atendimentos sempre liberados)</p>
              <Switch checked={f.permissoes.estoque} onChange={(v) => setF({ ...f, permissoes: { ...f.permissoes, estoque: v } })} label="Editar estoque (urnas e coroas)" />
              <Switch checked={f.permissoes.pagina} onChange={(v) => setF({ ...f, permissoes: { ...f.permissoes, pagina: v } })} label="Editar página pública" />
              <Switch checked={f.permissoes.perfil} onChange={(v) => setF({ ...f, permissoes: { ...f.permissoes, perfil: v } })} label="Editar perfil da unidade" />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
