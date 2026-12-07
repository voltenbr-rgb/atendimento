"use client";
/**
 * Saída de documentos (impressão e PDF em lote) e modal de pré-visualização fiel.
 *
 * - Impressão: renderiza as folhas em .print-root e chama window.print()
 *   (CSS @page garante A4, margens e paisagem para a placa).
 * - PDF: renderiza fora da tela, captura cada folha com html2canvas-pro e monta o PDF com jsPDF.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Btn, Field, Icon, Input, Modal, Select, Textarea } from "@/components/ui";
import { DocumentSheet, EdicaoFolhaProvider, useModeloDoc, type EdicaoFolha, type Empresa } from "@/components/documents";
import { defDeModelo, type Modelo } from "@/lib/modelos";
import { DOCS, FIELD_MAP, type AtendimentoDados, type DocKey } from "@/lib/fields";

export type Job = { mode: "print" | "pdf"; keys: DocKey[]; id: number };

const MM = 3.7795275591; // px por mm

async function gerarPdf(root: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  const sheets = Array.from(root.querySelectorAll<HTMLElement>(".sheet"));
  let pdf: InstanceType<typeof jsPDF> | null = null;
  for (const el of sheets) {
    const land = el.classList.contains("landscape");
    const pw = land ? 297 : 210;
    const ph = land ? 210 : 297;
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false });
    const slicePx = Math.round((ph * canvas.width) / pw);
    const pages = land ? 1 : Math.max(1, Math.ceil(canvas.height / slicePx - 0.03));
    for (let p = 0; p < pages; p++) {
      if (!pdf) pdf = new jsPDF({ orientation: land ? "l" : "p", unit: "mm", format: "a4" });
      else pdf.addPage("a4", land ? "l" : "p");
      const h = Math.min(slicePx, canvas.height - p * slicePx);
      const part = document.createElement("canvas");
      part.width = canvas.width;
      part.height = h;
      part.getContext("2d")!.drawImage(canvas, 0, p * slicePx, canvas.width, h, 0, 0, canvas.width, h);
      pdf.addImage(part.toDataURL("image/jpeg", 0.93), "JPEG", 0, 0, pw, (h * pw) / canvas.width);
    }
  }
  pdf?.save(filename);
}

/** Monta as folhas em um portal e dispara impressão ou geração de PDF. */
export function DocOutput({
  job,
  dados,
  empresa,
  numero,
  filename,
  onDone,
  onError,
}: {
  job: Job | null;
  dados: AtendimentoDados;
  empresa: Empresa;
  numero?: number;
  filename: string;
  onDone: () => void;
  onError: (m: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!job) return;
    let cancel = false;
    (async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await document.fonts?.ready;
      const imgs = Array.from(ref.current?.querySelectorAll("img") ?? []);
      await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = () => r(null); }))));
      if (cancel || !ref.current) return;
      try {
        if (job.mode === "print") window.print();
        else await gerarPdf(ref.current, filename);
      } catch (e) {
        onError((e as Error).message || "Falha ao gerar o documento");
      } finally {
        onDone();
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  if (!job) return null;
  return createPortal(
    <div ref={ref} className={job.mode === "print" ? "print-root" : "export-root"}>
      {job.keys.map((k) => (
        <DocumentSheet key={k} doc={k} dados={dados} empresa={empresa} numero={numero} />
      ))}
    </div>,
    document.body,
  );
}

/** Seletor das 3 variações da Nota de Falecimento. */
export const VARIANTES_NOTA = [
  ["1", "Tradicional", "Moldura clássica e texto formal"],
  ["2", "Moderna", "Minimalista, com blocos de horário"],
  ["3", "Homenagem", "Carinhosa, com frase e destaque"],
] as const;

export function SeletorNota({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {VARIANTES_NOTA.map(([k, t, d]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={`rounded-2xl border p-3 text-left transition ${valor === k ? "border-accent-strong bg-accent/30" : "border-line bg-soft/50 hover:bg-soft"}`}>
          <b className="block text-sm">Layout {k} — {t}</b>
          <span className="text-xs text-muted">{d}</span>
        </button>
      ))}
    </div>
  );
}

