"use client";
/** Upload de imagem com compressão automática no navegador (~800px, WebP/JPEG q≈0,75). */
import { useRef, useState } from "react";
import { Icon, Spinner, useToast } from "@/components/ui";
import { enviarImagem } from "@/lib/client";

export function FotoUpload({
  value,
  onChange,
  label = "Foto",
  maxW = 800,
  round = false,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  maxW?: number;
  round?: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  async function escolher(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Selecione um arquivo de imagem", "erro");
    setLoading(true);
    try {
      onChange(await enviarImagem(file, maxW));
      toast("Imagem comprimida e enviada");
    } catch (e) {
      toast((e as Error).message, "erro");
    } finally {
      setLoading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`relative grid h-24 w-24 flex-none place-items-center overflow-hidden border border-dashed border-line bg-soft/60 text-muted hover:bg-soft ${round ? "rounded-full" : "rounded-3xl"}`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <Icon name="img" className="h-7 w-7" />
        )}
        {loading && (
          <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
            <Spinner className="h-5 w-5" />
          </span>
        )}
      </button>
      <div className="text-xs text-muted">
        <p className="mb-1 text-sm font-medium text-ink">{label}</p>
        <p>Redimensionada e comprimida automaticamente antes do envio.</p>
        <div className="mt-2 flex gap-3">
          <button type="button" onClick={() => input.current?.click()} className="font-medium text-accent-strong">
            {value ? "Trocar" : "Escolher imagem"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className="text-danger">
              Remover
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => escolher(e.target.files?.[0])} />
    </div>
  );
}
