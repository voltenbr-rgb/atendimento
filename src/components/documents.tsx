"use client";
/**
 * Documentos A4 — cada documento é uma "folha" (.sheet) em papel branco.
 * Todos usam o mesmo conjunto de dados (cascata) e aceitam ajustes pontuais via overrides.
 * Estilos de papel ficam em globals.css (.sheet, .doc-*), garantindo fidelidade tela/PDF/impressão.
 */
import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { DOCS, GRUPOS, parseMoney, resolver, totalItens, type AtendimentoDados, type DocKey, type FieldDef } from "@/lib/fields";
import { defDeModelo, type Bloco, type CampoExtra, type Modelo } from "@/lib/modelos";
import { brl, fmtData, fmtExtenso, fmtHora, fmtTel } from "@/lib/client";

export type Empresa = {
  nome: string;
  nomeFantasia: string;
  razaoSocial: string;
  cnpj: string;
  telefone: string;
  whatsapp: string;
  endereco: string;
  cidade: string;
  logoUrl: string;
};

type V = Record<string, string>;

/* ---------- Personalização da nota / placa ---------- */
export const NOTA_FUNDOS = [
  { k: "branco", nome: "Branco", css: "#ffffff" },
  { k: "sereno", nome: "Azul sereno", css: "linear-gradient(180deg, #e3eefa 0%, #ffffff 58%)" },
  { k: "ceu", nome: "Céu", css: "linear-gradient(180deg, #cfe3f6 0%, #eef5fc 45%, #ffffff 100%)" },
  { k: "areia", nome: "Areia", css: "linear-gradient(165deg, #f3eadb 0%, #fffdf8 70%)" },
  { k: "lavanda", nome: "Lavanda", css: "linear-gradient(180deg, #e9e4f5 0%, #fbfaff 65%)" },
  { k: "verde", nome: "Verde suave", css: "linear-gradient(180deg, #e2efe6 0%, #fbfdfb 65%)" },
  { k: "rosa", nome: "Rosa claro", css: "linear-gradient(180deg, #f7e6ea 0%, #fffafb 65%)" },
] as const;

export const NOTA_ENFEITES = [
  { k: "nenhum", nome: "Sem enfeite" },
  { k: "ramos", nome: "Ramos" },
  { k: "flores", nome: "Flores" },
  { k: "linhas", nome: "Linhas finas" },
] as const;

/** "auto" mantém o símbolo padrão de cada layout. */
export const SIMBOLOS = [
  { k: "auto", nome: "Padrão", g: "" },
  { k: "cruz", nome: "Cruz", g: "✝" },
  { k: "estrela", nome: "Estrela", g: "✶" },
  { k: "flor", nome: "Flor", g: "❀" },
  { k: "coracao", nome: "Coração", g: "♡" },
  { k: "nenhum", nome: "Nenhum", g: "" },
] as const;

function simbolo(v: V, padrao: string): string {
  const s = v.nota_simbolo || "auto";
  if (s === "auto") return padrao;
  return SIMBOLOS.find((x) => x.k === s)?.g ?? "";
}

export function fundoNota(v: Record<string, string>): string {
  return NOTA_FUNDOS.find((f) => f.k === v.nota_fundo)?.css ?? "#ffffff";
}

/** Ramo de folhas desenhado em SVG (sem referência religiosa). */
function Ramo({ cor = "#7fa3c7" }: { cor?: string }) {
  const folhas = [0, 1, 2, 3, 4, 5];
  return (
    <svg width="150" height="150" viewBox="0 0 150 150" fill="none">
      <path d="M8 142 C 40 110, 70 70, 140 10" stroke={cor} strokeWidth="2" strokeLinecap="round" />
      {folhas.map((i) => {
        const t = 0.12 + i * 0.15;
        const x = 8 + 132 * t;
        const y = 142 - 132 * t + Math.sin(t * 3) * 6;
        return (
          <g key={i}>
            <ellipse cx={x - 9} cy={y - 7} rx="11" ry="4.5" transform={`rotate(-60 ${x - 9} ${y - 7})`} fill={cor} opacity="0.55" />
            <ellipse cx={x + 8} cy={y + 6} rx="11" ry="4.5" transform={`rotate(-15 ${x + 8} ${y + 6})`} fill={cor} opacity="0.4" />
          </g>
        );
      })}
    </svg>
  );
}

function Flores({ cor = "#c9a6b8" }: { cor?: string }) {
  const flor = (cx: number, cy: number, r: number, k: number) => (
    <g key={k}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={cx} cy={cy - r} rx={r * 0.55} ry={r} transform={`rotate(${a} ${cx} ${cy})`} fill={cor} opacity="0.5" />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.4} fill="#e8c98f" opacity="0.9" />
    </g>
  );
  return (
    <svg width="150" height="150" viewBox="0 0 150 150" fill="none">
      <path d="M10 140 C 50 120, 80 80, 120 30" stroke="#9db59a" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      {flor(42, 112, 12, 1)}
      {flor(80, 72, 10, 2)}
      {flor(116, 36, 13, 3)}
    </svg>
  );
}

/** Enfeites nos cantos da nota. */
function Enfeite({ tipo }: { tipo?: string }) {
  if (!tipo || tipo === "nenhum") return null;
  if (tipo === "linhas") {
    const st = { position: "absolute" as const, border: "1px solid #9fb8d3", borderRadius: 10, inset: "6mm", pointerEvents: "none" as const };
    return (
      <>
        <div style={st} />
        <div style={{ ...st, inset: "8mm", borderColor: "#c9d8e8" }} />
      </>
    );
  }
  const Arte = tipo === "flores" ? Flores : Ramo;
  return (
    <>
      <div style={{ position: "absolute", left: "2mm", bottom: "2mm", opacity: 0.9, pointerEvents: "none" }}><Arte /></div>
      <div style={{ position: "absolute", right: "2mm", top: "2mm", opacity: 0.9, transform: "rotate(180deg)", pointerEvents: "none" }}><Arte /></div>
    </>
  );
}

