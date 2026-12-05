/** Tipos compartilhados do painel da funerária. */
import type { Empresa } from "@/components/documents";

export type Loja = {
  id: number;
  funerariaId: number;
  nome: string;
  nomeFantasia: string;
  razaoSocial: string;
  cnpj: string;
  telefone: string;
  whatsapp: string;
  endereco: string;
  cidade: string;
  logoUrl: string;
  slug: string;
};

export type Me = {
  usuario: {
    id: number;
    nome: string;
    telefone: string;
    role: "supervisor" | "atendente";
    permissoes: { estoque: boolean; pagina: boolean; perfil: boolean };
  };
  funeraria: {
    id: number;
    nome: string;
    status: "teste" | "ativo" | "bloqueado" | "vencido";
    diasRestantes: number | null;
    maxLojas: number;
  };
  lojas: Loja[];
};

export type Urna = {
  id: number;
  lojaId: number;
  nome: string;
  valor: number;
  descricao: string;
  fotoUrl: string;
  quantidade: number;
  descontoPct: number;
};

export type Coroa = {
  id?: number;
  tamanho: string;
  valor: number;
  quantidade: number;
  descontoPct: number;
  ativo: boolean;
  fotoUrl?: string;
  tipo?: "artificial" | "natural" | string;
};

export type ViewProps = { loja: Loja; me: Me; refreshMe: () => Promise<void> };

export const toEmpresa = (l: Loja): Empresa => ({
  nome: l.nome,
  nomeFantasia: l.nomeFantasia,
  razaoSocial: l.razaoSocial,
  cnpj: l.cnpj,
  telefone: l.telefone,
  whatsapp: l.whatsapp,
  endereco: l.endereco,
  cidade: l.cidade,
  logoUrl: l.logoUrl,
});
