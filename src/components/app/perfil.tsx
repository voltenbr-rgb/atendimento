"use client";
/** Perfil / configurações da unidade: logo e dados institucionais usados nos documentos. */
import { useState } from "react";
import { Btn, Card, Field, Input, Textarea, useToast } from "@/components/ui";
import { FotoUpload } from "@/components/app/foto-upload";
import type { ViewProps } from "@/components/app/types";
import { api } from "@/lib/client";

export function PerfilView({ loja, refreshMe }: ViewProps) {
  const toast = useToast();
  const [f, setF] = useState({
    nomeFantasia: loja.nomeFantasia,
    razaoSocial: loja.razaoSocial,
    cnpj: loja.cnpj,
    telefone: loja.telefone,
    whatsapp: loja.whatsapp,
    endereco: loja.endereco,
    cidade: loja.cidade,
    logoUrl: loja.logoUrl,
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function salvar() {
    setSaving(true);
    try {
      await api(`/api/lojas/${loja.id}`, { method: "PATCH", body: f });
      await refreshMe();
      toast("Perfil salvo — documentos já usam os novos dados");
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="anim-in grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <h1 className="text-xl font-semibold">Perfil da unidade</h1>
        <p className="mb-5 text-sm text-muted">Estes dados aparecem automaticamente no cabeçalho de todos os documentos.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FotoUpload label="Logo / foto da empresa" value={f.logoUrl} onChange={(u) => setF((s) => ({ ...s, logoUrl: u }))} maxW={600} round />
          </div>
          <Field label="Nome fantasia"><Input value={f.nomeFantasia} onChange={set("nomeFantasia")} /></Field>
          <Field label="Razão social"><Input value={f.razaoSocial} onChange={set("razaoSocial")} /></Field>
          <Field label="CNPJ"><Input value={f.cnpj} onChange={set("cnpj")} placeholder="00.000.000/0000-00" /></Field>
          <Field label="Telefone"><Input type="tel" value={f.telefone} onChange={set("telefone")} /></Field>
          <Field label="WhatsApp"><Input type="tel" value={f.whatsapp} onChange={set("whatsapp")} /></Field>
          <Field label="Cidade / UF"><Input value={f.cidade} onChange={set("cidade")} /></Field>
          <Field label="Endereço" className="sm:col-span-2"><Textarea rows={2} value={f.endereco} onChange={set("endereco")} /></Field>
        </div>
        <Btn className="mt-5" variant="dark" loading={saving} onClick={salvar}>Salvar perfil</Btn>
      </Card>

      {/* Pré-visualização do cabeçalho */}
      <Card className="h-fit">
        <p className="mb-3 text-sm font-semibold">Cabeçalho dos documentos</p>
        <div className="rounded-2xl bg-white p-4 text-[#111]">
          <div className="flex items-center gap-3 border-b-2 border-[#1b3a5c] pb-3">
            {f.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.logoUrl} alt="" className="h-14 w-14 rounded object-contain" />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-lg bg-[#e5f0fb] text-xl font-bold text-[#1b3a5c]">{(f.nomeFantasia || "?").slice(0, 1).toUpperCase()}</div>
            )}
            <div className="min-w-0 text-xs leading-snug">
              <b className="block text-base text-[#1b3a5c]">{f.nomeFantasia || "Nome fantasia"}</b>
              {f.razaoSocial && <span className="block text-[#555]">{f.razaoSocial}</span>}
              <span className="block text-[#555]">{[f.cnpj && `CNPJ ${f.cnpj}`, f.telefone].filter(Boolean).join(" • ")}</span>
              <span className="block text-[#555]">{[f.endereco, f.cidade].filter(Boolean).join(" — ")}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
