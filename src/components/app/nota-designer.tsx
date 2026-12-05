"use client";
/**
 * Personalização da Nota de Falecimento (e símbolo da Placa):
 * layout, fundo, enfeite, símbolo e foto do(a) falecido(a) com recorte em modal.
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { Btn, Icon, Modal, useToast } from "@/components/ui";
import { NOTA_ENFEITES, NOTA_FUNDOS, SIMBOLOS } from "@/components/documents";
import { VARIANTES_NOTA } from "@/components/docs-ui";
import { enviarImagem } from "@/lib/client";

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
          onClose={() => setCrop(null)}
          onPronto={(url) => {
            set("falecido_foto", url);
            setCrop(null);
          }}
        />
      )}
    </div>
  );
}

/** Modal de enquadramento: arrastar para posicionar e controle de zoom. Envia só o recorte final. */
function RecorteFoto({ file, redonda, onClose, onPronto }: { file: File; redonda: boolean; onClose: () => void; onPronto: (url: string) => void }) {
  const toast = useToast();
  const S = 280; // tamanho da área de recorte na tela (px)
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [enviando, setEnviando] = useState(false);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => setImg(i);
    i.onerror = () => {
      toast("Não foi possível abrir esta imagem", "erro");
      onClose();
    };
    i.src = url;
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const base = img ? Math.max(S / img.naturalWidth, S / img.naturalHeight) : 1;
  const dw = img ? img.naturalWidth * base * zoom : S;
  const dh = img ? img.naturalHeight * base * zoom : S;
  const limitar = (x: number, y: number) => ({ x: Math.min(0, Math.max(S - dw, x)), y: Math.min(0, Math.max(S - dh, y)) });

  // Centraliza ao abrir e mantém dentro da área ao mudar o zoom.
  useEffect(() => {
    if (!img) return;
    setPos((p) => (p.x === 0 && p.y === 0 && zoom === 1 ? { x: (S - dw) / 2, y: (S - dh) / 2 } : limitar(p.x, p.y)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, zoom]);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setPos(limitar(d.x + e.clientX - d.px, d.y + e.clientY - d.py));
  };
  const up = () => {
    drag.current = null;
  };

  async function confirmar() {
    if (!img) return;
    setEnviando(true);
    try {
      const O = 600;
      const f = O / S;
      const c = document.createElement("canvas");
      c.width = O;
      c.height = O;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, O, O);
      ctx.drawImage(img, pos.x * f, pos.y * f, dw * f, dh * f);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.9));
      if (!blob) throw new Error("Falha ao recortar a imagem");
      const url = await enviarImagem(new File([blob], "foto.jpg", { type: "image/jpeg" }), 600);
      toast("Foto aplicada na nota");
      onPronto(url);
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Enquadrar foto"
      footer={
        <>
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" loading={enviando} disabled={!img} onClick={confirmar}>
            <Icon name="check" className="h-4 w-4" /> Usar esta foto
          </Btn>
        </>
      }
    >
      <div className="grid justify-items-center gap-4">
        <div
          className="relative touch-none select-none overflow-hidden rounded-2xl bg-soft"
          style={{ width: S, height: S, cursor: "grab" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.src} alt="" draggable={false} style={{ position: "absolute", left: pos.x, top: pos.y, width: dw, height: dh, maxWidth: "none" }} />
          )}
          {/* Máscara mostrando a área que vai para a nota */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: redonda ? "50%" : 18,
              boxShadow: "0 0 0 9999px rgba(6,16,28,0.55)",
              outline: "2px solid rgba(255,255,255,0.9)",
            }}
          />
        </div>
        <label className="flex w-full max-w-[280px] items-center gap-3 text-xs text-muted">
          <span>Zoom</span>
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[var(--accent-strong)]" />
        </label>
        <p className="text-center text-xs text-muted">Arraste a foto para posicionar o rosto no centro.</p>
      </div>
    </Modal>
  );
}