/** Foto do(a) falecido(a) já recortada no envio. */
function FotoFalecido({ v, size = "42mm" }: { v: V; size?: string }) {
  if (!v.falecido_foto) return null;
  const redonda = (v.nota_foto_forma || "circulo") === "circulo";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={v.falecido_foto}
      alt=""
      style={{
        width: size,
        height: size,
        objectFit: "cover",
        borderRadius: redonda ? "50%" : 14,
        border: "3px solid #ffffff",
        boxShadow: "0 0 0 1.5px #9fb8d3",
        margin: "12px auto 4px",
        display: "block",
      }}
    />
  );
}
type Props = { doc: DocKey; dados: AtendimentoDados; empresa: Empresa; numero?: number };

/* ---------- Preenchimento direto na folha ---------- */
/** Quando presente, os campos da folha ficam clicáveis para digitar (só na tela; impressão/PDF não usam). */
export type EdicaoFolha = { get: (k: string) => string; set: (k: string, v: string) => void };
const EdicaoCtx = createContext<EdicaoFolha | null>(null);
export const EdicaoFolhaProvider = EdicaoCtx.Provider;

const DEF_CAMPO = new Map<string, FieldDef>(GRUPOS.flatMap((g) => g.fields).map((f) => [f.key, f]));

/** Modelos personalizados da unidade (chave do documento → modelo). */
const ModelosCtx = createContext<Map<string, Modelo> | null>(null);
export const ModelosProvider = ModelosCtx.Provider;
/** Modelo personalizado (se houver) do documento, vindo do contexto. */
export function useModeloDoc(doc: string | null | undefined): Modelo | undefined {
  const mapa = useContext(ModelosCtx);
  return doc ? mapa?.get(doc) : undefined;
}
/** Campos extras do modelo em uso (para saber rótulo e tipo ao editar na folha). */
const ExtrasCtx = createContext<Map<string, CampoExtra>>(new Map());

function defCampo(k: string, extras: Map<string, CampoExtra>): FieldDef | undefined {
  const d = DEF_CAMPO.get(k);
  if (d) return d;
  const x = extras.get(k);
  return x ? { key: x.chave, label: x.rotulo, type: x.tipo } : undefined;
}

function CampoNaFolha({ k, ed, foco, onFim }: { k: string; ed: EdicaoFolha; foco: boolean; onFim: () => void }) {
  const def = defCampo(k, useContext(ExtrasCtx));
  const valor = ed.get(k);
  const comum = {
    autoFocus: foco,
    className: "doc-input",
    value: valor,
    title: def?.label,
    onKeyDown: (e: { key: string; shiftKey?: boolean; preventDefault: () => void }) => {
      if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey && def?.type !== "textarea")) {
        e.preventDefault();
        onFim();
      }
    },
  };
  if (def?.type === "select")
    return (
      <select {...comum} onChange={(e) => ed.set(k, e.target.value)}>
        <option value="">Selecione…</option>
        {def.options?.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  if (def?.type === "textarea") return <textarea {...comum} rows={3} onChange={(e) => ed.set(k, e.target.value)} />;
  const tipo = def?.type === "date" || def?.type === "time" ? def.type : def?.type === "tel" ? "tel" : "text";
  return <input {...comum} type={tipo} placeholder={def?.label ?? ""} onChange={(e) => ed.set(k, e.target.value)} />;
}

/** Envolve qualquer trecho da folha tornando-o editável pelos campos indicados. */
function Editavel({ k, className = "", style, children, rotulo }: { k?: string | string[]; className?: string; style?: CSSProperties; children: ReactNode; rotulo?: ReactNode }) {
  const ed = useContext(EdicaoCtx);
  const [editando, setEditando] = useState(false);
  const chaves = k ? (Array.isArray(k) ? k : [k]) : [];
  if (!ed || !chaves.length) return <div className={className} style={style}>{rotulo}{children}</div>;
  if (editando)
    return (
      <div
        className={`${className} doc-editando`}
        style={style}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEditando(false);
        }}
      >
        {rotulo}
        <div className="doc-inputs">
          {chaves.map((c, i) => (
            <CampoNaFolha key={c} k={c} ed={ed} foco={i === 0} onFim={() => setEditando(false)} />
          ))}
        </div>
      </div>
    );
  return (
    <div
      className={`${className} doc-clicavel`}
      style={style}
      role="button"
      tabIndex={0}
      title="Clique para preencher"
      onClick={() => setEditando(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setEditando(true);
        }
      }}
    >
      {rotulo}
      {children}
    </div>
  );
}

/* ---------- Blocos reutilizáveis ---------- */
function F({ l, v, s, k }: { l: string; v?: string; s?: 2 | 3; k?: string | string[] }) {
  const ed = useContext(EdicaoCtx);
  const vazio = ed && k ? <span className="doc-vazio">clique para preencher</span> : "\u00A0";
  return (
    <Editavel k={k} className={`doc-f ${s ? `s${s}` : ""}`} rotulo={<small>{l}</small>}>
      <div>{v || vazio}</div>
    </Editavel>
  );
}

function Head({ e, numero, data }: { e: Empresa; numero?: number; data?: string }) {
  const nome = e.nomeFantasia || e.nome;
  return (
    <div className="doc-head">
      {e.logoUrl ? <img className="doc-logo" src={e.logoUrl} alt="" /> : <div className="doc-logo-ph">{nome.slice(0, 1).toUpperCase()}</div>}
      <div className="doc-emp">
        <b>{nome}</b>
        {e.razaoSocial && <span>{e.razaoSocial}</span>}
        <span>
          {[e.cnpj && `CNPJ ${e.cnpj}`, e.telefone && `Tel. ${fmtTel(e.telefone)}`, e.whatsapp && e.whatsapp !== e.telefone && `WhatsApp ${fmtTel(e.whatsapp)}`].filter(Boolean).join("  •  ")}
        </span>
        {(e.endereco || e.cidade) && <span>{[e.endereco, e.cidade].filter(Boolean).join(" — ")}</span>}
      </div>
      <div className="doc-num">
        {numero ? <b>Nº {String(numero).padStart(4, "0")}</b> : <b>&nbsp;</b>}
        {fmtData(data)}
      </div>
    </div>
  );
}

