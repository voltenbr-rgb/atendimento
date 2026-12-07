"use client";
/**
 * Modal de enquadramento de foto: arrastar para posicionar, zoom e formato (1:1, 9:16…).
 * Envia apenas o recorte final, já comprimido.
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Btn, Icon, Modal, useToast } from "@/components/ui";
import { enviarImagem } from "@/lib/client";

export type Formato = { k: string; nome: string; ratio: number };

export const FORMATO_QUADRADO: Formato = { k: "1:1", nome: "Quadrado 1:1", ratio: 1 };
export const FORMATO_VERTICAL: Formato = { k: "9:16", nome: "Vertical 9:16", ratio: 9 / 16 };

/** Tamanho da área de recorte, mantendo o formato e cabendo na altura da janela (com botões visíveis). */
function area(ratio: number, alturaJanela: number) {
  const maxH = Math.max(200, Math.min(400, alturaJanela - 330));
  const maxW = 280;
  return ratio >= 1 ? { W: maxW, H: Math.round(maxW / ratio) } : { W: Math.round(maxH * ratio), H: maxH };
}

export function RecorteFoto({
  file,
  formatos = [FORMATO_QUADRADO],
  redonda = false,
  larguraFinal = 720,
  titulo = "Enquadrar foto",
  onClose,
  onPronto,
}: {
  file: File;
  formatos?: Formato[];
  redonda?: boolean;
  larguraFinal?: number;
  titulo?: string;
  onClose: () => void;
  onPronto: (url: string, formato: Formato) => void;
}) {
  const toast = useToast();
  const [formato, setFormato] = useState<Formato>(formatos[0]);
  const [alturaJanela, setAlturaJanela] = useState(800);
  useEffect(() => {
    const f = () => setAlturaJanela(window.innerHeight);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const { W, H } = area(formato.ratio, alturaJanela);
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

  const base = img ? Math.max(W / img.naturalWidth, H / img.naturalHeight) : 1;
  const dw = img ? img.naturalWidth * base * zoom : W;
  const dh = img ? img.naturalHeight * base * zoom : H;
  const limitar = (x: number, y: number) => ({ x: Math.min(0, Math.max(W - dw, x)), y: Math.min(0, Math.max(H - dh, y)) });

  // Centraliza ao abrir / trocar de formato; mantém dentro da área ao mudar o zoom.
  useEffect(() => {
    if (img) setPos({ x: (W - dw) / 2, y: (H - dh) / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, formato.k, W, H]);
  useEffect(() => {
    setPos((p) => limitar(p.x, p.y));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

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
      const f = larguraFinal / W;
      const c = document.createElement("canvas");
      c.width = Math.round(W * f);
      c.height = Math.round(H * f);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, pos.x * f, pos.y * f, dw * f, dh * f);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.9));
      if (!blob) throw new Error("Falha ao recortar a imagem");
      const url = await enviarImagem(new File([blob], "foto.jpg", { type: "image/jpeg" }), larguraFinal);
      onPronto(url, formato);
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
      title={titulo}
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
        {formatos.length > 1 && (
          <div className="flex gap-1 rounded-full bg-soft p-1 text-xs">
            {formatos.map((fm) => (
              <button
                key={fm.k}
                type="button"
                onClick={() => {
                  setFormato(fm);
                  setZoom(1);
                }}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 ${formato.k === fm.k ? "bg-nav font-semibold text-nav-ink" : "text-muted"}`}
              >
                <span className="inline-block border-[1.5px] border-current" style={{ width: 14 * Math.min(1, fm.ratio), height: 14 / Math.max(1, fm.ratio), borderRadius: 2 }} />
                {fm.nome}
              </button>
            ))}
          </div>
        )}
        <div
          className="relative touch-none select-none overflow-hidden rounded-2xl bg-soft"
          style={{ width: W, height: H, cursor: "grab" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.src} alt="" draggable={false} style={{ position: "absolute", left: pos.x, top: pos.y, width: dw, height: dh, maxWidth: "none" }} />
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{ borderRadius: redonda ? "50%" : 16, boxShadow: "0 0 0 9999px rgba(6,16,28,0.55)", outline: "2px solid rgba(255,255,255,0.9)" }}
          />
        </div>
        <label className="flex w-full max-w-[280px] items-center gap-3 text-xs text-muted">
          <span>Zoom</span>
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[var(--accent-strong)]" />
        </label>
        <p className="text-center text-xs text-muted">Arraste a foto para posicionar dentro da moldura.</p>
      </div>
    </Modal>
  );
}
