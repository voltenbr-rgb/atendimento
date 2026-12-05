/**
 * Utilitários de cliente: chamadas à API, formatação e compressão de imagens.
 */

const TOKEN_KEY = "vg_token";
const MASTER_KEY = "vg_master_token";

export const tokens = {
  get: (master = false) => (typeof window === "undefined" ? null : localStorage.getItem(master ? MASTER_KEY : TOKEN_KEY)),
  set: (t: string, master = false) => localStorage.setItem(master ? MASTER_KEY : TOKEN_KEY, t),
  clear: (master = false) => localStorage.removeItem(master ? MASTER_KEY : TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** fetch JSON com token automático e erros padronizados. */
export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; master?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const t = tokens.get(opts.master);
  if (t) headers.Authorization = `Bearer ${t}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (json as { error?: string }).error ?? "Erro inesperado");
  return json as T;
}

/**
 * Redimensiona (largura máx. ~800px) e comprime a imagem no navegador (WebP/JPEG q≈0.75)
 * antes do envio; devolve apenas a URL de referência salva no servidor.
 */
export async function comprimirImagem(file: File, maxW = 800, qualidade = 0.75): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const escala = Math.min(1, maxW / bmp.width);
  const w = Math.round(bmp.width * escala);
  const h = Math.round(bmp.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const toBlob = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, qualidade));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
  if (!blob) throw new Error("Não foi possível comprimir a imagem.");
  return blob;
}

export async function enviarImagem(file: File, maxW = 800): Promise<string> {
  const blob = await comprimirImagem(file, maxW);
  const fd = new FormData();
  fd.append("file", new File([blob], "img", { type: blob.type }));
  const headers: Record<string, string> = {};
  const t = tokens.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch("/api/upload", { method: "POST", body: fd, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (json as { error?: string }).error ?? "Falha no envio da imagem");
  return (json as { url: string }).url;
}

/* ---------- Formatação ---------- */

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function comDesconto(valor: number, pct: number) {
  return Math.round(valor * (1 - (pct || 0) / 100) * 100) / 100;
}

/** 2025-03-09 → 09/03/2025 */
export function fmtData(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** 2025-03-09 → 9 de março de 2025 */
export function fmtExtenso(iso?: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

export function fmtHora(h?: string): string {
  if (!h) return "";
  const [hh, mm] = h.split(":");
  return mm === "00" ? `${Number(hh)}h` : `${Number(hh)}h${mm}`;
}

export function fmtTel(t: string): string {
  const d = t.replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return t;
}

/** Link wa.me com DDI 55 automático. */
export function waLink(telefone: string, texto: string): string {
  let d = telefone.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

export function tempoRelativo(iso: string | Date): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min atrás`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h atrás`;
  const d = Math.floor(h / 24);
  return d === 1 ? "ontem" : `${d} dias atrás`;
}