function Sec({ children }: { children: ReactNode }) {
  return <div className="doc-sec">{children}</div>;
}

function Local({ e, data }: { e: Empresa; data?: string }) {
  return (
    <p className="doc-p" style={{ textAlign: "right", marginTop: 14 }}>
      {[e.cidade, fmtExtenso(data)].filter(Boolean).join(", ")}
    </p>
  );
}

function Assinaturas({ a = "Responsável / Titular", b = "Funerária — Atendente" }: { a?: string; b?: string }) {
  return (
    <div className="doc-sign">
      <div>{a}</div>
      <div>{b}</div>
    </div>
  );
}

const dh = (d?: string, h?: string) => [fmtData(d), h && `às ${fmtHora(h)}`].filter(Boolean).join(" ");

function Titular({ v }: { v: V }) {
  return (
    <>
      <Sec>Titular / Responsável</Sec>
      <div className="doc-grid">
        <F k="titular_nome" l="Nome" v={v.titular_nome} s={2} />
        <F k="titular_parentesco" l="Parentesco" v={v.titular_parentesco} />
        <F k="titular_telefone" l="Telefone" v={fmtTel(v.titular_telefone ?? "")} />
        <F k="titular_cpf" l="CPF" v={v.titular_cpf} />
        <F k="titular_rg" l="RG" v={v.titular_rg} />
        <F k="titular_endereco" l="Endereço" v={v.titular_endereco} s={2} />
      </div>
    </>
  );
}

function Falecido({ v, completo = true }: { v: V; completo?: boolean }) {
  return (
    <>
      <Sec>Falecido(a)</Sec>
      <div className="doc-grid c3">
        <F k="falecido_nome" l="Nome completo" v={v.falecido_nome} s={3} />
        <F k="falecido_idade" l="Idade" v={v.falecido_idade} />
        <F k="falecido_nascimento" l="Nascimento" v={fmtData(v.falecido_nascimento)} />
        <F k={["falecido_data_obito", "falecido_hora_obito"]} l="Falecimento" v={dh(v.falecido_data_obito, v.falecido_hora_obito)} />
        <F k="falecido_local_obito" l="Local do óbito" v={v.falecido_local_obito} s={3} />
        {completo && (
          <>
            <F k="falecido_cpf" l="CPF" v={v.falecido_cpf} />
            <F k="falecido_estado_civil" l="Estado civil" v={v.falecido_estado_civil} />
            <F k="falecido_naturalidade" l="Naturalidade" v={v.falecido_naturalidade} />
            <F k="falecido_pai" l="Pai" v={v.falecido_pai} s={2} />
            <F k="falecido_profissao" l="Profissão" v={v.falecido_profissao} />
            <F k="falecido_mae" l="Mãe" v={v.falecido_mae} s={2} />
            <F k="falecido_religiao" l="Religião" v={v.falecido_religiao} />
          </>
        )}
      </div>
    </>
  );
}

function Cerimonia({ v }: { v: V }) {
  return (
    <>
      <Sec>Velório e {v.sepultamento_tipo === "Cremação" ? "cremação" : "sepultamento"}</Sec>
      <div className="doc-grid">
        <F k="capela_local" l="Local do velório" v={v.capela_local || v.residencia_endereco} s={2} />
        <F k={["capela_inicio_data", "capela_inicio_hora"]} l="Início" v={dh(v.capela_inicio_data, v.capela_inicio_hora)} />
        <F k={["capela_fim_data", "capela_fim_hora"]} l="Término" v={dh(v.capela_fim_data, v.capela_fim_hora)} />
        <F k="sepultamento_local" l={v.sepultamento_tipo === "Cremação" ? "Crematório" : "Cemitério"} v={v.sepultamento_local} />
        <F k={["sepultamento_data", "sepultamento_hora"]} l="Data e hora" v={dh(v.sepultamento_data, v.sepultamento_hora)} />
      </div>
    </>
  );
}

function Obs({ v }: { v: V }) {
  return (
    <>
      <Sec>Observações</Sec>
      <Editavel k="observacoes" style={{ minHeight: "18mm", whiteSpace: "pre-wrap", fontSize: "10pt", borderBottom: "1px solid #999" }}>
        {v.observacoes}
      </Editavel>
    </>
  );
}

/* ---------- Documentos ---------- */
function totalFinal(itens: AtendimentoDados["itens"], v: V) {
  const bruto = totalItens(itens);
  const desc = parseMoney(v.orcamento_desconto);
  return { bruto, desc, total: Math.max(0, bruto - desc) };
}

function DocAtendimento({ v, d, e, numero }: { v: V; d: AtendimentoDados; e: Empresa; numero?: number }) {
  const t = totalFinal(d.itens, v);
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Ficha de Atendimento</div>
      <Titular v={v} />
      <Falecido v={v} />
      <Cerimonia v={v} />
      <Sec>Serviço contratado</Sec>
      <div className="doc-grid">
        <F k="urna_nome" l="Urna" v={v.urna_nome} />
        <F k="forma_pagamento" l="Forma de pagamento" v={v.forma_pagamento} />
        <F l="Valor total" v={t.bruto ? brl(t.total) : ""} />
        <F l="Desconto" v={t.desc ? brl(t.desc) : ""} />
      </div>
      <Obs v={v} />
      <Local e={e} data={v.data} />
      <Assinaturas />
    </>
  );
}

