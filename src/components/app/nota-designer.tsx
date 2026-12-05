"use client";
/**
 * Personalização da Nota de Falecimento (e símbolo da Placa):
 * layout, fundo, enfeite, símbolo e foto do(a) falecido(a) com recorte em modal.
 */
import { useRef, useState, type ReactNode } from "react";
import { Btn, Icon, useToast } from "@/components/ui";
import { NOTA_ENFEITES, NOTA_FUNDOS, SIMBOLOS } from "@/components/documents";
import { VARIANTES_NOTA } from "@/components/docs-ui";
import { RecorteFoto } from "@/components/app/recorte-foto";

type Campos = Record<string, string>;

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs transition ${ativo ? "bg-nav font-semibold text-nav-ink" : "bg-soft text-ink hover:brightness-95"}`}
    >
      {children}
    </button>
  );
}

export function SimboloPicker({ campos, set }: { campos: Campos; set: (k: string, v: string) => void }) {
  const atual = campos.nota_simbolo || "auto";
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted">Símbolo</p>
      <div className="flex flex-wrap gap-1.5">
        {SIMBOLOS.map((s) => (
          <Chip key={s.k} ativo={atual === s.k} onClick={() => set("nota_simbolo", s.k)}>
            {s.g && <span className="mr-1">{s.g}</span>}
            {s.nome}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function NotaDesigner({ campos, set }: { campos: Campos; set: (k: string, v: string) => void }) {
  const toast = useToast();
  const [crop, setCrop] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const variante = campos.nota_variante || "1";
  const fundo = campos.nota_fundo || "branco";
  const enfeite = campos.nota_enfeite || "nenhum";
  const forma = campos.nota_foto_forma || "circulo";

  return (
    <div className="grid gap-4 rounded-3xl border border-line p-4">
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted">Layout</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {VARIANTES_NOTA.map(([k, t, d]) => (
            <button
              key={k}
              type="button"
              onClick={() => set("nota_variante", k)}
              className={`rounded-2xl border p-2.5 text-left transition ${variante === k ? "border-accent-strong bg-accent/30" : "border-line bg-soft/50 hover:bg-soft"}`}
            >
              <b className="block text-xs">{t}</b>
              <span className="text-[11px] text-muted">{d}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted">Fundo</p>
        <div className="flex flex-wrap gap-2">
          {NOTA_FUNDOS.map((f) => (
            <button key={f.k} type="button" onClick={() => set("nota_fundo", f.k)} title={f.nome} className="flex flex-col items-center gap-1">
              <span
                className={`block h-12 w-9 rounded-lg border shadow-sm transition ${fundo === f.k ? "border-accent-strong ring-2 ring-accent-strong ring-offset-2 ring-offset-card" : "border-line"}`}
                style={{ background: f.css }}
              />
              <span className="text-[10px] text-muted">{f.nome}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Enfeite</p>
          <div className="flex flex-wrap gap-1.5">
            {NOTA_ENFEITES.map((e) => (
              <Chip key={e.k} ativo={enfeite === e.k} onClick={() => set("nota_enfeite", e.k)}>{e.nome}</Chip>
            ))}
          </div>
        </div>
        <SimboloPicker campos={campos} set={set} />
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted">Foto do(a) falecido(a)</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={`grid h-20 w-20 flex-none place-items-center overflow-hidden border border-dashed border-line bg-soft/60 text-muted hover:bg-soft ${forma === "circulo" ? "rounded-full" : "rounded-2xl"}`}
          >
            {campos.falecido_foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={campos.falecido_foto} alt="" className="h-full w-full object-cover" />
            ) : (
              <Icon name="img" className="h-6 w-6" />
            )}
          </button>
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Btn size="sm" variant="primary" onClick={() => input.current?.click()}>
                <Icon name="img" className="h-3.5 w-3.5" /> {campos.falecido_foto ? "Trocar foto" : "Enviar foto"}
              </Btn>
              {campos.falecido_foto && (
                <Btn size="sm" variant="danger" onClick={() => set("falecido_foto", "")}>Remover</Btn>
              )}
            </div>
            <div className="flex gap-1.5">
              <Chip ativo={forma === "circulo"} onClick={() => set("nota_foto_forma", "circulo")}>Redonda</Chip>
              <Chip ativo={forma === "quadrado"} onClick={() => set("nota_foto_forma", "quadrado")}>Quadrada</Chip>
            </div>
          </div>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setCrop(f);
            e.target.value = "";
          }}
        />
      </div>

      {crop && (
        <RecorteFoto
          file={crop}
          redonda={forma === "circulo"}
          larguraFinal={600}
          onClose={() => setCrop(null)}
          onPronto={(url) => {
            set("falecido_foto", url);
            setCrop(null);
            toast("Foto aplicada na nota");
          }}
        />
      )}
    </div>
  );
}
