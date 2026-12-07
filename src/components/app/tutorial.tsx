"use client";
/** Tutorial "Como usar": abre sozinho no primeiro acesso e pode ser reaberto pelo botão de ajuda. */
import { useEffect, useState } from "react";
import { Btn, Icon, Modal } from "@/components/ui";

const CHAVE = "arca_tutorial_v1";

type Passo = { icone: string; titulo: string; texto: string; dicas: string[] };

const PASSOS: Passo[] = [
  {
    icone: "shield",
    titulo: "Bem-vindo ao Arca Gestão",
    texto: "Em poucos minutos você organiza atendimentos, gera todos os documentos em A4 e recebe pedidos de coroas pelo WhatsApp.",
    dicas: ["Este guia leva 1 minuto.", "Você pode reabrir quando quiser pelo botão de ajuda (?) no topo."],
  },
  {
    icone: "building",
    titulo: "1. Complete o perfil da unidade",
    texto: "Na aba Perfil, envie a logo e preencha nome, CNPJ, telefone, WhatsApp e endereço.",
    dicas: ["Esses dados aparecem no cabeçalho de todos os documentos.", "A logo é comprimida automaticamente antes do envio."],
  },
  {
    icone: "box",
    titulo: "2. Cadastre o estoque",
    texto: "Na aba Estoque, cadastre as urnas (com foto, valor e quantidade) e ajuste as coroas de flores.",
    dicas: ["Dá para aplicar desconto em tudo de uma vez.", "O link de consulta rápida mostra o estoque no celular dos atendentes."],
  },
  {
    icone: "doc",
    titulo: "3. Faça um atendimento",
    texto: "Na aba Atendimentos, os documentos ficam na coluna da esquerda. Clique em um deles e escolha como preencher: “Por etapas” (cartões explicados, com a folha ao lado) ou “Na folha” (clique nos campos tracejados da própria folha e digite).",
    dicas: [
      "Preencha uma vez: nome, datas e locais passam para todos os documentos.",
      "O círculo ao lado de cada documento mostra o progresso; o ✓ verde indica que está preenchido.",
      "P / M / G muda o tamanho da folha. Salve com o botão Salvar ou Ctrl+S.",
    ],
  },
  {
    icone: "tag",
    titulo: "4. Monte o orçamento",
    texto: "No documento Orçamento há uma tabela com descrição, quantidade, valor unitário, subtotal e total.",
    dicas: ["Use os atalhos Urna, Coroa e Serviço para adicionar itens com um toque.", "Os botões − e + ajustam a quantidade; o desconto é abatido no total."],
  },
  {
    icone: "flower",
    titulo: "5. Personalize a nota de falecimento",
    texto: "Escolha o layout, o fundo, um enfeite e o símbolo. Envie a foto do(a) falecido(a) e enquadre o rosto no modal.",
    dicas: ["Você pode deixar sem símbolo, ou usar estrela, flor, coração ou cruz.", "A foto pode ser redonda ou quadrada."],
  },
  {
    icone: "print",
    titulo: "6. Imprima ou baixe em PDF",
    texto: "Marque os documentos na coluna da esquerda e clique em Imprimir marcados ou Baixar PDF.",
    dicas: ["“Prontos” marca só os documentos já preenchidos.", "O botão Histórico abre a lista de atendimentos salvos, com busca: guardamos os últimos 15 por 60 dias."],
  },
  {
    icone: "edit",
    titulo: "Extra: personalize os documentos",
    texto: "Na aba Documentos (ou no botão “Editar modelo” do atendimento) você muda blocos de lugar, escreve textos, cria campos novos e até documentos novos.",
    dicas: ["Nos textos, use {falecido_nome}, {titular_nome}… para puxar os dados.", "“Restaurar modelo padrão” desfaz as personalizações a qualquer momento."],
  },
  {
    icone: "link",
    titulo: "7. Página pública para o Instagram",
    texto: "No botão Link da Página você configura coroas, planos e as sugestões de mensagem. Copie o link e coloque na bio do Instagram.",
    dicas: ["O cliente escolhe a coroa, escreve a homenagem e envia o pedido pronto no seu WhatsApp.", "As sugestões de dizeres aparecem na hora de escrever a mensagem."],
  },
  {
    icone: "users",
    titulo: "8. Equipe",
    texto: "Supervisores cadastram atendentes na aba Equipe, escolhendo as unidades e o que cada um pode acessar.",
    dicas: ["O login é feito com nome ou telefone e senha."],
  },
  {
    icone: "phone",
    titulo: "9. Instale o aplicativo",
    texto: "Use o botão Instalar app no topo para colocar o Arca Gestão na tela inicial do celular ou como programa no computador.",
    dicas: ["No iPhone: Safari → Compartilhar → Adicionar à Tela de Início."],
  },
];

export function useTutorial() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(CHAVE)) setAberto(true);
    } catch {
      /* sem armazenamento: não abre sozinho */
    }
  }, []);
  const fechar = () => {
    setAberto(false);
    try {
      localStorage.setItem(CHAVE, "visto");
    } catch {
      /* sem armazenamento */
    }
  };
  return { aberto, abrir: () => setAberto(true), fechar };
}

export function Tutorial({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const p = PASSOS[i];
  const ultimo = i === PASSOS.length - 1;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Como usar o Arca Gestão"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button onClick={onClose} className="h-10 rounded-full px-4 text-sm text-muted hover:bg-soft">Pular</button>
          <div className="flex gap-2">
            {i > 0 && <Btn onClick={() => setI(i - 1)}>Voltar</Btn>}
            <Btn variant="primary" onClick={() => (ultimo ? onClose() : setI(i + 1))}>{ultimo ? "Começar a usar" : "Próximo"}</Btn>
          </div>
        </div>
      }
    >
      <div key={i} className="anim-in grid gap-5 sm:grid-cols-[140px_1fr] sm:items-start">
        <div className="grid aspect-square w-28 place-items-center justify-self-center rounded-[32px] bg-nav text-accent sm:w-full">
          <Icon name={p.icone} className="h-14 w-14" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">{p.titulo}</h3>
          <p className="mt-2 text-sm leading-relaxed">{p.texto}</p>
          <ul className="mt-4 grid gap-2">
            {p.dicas.map((d) => (
              <li key={d} className="flex gap-2 rounded-2xl bg-soft/70 px-3 py-2 text-xs text-muted">
                <Icon name="check" className="mt-0.5 h-3.5 w-3.5 flex-none text-accent-strong" /> {d}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-1.5">
        {PASSOS.map((_, k) => (
          <button key={k} onClick={() => setI(k)} aria-label={`Passo ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-accent-strong" : "w-2 bg-line"}`} />
        ))}
      </div>
    </Modal>
  );
}