function DocSvo({ v, e, numero }: { v: V; e: Empresa; numero?: number }) {
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Encaminhamento ao SVO</div>
      <p style={{ textAlign: "center", marginTop: -8, fontSize: "9pt", color: "#555" }}>Serviço de Verificação de Óbito</p>
      <Falecido v={v} completo={false} />
      <Sec>Dados da verificação</Sec>
      <div className="doc-grid">
        <F k="svo_local" l="SVO / unidade de destino" v={v.svo_local} s={2} />
        <F k="svo_medico" l="Médico responsável" v={v.svo_medico} />
        <F k="svo_crm" l="CRM" v={v.svo_crm} />
        <F k="svo_declaracao" l="Nº da Declaração de Óbito" v={v.svo_declaracao} />
        <F k="data" l="Data do encaminhamento" v={fmtData(v.data)} />
        <F k="svo_causa" l="Causa presumida / informada" v={v.svo_causa} s={2} />
      </div>
      <p className="doc-p" style={{ marginTop: 14 }}>
        Encaminhamos o(a) falecido(a) <b>{v.falecido_nome || "________________________"}</b>, falecido(a) em{" "}
        <b>{dh(v.falecido_data_obito, v.falecido_hora_obito) || "____/____/______"}</b>, no local <b>{v.falecido_local_obito || "________________"}</b>, para
        verificação do óbito e emissão da respectiva documentação, ficando a funerária responsável pelo transporte e pela guarda do corpo até a liberação.
      </p>
      <Titular v={v} />
      <Local e={e} data={v.data} />
      <Assinaturas a="Responsável legal" b="Funerária — Responsável pelo transporte" />
    </>
  );
}

function DocThanato({ v, e, numero }: { v: V; e: Empresa; numero?: number }) {
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Autorização de Tanatopraxia</div>
      <Falecido v={v} completo={false} />
      <Sec>Procedimento</Sec>
      <div className="doc-grid">
        <F k="thanato_procedimento" l="Procedimento" v={v.thanato_procedimento} />
        <F k="thanato_responsavel" l="Responsável técnico" v={v.thanato_responsavel} />
        <F k="thanato_data" l="Data" v={fmtData(v.thanato_data || v.data)} />
        <F k="thanato_hora" l="Hora" v={fmtHora(v.thanato_hora)} />
      </div>
      <Sec>Observações técnicas</Sec>
      <div style={{ minHeight: "22mm", whiteSpace: "pre-wrap", fontSize: "10pt", borderBottom: "1px solid #999" }}>{v.thanato_obs}</div>
      <p className="doc-p" style={{ marginTop: 14 }}>
        Eu, <b>{v.titular_nome || "________________________"}</b>, {v.titular_parentesco ? `(${v.titular_parentesco}) ` : ""}portador(a) do CPF{" "}
        <b>{v.titular_cpf || "______________"}</b>, na qualidade de responsável legal, <b>AUTORIZO</b> a realização do procedimento de tanatopraxia
        acima descrito em <b>{v.falecido_nome || "________________________"}</b>, estando ciente de seus objetivos de conservação, higienização e apresentação do corpo.
      </p>
      <Local e={e} data={v.data} />
      <Assinaturas b="Responsável técnico" />
    </>
  );
}

function DocCapela({ v, e, numero }: { v: V; e: Empresa; numero?: number }) {
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Reserva de Capela</div>
      <Falecido v={v} completo={false} />
      <Sec>Dados da capela</Sec>
      <div className="doc-grid">
        <F k="capela_local" l="Capela / local" v={v.capela_local} s={2} />
        <F k={["capela_inicio_data", "capela_inicio_hora"]} l="Início do velório" v={dh(v.capela_inicio_data, v.capela_inicio_hora)} />
        <F k={["capela_fim_data", "capela_fim_hora"]} l="Término do velório" v={dh(v.capela_fim_data, v.capela_fim_hora)} />
        <F k="urna_nome" l="Urna" v={v.urna_nome} />
        <F k={["sepultamento_tipo", "sepultamento_local"]} l="Destinação" v={`${v.sepultamento_tipo ?? ""} ${v.sepultamento_local ? `— ${v.sepultamento_local}` : ""}`.trim()} />
      </div>
      <Titular v={v} />
      <Obs v={v} />
      <p className="doc-p" style={{ marginTop: 12 }}>
        O(A) responsável declara estar ciente das normas de utilização da capela, comprometendo-se a respeitar os horários acordados e a zelar pelas instalações.
      </p>
      <Local e={e} data={v.data} />
      <Assinaturas />
    </>
  );
}

function DocResidencia({ v, e, numero }: { v: V; e: Empresa; numero?: number }) {
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Velório em Residência</div>
      <Falecido v={v} completo={false} />
      <Sec>Local e horário</Sec>
      <div className="doc-grid">
        <F k="residencia_endereco" l="Endereço do velório" v={v.residencia_endereco || v.titular_endereco} s={2} />
        <F k={["capela_inicio_data", "capela_inicio_hora"]} l="Início" v={dh(v.capela_inicio_data, v.capela_inicio_hora)} />
        <F k={["capela_fim_data", "capela_fim_hora"]} l="Término" v={dh(v.capela_fim_data, v.capela_fim_hora)} />
        <F k={["sepultamento_data", "sepultamento_hora"]} l="Sepultamento / cremação" v={dh(v.sepultamento_data, v.sepultamento_hora)} />
        <F k="sepultamento_local" l="Local" v={v.sepultamento_local} />
      </div>
      <Titular v={v} />
      <Sec>Orientações à família</Sec>
      <ul style={{ margin: "4px 0 0 18px", fontSize: "10pt", lineHeight: 1.6 }}>
        <li>Manter o ambiente ventilado e a temperatura amena durante todo o velório.</li>
        <li>Reservar espaço adequado para a urna, ornamentação e circulação de pessoas.</li>
        <li>Em caso de dúvidas ou imprevistos, contatar imediatamente a funerária.</li>
        <li>A funerária fará a montagem e a retirada de todos os itens contratados.</li>
      </ul>
      <Obs v={v} />
      <Local e={e} data={v.data} />
      <Assinaturas />
    </>
  );
}