/** Folha A4 em miniatura, escalada para caber na largura disponível (atualiza em tempo real). */
export function FolhaPreview({
  doc,
  dados,
  empresa,
  numero,
  className = "",
  editavel,
  modelo,
}: {
  doc: DocKey;
  dados: AtendimentoDados;
  empresa: Empresa;
  numero?: number;
  className?: string;
  /** Quando informado, os campos da folha ficam clicáveis para preencher. */
  editavel?: EdicaoFolha;
  /** Modelo em edição (prévia antes de salvar). */
  modelo?: Modelo;
}) {
  const def = DOCS.find((d) => d.key === doc);
  const doContexto = useModeloDoc(doc);
  const m = modelo ?? doContexto;
  const boxRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [h, setH] = useState(1123);
  const wpx = ((m ? m.landscape : def?.landscape) ? 297 : 210) * MM;

  useLayoutEffect(() => {
    const calc = () => {
      if (boxRef.current) setScale(Math.min(1, (boxRef.current.clientWidth - 2) / wpx));
      if (sheetRef.current) setH(sheetRef.current.offsetHeight);
    };
    calc();
    const ro = new ResizeObserver(calc);
    if (boxRef.current) ro.observe(boxRef.current);
    if (sheetRef.current) ro.observe(sheetRef.current);
    return () => ro.disconnect();
  }, [doc, wpx]);

  return (
    <div ref={boxRef} className={`rounded-2xl bg-soft ${className}`}>
      <div style={{ width: wpx * scale, height: h * scale, margin: "0 auto", overflow: "hidden" }} className="shadow-lg">
        <div ref={sheetRef} style={{ width: wpx, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {editavel ? (
            <EdicaoFolhaProvider value={editavel}>
              <DocumentSheet doc={doc} dados={dados} empresa={empresa} numero={numero} modelo={modelo} />
            </EdicaoFolhaProvider>
          ) : (
            <DocumentSheet doc={doc} dados={dados} empresa={empresa} numero={numero} modelo={modelo} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Modal com pré-visualização fiel e ajustes pontuais do documento. */
export function DocModal({
  doc,
  dados,
  empresa,
  numero,
  onChange,
  onClose,
  onPrint,
  onPdf,
}: {
  doc: DocKey | null;
  dados: AtendimentoDados;
  empresa: Empresa;
  numero?: number;
  onChange: (d: AtendimentoDados) => void;
  onClose: () => void;
  onPrint: (k: DocKey) => void;
  onPdf: (k: DocKey) => void;
}) {
  const original = DOCS.find((d) => d.key === doc);
  const pers = useModeloDoc(doc);
  const def = pers ? defDeModelo(pers, original) : original;
  const land = !!def?.landscape;

  if (!doc || !def) return null;

  const ov = dados.overrides?.[doc] ?? {};
  const valor = (k: string) => ov[k] ?? dados.campos[k] ?? "";
  const setOv = (k: string, val: string) => onChange({ ...dados, overrides: { ...dados.overrides, [doc]: { ...ov, [k]: val } } });
  const resetOv = (k: string) => {
    const { [k]: _omit, ...rest } = ov;
    void _omit;
    onChange({ ...dados, overrides: { ...dados.overrides, [doc]: rest } });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={<span>{def.titulo} <span className="ml-2 text-xs font-normal text-muted">{land ? "A4 paisagem" : "A4 retrato"}</span></span>}
      footer={
        <>
          <Btn onClick={() => onPdf(doc)}><Icon name="download" className="h-4 w-4" /> Baixar PDF</Btn>
          <Btn variant="primary" onClick={() => onPrint(doc)}><Icon name="print" className="h-4 w-4" /> Imprimir</Btn>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 order-2 lg:order-1">
          {doc === "nota" && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-medium text-muted">Escolha o layout da nota</p>
              <SeletorNota valor={dados.campos.nota_variante || "1"} onChange={(v) => onChange({ ...dados, campos: { ...dados.campos, nota_variante: v } })} />
            </div>
          )}
          <FolhaPreview doc={doc} dados={dados} empresa={empresa} numero={numero} />
        </div>

        <aside className="order-1 space-y-3 lg:order-2">
          <div>
            <h3 className="text-sm font-semibold">Ajustes pontuais</h3>
            <p className="text-xs text-muted">Valem só para este documento; os dados-base não mudam.</p>
          </div>
          {def.fields.map((k) => {
            const f = FIELD_MAP[k];
            if (!f) return null;
            const alterado = ov[k] !== undefined && ov[k] !== "";
            const common = { value: valor(k), onChange: (e: { target: { value: string } }) => setOv(k, e.target.value) };
            return (
              <Field key={k} label={f.label + (alterado ? " • ajustado" : "")}>
                <div className="flex gap-1">
                  {f.type === "textarea" ? (
                    <Textarea rows={2} {...common} />
                  ) : f.type === "select" ? (
                    <Select {...common}>
                      <option value=""></option>
                      {f.options?.map((o) => <option key={o}>{o}</option>)}
                    </Select>
                  ) : (
                    <Input type={f.type === "tel" ? "text" : f.type ?? "text"} {...common} />
                  )}
                  {alterado && (
                    <button type="button" title="Restaurar valor original" onClick={() => resetOv(k)} className="grid h-10 w-10 flex-none place-items-center rounded-full bg-soft text-muted hover:text-ink">
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </Field>
            );
          })}
        </aside>
      </div>
    </Modal>
  );
}