function DocOrcamento({ v, d, e, numero }: { v: V; d: AtendimentoDados; e: Empresa; numero?: number }) {
  const t = totalFinal(d.itens, v);
  const vazias = Math.max(0, 6 - d.itens.length);
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Orçamento de Serviços</div>
      <div className="doc-grid">
        <F k="titular_nome" l="Cliente" v={v.titular_nome} s={2} />
        <F k="titular_telefone" l="Telefone" v={fmtTel(v.titular_telefone ?? "")} />
        <F k="falecido_nome" l="Falecido(a)" v={v.falecido_nome} />
      </div>
      <table className="doc-table" style={{ marginTop: 14 }}>
        <thead>
          <tr>
            <th>Descrição</th>
            <th className="r" style={{ width: "14mm" }}>Qtd</th>
            <th className="r" style={{ width: "28mm" }}>Unitário</th>
            <th className="r" style={{ width: "30mm" }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {d.itens.map((i, idx) => (
            <tr key={idx}>
              <td>{i.descricao}</td>
              <td className="r">{i.qtd}</td>
              <td className="r">{brl(i.valor)}</td>
              <td className="r">{brl(i.qtd * i.valor)}</td>
            </tr>
          ))}
          {Array.from({ length: vazias }).map((_, i) => (
            <tr key={`v${i}`}>
              <td>&nbsp;</td><td /><td /><td />
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 10, textAlign: "right", font: "10pt Arial" }}>
        {t.desc > 0 && (
          <>
            <div>Subtotal: {brl(t.bruto)}</div>
            <div>Desconto: − {brl(t.desc)}</div>
          </>
        )}
      </div>
      <div className="doc-total">
        <span>TOTAL</span>
        <span>{brl(t.total)}</span>
      </div>
      <div className="doc-grid" style={{ marginTop: 14 }}>
        <F k="forma_pagamento" l="Forma de pagamento" v={v.forma_pagamento} />
        <F k="orcamento_validade" l="Validade do orçamento" v={v.orcamento_validade} />
      </div>
      <Obs v={v} />
      <Local e={e} data={v.data} />
      <Assinaturas a="De acordo — Cliente" />
    </>
  );
}

function DocOrdem({ v, d, e, numero }: { v: V; d: AtendimentoDados; e: Empresa; numero?: number }) {
  return (
    <>
      <Head e={e} numero={numero} data={v.data} />
      <div className="doc-title">Ordem de Serviço{numero ? ` Nº ${String(numero).padStart(4, "0")}` : ""}</div>
      <div className="doc-grid">
        <F k="titular_nome" l="Contratante" v={v.titular_nome} s={2} />
        <F k="titular_telefone" l="Telefone" v={fmtTel(v.titular_telefone ?? "")} />
        <F k="falecido_nome" l="Falecido(a)" v={v.falecido_nome} />
      </div>
      <Falecido v={v} completo={false} />
      <Cerimonia v={v} />
      <Sec>Serviços e itens a executar</Sec>
      <table className="doc-table">
        <thead>
          <tr><th>Descrição</th><th className="r" style={{ width: "16mm" }}>Qtd</th></tr>
        </thead>
        <tbody>
          {(d.itens.length ? d.itens : [{ descricao: v.urna_nome || "", qtd: v.urna_nome ? 1 : 0, valor: 0 }]).map((i, idx) => (
            <tr key={idx}><td>{i.descricao || "\u00A0"}</td><td className="r">{i.qtd || ""}</td></tr>
          ))}
        </tbody>
      </table>
      <Sec>Checklist da equipe</Sec>
      <div className="doc-check">
        {["Remoção", "Higienização / preparo", "Urna instalada", "Ornamentação", "Coroas / flores", "Documentação", "Transporte / cortejo", "Sepultamento / cremação"].map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <Obs v={v} />
      <Assinaturas a="Responsável pela execução" b="Cliente / Responsável" />
    </>
  );
}

function DocPlaca({ v, e }: { v: V; e: Empresa }) {
  const nome = e.nomeFantasia || e.nome;
  const g = simbolo(v, "✝");
  return (
    <div className="placa">
      <div style={{ font: "700 12pt Arial", letterSpacing: "0.3em", color: "#1b3a5c" }}>{g ? `${g} COM PROFUNDO PESAR ${g}` : "COM PROFUNDO PESAR"}</div>
      <div>
        <div style={{ fontSize: "44pt", fontWeight: 700, lineHeight: 1.05, color: "#111", overflowWrap: "anywhere" }}>{v.falecido_nome || "Nome do(a) falecido(a)"}</div>
        <div style={{ fontSize: "15pt", marginTop: 8, color: "#333" }}>
          {v.falecido_nascimento && <>{g === "✝" ? "✶" : "Nasc."} {fmtData(v.falecido_nascimento)}</>}
          {v.falecido_nascimento && v.falecido_data_obito && <span style={{ margin: "0 14px" }}>—</span>}
          {v.falecido_data_obito && <>{g === "✝" ? "✝" : "Falec."} {fmtData(v.falecido_data_obito)}</>}
        </div>
        {v.placa_frase && <div style={{ fontStyle: "italic", fontSize: "14pt", marginTop: 10, color: "#444" }}>“{v.placa_frase}”</div>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, width: "100%", font: "12pt Arial" }}>
        <div style={{ background: "#e5f0fb", borderRadius: 8, padding: "10px 14px" }}>
          <div style={{ fontSize: "9pt", letterSpacing: "0.15em", color: "#1b3a5c", fontWeight: 700 }}>VELÓRIO</div>
          <div style={{ fontWeight: 700, marginTop: 2 }}>{v.capela_local || v.residencia_endereco || "A informar"}</div>
          <div>{dh(v.capela_inicio_data, v.capela_inicio_hora)}</div>
        </div>
        <div style={{ background: "#e5f0fb", borderRadius: 8, padding: "10px 14px" }}>
          <div style={{ fontSize: "9pt", letterSpacing: "0.15em", color: "#1b3a5c", fontWeight: 700 }}>{(v.sepultamento_tipo || "Sepultamento").toUpperCase()}</div>
          <div style={{ fontWeight: 700, marginTop: 2 }}>{v.sepultamento_local || "A informar"}</div>
          <div>{dh(v.sepultamento_data, v.sepultamento_hora)}</div>
        </div>
      </div>
      <div style={{ font: "9pt Arial", color: "#666" }}>{nome}</div>
    </div>
  );
}

/** Nota de falecimento — 3 variações de layout/texto (campo nota_variante: "1" | "2" | "3"). */
function DocNota({ v, e }: { v: V; e: Empresa }) {
  const variante = v.nota_variante || "1";
  const nome = v.falecido_nome || "Nome do(a) falecido(a)";
  const idade = v.falecido_idade ? `, aos ${v.falecido_idade} anos` : "";
  const velorio = v.capela_local || v.residencia_endereco;
  const familia = v.nota_familia || "A família enlutada";
  const sep = (v.sepultamento_tipo || "sepultamento").toLowerCase();
  const textoVelorio = velorio
    ? `O velório será realizado em ${velorio}${v.capela_inicio_data ? `, a partir de ${dh(v.capela_inicio_data, v.capela_inicio_hora)}` : ""}.`
    : "";
  const textoSep = v.sepultamento_local || v.sepultamento_data
    ? `O ${sep} será realizado ${v.sepultamento_local ? `em ${v.sepultamento_local}` : ""}${v.sepultamento_data ? `, em ${dh(v.sepultamento_data, v.sepultamento_hora)}` : ""}.`
    : "";
  const extra = v.nota_extra;
  const enfeite = <Enfeite tipo={v.nota_enfeite} />;

  if (variante === "2") {
    const g2 = simbolo(v, "");
    return (
      <div style={{ position: "relative", minHeight: "255mm", padding: "0 8mm", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", fontFamily: "Arial, sans-serif" }}>
        {enfeite}
        {g2 && <div style={{ fontSize: "22pt", color: "#4f9fe0", marginTop: 16, lineHeight: 1 }}>{g2}</div>}
        <div style={{ fontSize: "9pt", letterSpacing: "0.4em", color: "#4f9fe0", marginTop: 20 }}>NOTA DE FALECIMENTO</div>
        <div style={{ width: 60, height: 2, background: "#1b3a5c", margin: "14px 0 22px" }} />
        <FotoFalecido v={v} size="46mm" />
        <div style={{ fontSize: "30pt", fontWeight: 300, lineHeight: 1.15, color: "#111", fontFamily: "Georgia, serif" }}>{nome}</div>
        <div style={{ marginTop: 14, fontSize: "11pt", color: "#555" }}>
          {v.falecido_nascimento && fmtData(v.falecido_nascimento)}
          {v.falecido_nascimento && v.falecido_data_obito && "  ·  "}
          {v.falecido_data_obito && fmtData(v.falecido_data_obito)}
        </div>
        <p style={{ marginTop: 34, maxWidth: "135mm", fontSize: "11pt", lineHeight: 1.7 }}>
          {familia} comunica o falecimento de seu ente querido{idade}, e agradece as manifestações de carinho e solidariedade neste momento de dor.
        </p>
        <div style={{ marginTop: 28, width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          <div style={{ background: "#eef5fc", borderRadius: 10, padding: "14px 12px" }}>
            <div style={{ fontSize: "8.5pt", letterSpacing: "0.2em", color: "#1b3a5c", fontWeight: 700 }}>VELÓRIO</div>
            <div style={{ marginTop: 6, fontWeight: 700 }}>{velorio || "A informar"}</div>
            <div style={{ fontSize: "10pt" }}>{dh(v.capela_inicio_data, v.capela_inicio_hora)}</div>
          </div>
          <div style={{ background: "#eef5fc", borderRadius: 10, padding: "14px 12px" }}>
            <div style={{ fontSize: "8.5pt", letterSpacing: "0.2em", color: "#1b3a5c", fontWeight: 700 }}>{sep.toUpperCase()}</div>
            <div style={{ marginTop: 6, fontWeight: 700 }}>{v.sepultamento_local || "A informar"}</div>
            <div style={{ fontSize: "10pt" }}>{dh(v.sepultamento_data, v.sepultamento_hora)}</div>
          </div>
        </div>
        {extra && <p style={{ marginTop: 22, fontSize: "10.5pt", maxWidth: "135mm", whiteSpace: "pre-wrap" }}>{extra}</p>}
        <div style={{ marginTop: "auto", fontSize: "8.5pt", color: "#888" }}>{e.nomeFantasia || e.nome}</div>
      </div>
    );
  }

  if (variante === "3") {
    return (
      <div style={{ position: "relative", minHeight: "255mm", border: "1.5px solid #4f9fe0", borderRadius: 14, padding: "16mm 14mm", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        {enfeite}
        {simbolo(v, "✦") && <div style={{ fontSize: "34pt", color: "#4f9fe0", lineHeight: 1 }}>{simbolo(v, "✦")}</div>}
        <div style={{ fontStyle: "italic", fontSize: "13pt", color: "#555", marginTop: 10 }}>“Saudade é o amor que fica.”</div>
        <div style={{ margin: "18px 0 8px", fontFamily: "Arial", fontSize: "9pt", letterSpacing: "0.3em", color: "#1b3a5c", fontWeight: 700 }}>EM HOMENAGEM A</div>
        <FotoFalecido v={v} size="44mm" />
        <div style={{ fontSize: "28pt", fontWeight: 700, color: "#1b3a5c", lineHeight: 1.15 }}>{nome}</div>
        <div style={{ marginTop: 10, fontSize: "12pt" }}>
          {v.falecido_nascimento && <>{simbolo(v, "✝") === "✝" ? "✶" : "Nasc."} {fmtExtenso(v.falecido_nascimento)}</>}
          {v.falecido_data_obito && <div>{simbolo(v, "✝") === "✝" ? "✝" : "Falec."} {fmtExtenso(v.falecido_data_obito)}</div>}
        </div>
        <p style={{ marginTop: 26, fontSize: "11.5pt", lineHeight: 1.75, maxWidth: "140mm" }}>
          Com o coração tomado de saudade, {familia.toLowerCase().startsWith("a família") ? "a família" : familia} participa o falecimento de <b>{nome}</b>
          {idade}. Convida parentes e amigos para a despedida e agradece, desde já, o conforto das orações e da presença de todos.
        </p>
        <div style={{ marginTop: 24, background: "#e5f0fb", borderRadius: 12, padding: "14px 18px", width: "100%", fontFamily: "Arial", fontSize: "10.5pt", lineHeight: 1.6 }}>
          {textoVelorio && <div>{textoVelorio}</div>}
          {textoSep && <div style={{ marginTop: 6 }}>{textoSep}</div>}
          {!textoVelorio && !textoSep && <div>Informações sobre o velório e o {sep} serão divulgadas pela família.</div>}
        </div>
        {extra && <p style={{ marginTop: 18, fontSize: "10.5pt", maxWidth: "140mm", whiteSpace: "pre-wrap" }}>{extra}</p>}
        <div style={{ marginTop: "auto", paddingTop: 20, fontFamily: "Arial", fontSize: "9pt", color: "#666" }}>{e.nomeFantasia || e.nome}</div>
      </div>
    );
  }

  // Variante 1 — Tradicional
  return (
    <div style={{ position: "relative", minHeight: "255mm", border: "3px double #1b3a5c", padding: "16mm 14mm", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      {enfeite}
      {simbolo(v, "✝") && <div style={{ fontSize: "30pt", color: "#1b3a5c", lineHeight: 1 }}>{simbolo(v, "✝")}</div>}
      <div style={{ fontFamily: "Arial", fontWeight: 700, letterSpacing: "0.25em", fontSize: "15pt", color: "#1b3a5c", marginTop: 12 }}>NOTA DE FALECIMENTO</div>
      <div style={{ width: "40%", borderTop: "1px solid #1b3a5c", margin: "16px 0 18px" }} />
      <FotoFalecido v={v} size="44mm" />
      <p style={{ fontSize: "12.5pt", lineHeight: 1.85, maxWidth: "150mm", textAlign: "justify", marginTop: 10 }}>
        {familia} comunica, com profundo pesar, o falecimento de seu(sua) querido(a) <b style={{ fontSize: "14pt" }}>{nome}</b>
        {idade}
        {v.falecido_data_obito ? `, ocorrido em ${fmtExtenso(v.falecido_data_obito)}` : ""}
        {v.falecido_hora_obito ? `, às ${fmtHora(v.falecido_hora_obito)}` : ""}.
      </p>
      {(textoVelorio || textoSep) && (
        <p style={{ fontSize: "12pt", lineHeight: 1.85, maxWidth: "150mm", textAlign: "justify", marginTop: 12 }}>
          {textoVelorio} {textoSep}
        </p>
      )}
      {extra && <p style={{ fontSize: "11.5pt", maxWidth: "150mm", marginTop: 12, whiteSpace: "pre-wrap" }}>{extra}</p>}
      <p style={{ marginTop: 22, fontStyle: "italic", fontSize: "12pt" }}>{v.nota_frase_final || "Que descanse em paz."}</p>
      <div style={{ marginTop: "auto", paddingTop: 24, fontFamily: "Arial", fontSize: "9pt", color: "#444" }}>
        <b style={{ color: "#1b3a5c" }}>{e.nomeFantasia || e.nome}</b>
        {e.telefone && <> — {fmtTel(e.telefone)}</>}
      </div>
    </div>
  );
}

/* ---------- Folha ---------- */
/* ---------- Documento montado por blocos (modelos personalizados) ---------- */
function formatar(k: string, v: V, extras: Map<string, CampoExtra>): string {
  const val = v[k] ?? "";
  if (!val) return "";
  const t = defCampo(k, extras)?.type;
  if (t === "date") return fmtData(val);
  if (t === "time") return fmtHora(val);
  if (t === "tel") return fmtTel(val);
  return val;
}

function valorItem(chave: string, v: V, extras: Map<string, CampoExtra>): string {
  const ks = chave.split("+");
  if (ks.length === 2 && defCampo(ks[0], extras)?.type === "date") return dh(v[ks[0]], v[ks[1]]);
  return ks.map((k) => formatar(k, v, extras)).filter(Boolean).join(" ");
}

/** Texto com {campo} trocado pelo valor (em negrito) ou por uma linha para preencher à mão. */
function TextoComCampos({ texto, v, e, numero, extras }: { texto: string; v: V; e: Empresa; numero?: number; extras: Map<string, CampoExtra> }) {
  const especiais: Record<string, string> = {
    empresa_nome: e.nomeFantasia || e.nome,
    empresa_razao: e.razaoSocial,
    empresa_cnpj: e.cnpj,
    empresa_cidade: e.cidade,
    empresa_endereco: e.endereco,
    empresa_telefone: fmtTel(e.telefone),
    numero: numero ? String(numero).padStart(4, "0") : "",
    data_extenso: fmtExtenso(v.data),
  };
  const partes = texto.split(/(\{[a-z0-9_]+\})/g);
  return (
    <>
      {partes.map((p, i) => {
        const m = /^\{([a-z0-9_]+)\}$/.exec(p);
        if (!m) return <span key={i}>{p}</span>;
        const k = m[1];
        const val = k in especiais ? especiais[k] : formatar(k, v, extras);
        return <b key={i}>{val || "________________"}</b>;
      })}
    </>
  );
}

function BlocoFolha({ b, v, d, e, numero, extras }: { b: Bloco; v: V; d: AtendimentoDados; e: Empresa; numero?: number; extras: Map<string, CampoExtra> }) {
  switch (b.tipo) {
    case "cabecalho":
      return <Head e={e} numero={numero} data={v.data} />;
    case "titulo":
      return (
        <>
          <div className="doc-title">{b.texto}</div>
          {b.sub && <p style={{ textAlign: "center", marginTop: -8, fontSize: "9pt", color: "#555" }}>{b.sub}</p>}
        </>
      );
    case "secao":
      return <Sec>{b.texto}</Sec>;
    case "campos":
      return (
        <div className={`doc-grid ${b.colunas === 3 ? "c3" : ""}`}>
          {b.itens.map((it, i) => {
            const ks = it.chave.split("+");
            const larg = Math.min(it.largura, b.colunas) as 1 | 2 | 3;
            return <F key={i} k={ks.length > 1 ? ks : ks[0]} l={it.rotulo} v={valorItem(it.chave, v, extras)} s={larg > 1 ? (larg as 2 | 3) : undefined} />;
          })}
        </div>
      );
    case "texto":
      return (
        <p className="doc-p" style={{ whiteSpace: "pre-wrap", textAlign: b.alinhamento === "centro" ? "center" : b.alinhamento === "direita" ? "right" : "justify" }}>
          <TextoComCampos texto={b.texto} v={v} e={e} numero={numero} extras={extras} />
        </p>
      );
    case "lista":
      return (
        <ul style={{ margin: "4px 0 0 18px", fontSize: "10pt", lineHeight: 1.6 }}>
          {b.itens.filter(Boolean).map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      );
    case "titular":
      return <Titular v={v} />;
    case "falecido":
      return <Falecido v={v} completo={b.completo} />;
    case "cerimonia":
      return <Cerimonia v={v} />;
    case "itens": {
      if (!b.valores)
        return (
          <table className="doc-table">
            <thead><tr><th>Descrição</th><th className="r" style={{ width: "16mm" }}>Qtd</th></tr></thead>
            <tbody>
              {(d.itens.length ? d.itens : [{ descricao: v.urna_nome || "", qtd: v.urna_nome ? 1 : 0, valor: 0 }]).map((i, idx) => (
                <tr key={idx}><td>{i.descricao || "\u00A0"}</td><td className="r">{i.qtd || ""}</td></tr>
              ))}
            </tbody>
          </table>
        );
      const t = totalFinal(d.itens, v);
      const vazias = Math.max(0, 6 - d.itens.length);
      return (
        <>
          <table className="doc-table" style={{ marginTop: 14 }}>
            <thead>
              <tr>
                <th>Descrição</th>
                <th className="r" style={{ width: "14mm" }}>Qtd</th>
                <th className="r" style={{ width: "28mm" }}>Unitário</th>
                <th className="r" style={{ width: "30mm" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {d.itens.map((i, idx) => (
                <tr key={idx}><td>{i.descricao}</td><td className="r">{i.qtd}</td><td className="r">{brl(i.valor)}</td><td className="r">{brl(i.qtd * i.valor)}</td></tr>
              ))}
              {Array.from({ length: vazias }).map((_, i) => (
                <tr key={`v${i}`}><td>&nbsp;</td><td /><td /><td /></tr>
              ))}
            </tbody>
          </table>
          {t.desc > 0 && (
            <div style={{ marginTop: 10, textAlign: "right", font: "10pt Arial" }}>
              <div>Subtotal: {brl(t.bruto)}</div>
              <div>Desconto: − {brl(t.desc)}</div>
            </div>
          )}
          <div className="doc-total"><span>TOTAL</span><span>{brl(t.total)}</span></div>
        </>
      );
    }
    case "caixa":
      return (
        <>
          {b.rotulo && <Sec>{b.rotulo}</Sec>}
          <Editavel k={b.chave} style={{ minHeight: "18mm", whiteSpace: "pre-wrap", fontSize: "10pt", borderBottom: "1px solid #999" }}>
            {v[b.chave]}
          </Editavel>
        </>
      );
    case "checklist":
      return (
        <div className="doc-check">
          {b.itens.filter(Boolean).map((c, i) => <span key={i}>{c}</span>)}
        </div>
      );
    case "local_data":
      return <Local e={e} data={v.data} />;
    case "assinaturas":
      return <Assinaturas a={b.a} b={b.b} />;
    case "espaco":
      return <div style={{ height: `${b.altura}mm` }} />;
  }
}

function DocModelo({ m, v, d, e, numero }: { m: Modelo; v: V; d: AtendimentoDados; e: Empresa; numero?: number }) {
  const extras = new Map(m.camposExtras.map((c) => [c.chave, c]));
  return (
    <ExtrasCtx.Provider value={extras}>
      {m.blocos.map((b) => (
        <BlocoFolha key={b.id} b={b} v={v} d={d} e={e} numero={numero} extras={extras} />
      ))}
    </ExtrasCtx.Provider>
  );
}

export function DocumentSheet({ doc, dados, empresa, numero, modelo }: Props & { modelo?: Modelo }) {
  const v = resolver(dados, doc);
  const modelos = useContext(ModelosCtx);
  const m = modelo ?? modelos?.get(doc);
  const original = DOCS.find((x) => x.key === doc);
  const def = m ? defDeModelo(m, original) : original;
  if (!def) return null;
  const body = m ? <DocModelo m={m} v={v} d={dados} e={empresa} numero={numero} /> : (() => {
    switch (doc) {
      case "atendimento": return <DocAtendimento v={v} d={dados} e={empresa} numero={numero} />;
      case "svo": return <DocSvo v={v} e={empresa} numero={numero} />;
      case "thanato": return <DocThanato v={v} e={empresa} numero={numero} />;
      case "capela": return <DocCapela v={v} e={empresa} numero={numero} />;
      case "residencia": return <DocResidencia v={v} e={empresa} numero={numero} />;
      case "orcamento": return <DocOrcamento v={v} d={dados} e={empresa} numero={numero} />;
      case "ordem": return <DocOrdem v={v} d={dados} e={empresa} numero={numero} />;
      case "placa": return <DocPlaca v={v} e={empresa} />;
      case "nota": return <DocNota v={v} e={empresa} />;
      default: return null;
    }
  })();
  return (
    <div className={`sheet ${def.landscape ? "landscape" : ""}`} data-doc={doc} style={doc === "nota" ? { background: fundoNota(v) } : undefined}>
      {body}
    </div>
  );
}
