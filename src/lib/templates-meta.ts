/**
 * Catálogo de templates para o editor de peças: campos usados, variações de layout e valores iniciais.
 * (A renderização fica em src/components/player/templates.)
 */
import type { Piece, PieceCategory, TemplateId, Transition } from "@/types";

export type ContentField =
  | "eyebrow"
  | "title"
  | "highlight"
  | "subtitle"
  | "body"
  | "items"
  | "footer"
  | "disclaimer"
  | "dateLabel"
  | "showContact"
  | "showHours"
  | "showLogo"
  | "qr"
  | "perPage";

export type MediaField = "primary" | "secondary" | "gallery" | "art" | "video";

export interface TemplateMeta {
  id: TemplateId;
  label: string;
  description: string;
  category: PieceCategory;
  variants: { id: string; label: string; hint?: string }[];
  fields: ContentField[];
  media: MediaField[];
  /** Rótulos específicos de campos. */
  labels?: Partial<Record<ContentField | MediaField, string>>;
  itemsMax?: number;
  itemsHint?: string;
  requiresApproval: boolean;
  defaults: { theme: Piece["theme"]; transition: Transition; durationSec: number; content: Partial<Piece["content"]> };
}

export const TEMPLATE_META: TemplateMeta[] = [
  {
    id: "abertura",
    label: "Abertura / encerramento",
    description: "Marca e conceito institucional, com foto (abertura) ou composição gráfica com contato (encerramento).",
    category: "abertura",
    variants: [
      { id: "abertura", label: "Abertura com fotografia" },
      { id: "encerramento", label: "Encerramento gráfico" },
    ],
    fields: ["eyebrow", "title", "showLogo", "showContact"],
    media: ["primary"],
    labels: { title: "Frase institucional", eyebrow: "Linha de apoio", primary: "Fotografia de fundo" },
    requiresApproval: false,
    defaults: { theme: "petroleo", transition: "dissolve", durationSec: 6, content: { title: "Movimento em todas as fases da vida.", showLogo: true } },
  },
  {
    id: "pronto-atendimento",
    label: "Pronto Atendimento",
    description: "Chamada com foto e horários, ou peça de horários em destaque.",
    category: "pronto-atendimento",
    variants: [
      { id: "chamada", label: "Chamada com fotografia" },
      { id: "horarios", label: "Horários em destaque" },
    ],
    fields: ["eyebrow", "title", "highlight", "subtitle", "body", "showHours", "showContact"],
    media: ["primary"],
    labels: { eyebrow: "Faixa", highlight: "Trecho do título em destaque" },
    requiresApproval: false,
    defaults: {
      theme: "claro",
      transition: "mask",
      durationSec: 8,
      content: { eyebrow: "Pronto Atendimento Ortopédico", title: "Torção, queda ou dor repentina?", showHours: true, showContact: true },
    },
  },
  {
    id: "especialidade",
    label: "Destaque de especialidade",
    description: "Especialidade com chamada, texto curto e foto. Quatro composições diferentes.",
    category: "especialidade",
    variants: [
      { id: "painel", label: "Painel (foto com fusão)" },
      { id: "imersivo", label: "Imersivo (foto em tela cheia)" },
      { id: "recorte", label: "Recorte em arco" },
      { id: "tipografico", label: "Tipográfico (sem foto)" },
    ],
    fields: ["eyebrow", "highlight", "title", "body", "items", "showContact"],
    media: ["primary"],
    labels: { highlight: "Nome da especialidade", title: "Chamada principal", body: "Texto curto", items: "Tópicos (opcional)" },
    itemsMax: 4,
    itemsHint: "Até 4 tópicos curtos, só com o título.",
    requiresApproval: true,
    defaults: {
      theme: "claro",
      transition: "slide",
      durationSec: 8,
      content: { eyebrow: "Especialidade", highlight: "Especialidade", title: "Chamada principal", body: "Avaliação especializada para entender a causa e indicar o tratamento adequado.", showContact: true },
    },
  },
  {
    id: "tratamentos",
    label: "Tratamentos",
    description: "Recursos terapêuticos em cartões, com aviso de que a indicação depende de avaliação.",
    category: "tratamento",
    variants: [{ id: "grade", label: "Cartões" }],
    fields: ["eyebrow", "title", "items", "disclaimer"],
    media: ["primary"],
    labels: { items: "Tratamentos", primary: "Foto do equipamento ou atendimento (opcional)" },
    itemsMax: 4,
    requiresApproval: true,
    defaults: {
      theme: "claro",
      transition: "rise",
      durationSec: 8,
      content: { eyebrow: "Tratamentos na UORT", title: "Recursos terapêuticos", disclaimer: "A indicação de cada tratamento depende de avaliação profissional." },
    },
  },
  {
    id: "orientacao",
    label: "Orientação de saúde",
    description: "Conteúdo educativo curto, em lista numerada ou cartões. Nunca diagnóstico.",
    category: "orientacao",
    variants: [
      { id: "lista", label: "Lista numerada" },
      { id: "cartoes", label: "Cartões" },
    ],
    fields: ["eyebrow", "title", "items", "disclaimer"],
    media: ["primary"],
    labels: { items: "Dicas", disclaimer: "Observação final", primary: "Foto de apoio (opcional, só na lista)" },
    itemsMax: 4,
    requiresApproval: true,
    defaults: {
      theme: "claro",
      transition: "rise",
      durationSec: 8,
      content: { eyebrow: "Orientação de saúde", title: "Título da orientação", disclaimer: "Dor persistente merece avaliação de um ortopedista." },
    },
  },
  {
    id: "institucional",
    label: "Institucional / estrutura",
    description: "Alterna de 2 a 4 fotografias reais com legenda e frase institucional.",
    category: "institucional",
    variants: [{ id: "galeria", label: "Galeria" }],
    fields: ["eyebrow", "title", "items"],
    media: ["gallery"],
    labels: { items: "Legendas das fotos (na mesma ordem)", gallery: "Fotografias" },
    itemsMax: 4,
    requiresApproval: false,
    defaults: { theme: "escuro", transition: "dissolve", durationSec: 8, content: { eyebrow: "Estrutura", title: "Um espaço preparado para cuidar do seu movimento." } },
  },
  {
    id: "mensagem",
    label: "Mensagem",
    description: "Frase de impacto tipográfica, com ou sem fotografia.",
    category: "institucional",
    variants: [
      { id: "tipografico", label: "Tipográfica" },
      { id: "foto", label: "Com fotografia" },
    ],
    fields: ["eyebrow", "title", "highlight", "body", "showContact"],
    media: ["primary"],
    requiresApproval: false,
    defaults: { theme: "marca", transition: "zoom", durationSec: 8, content: { eyebrow: "UORT", title: "Mensagem principal" } },
  },
  {
    id: "movimento",
    label: "Movimento (fases da vida)",
    description: "As fases acendem uma a uma ao longo de uma trajetória e terminam no conceito da marca.",
    category: "institucional",
    variants: [{ id: "fases", label: "Trajetória" }],
    fields: ["eyebrow", "title", "items"],
    media: ["gallery"],
    labels: { items: "Fases (título = ação, texto = fase)", gallery: "Fotos por fase (opcional, mesma ordem)" },
    itemsMax: 5,
    requiresApproval: false,
    defaults: {
      theme: "petroleo",
      transition: "dissolve",
      durationSec: 9,
      content: {
        title: "Movimento em todas as fases da vida.",
        items: [
          { title: "Brincar", text: "Infância" },
          { title: "Trabalhar", text: "Rotina" },
          { title: "Caminhar com autonomia", text: "Maturidade" },
        ],
      },
    },
  },
  {
    id: "convenios",
    label: "Convênios",
    description: "Logos dos convênios ativos (Configurações) em grupos alternados.",
    category: "convenios",
    variants: [{ id: "grade", label: "Grade" }],
    fields: ["eyebrow", "title", "perPage"],
    media: [],
    requiresApproval: false,
    defaults: { theme: "claro", transition: "fade", durationSec: 9, content: { eyebrow: "Convênios", title: "Conheça os convênios atendidos pela UORT", perPage: 8 } },
  },
  {
    id: "campanha",
    label: "Campanha",
    description: "Campanhas sazonais e institucionais, com cor própria e data em destaque.",
    category: "campanha",
    variants: [
      { id: "faixa", label: "Faixa diagonal" },
      { id: "lista", label: "Faixa com tópicos" },
    ],
    fields: ["eyebrow", "dateLabel", "title", "highlight", "body", "items", "disclaimer"],
    media: ["primary"],
    itemsMax: 4,
    requiresApproval: true,
    defaults: { theme: "escuro", transition: "mask", durationSec: 8, content: { eyebrow: "Campanha", title: "Título da campanha" } },
  },
  {
    id: "agendamento",
    label: "Chamada para agendamento",
    description: "Telefone, WhatsApp, QR Code com link real e endereço confirmado.",
    category: "agendamento",
    variants: [{ id: "padrao", label: "Padrão" }],
    fields: ["eyebrow", "title", "subtitle", "footer", "qr"],
    media: [],
    labels: { footer: "Complemento informativo" },
    requiresApproval: false,
    defaults: {
      theme: "petroleo",
      transition: "fade",
      durationSec: 8,
      content: { eyebrow: "Agendamento", title: "Agende sua consulta", showContact: true, qr: { enabled: true, target: "whatsapp", label: "Aponte a câmera do celular para falar pelo WhatsApp" } },
    },
  },
  {
    id: "video",
    label: "Vídeo",
    description: "Vídeo curto, sempre sem áudio, com imagem substituta em caso de falha.",
    category: "video",
    variants: [{ id: "padrao", label: "Padrão" }],
    fields: [],
    media: ["video"],
    requiresApproval: false,
    defaults: { theme: "escuro", transition: "fade", durationSec: 15, content: {} },
  },
  {
    id: "arte-pronta",
    label: "Arte pronta",
    description: "Peça criada fora do sistema. Nunca é cortada: se faltar a versão da orientação, recebe uma composição de adaptação.",
    category: "arte-pronta",
    variants: [{ id: "padrao", label: "Padrão" }],
    fields: [],
    media: ["art"],
    requiresApproval: false,
    defaults: { theme: "petroleo", transition: "fade", durationSec: 8, content: {} },
  },
  {
    id: "personagem",
    label: "Personagem institucional",
    description: "Usa somente os arquivos oficiais e aprovados da personagem. Sem arquivo, a peça não é exibida.",
    category: "personagem",
    variants: [{ id: "padrao", label: "Padrão" }],
    fields: ["eyebrow", "title", "body"],
    media: ["primary"],
    labels: { primary: "Arquivo oficial da personagem (PNG com fundo transparente)", title: "Fala" },
    requiresApproval: false,
    defaults: { theme: "claro", transition: "rise", durationSec: 8, content: { eyebrow: "UORT", title: "Fala da personagem" } },
  },
];

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATE_META.map((t) => [t.id, t])) as Record<TemplateId, TemplateMeta>;

export const CATEGORY_LABELS: Record<PieceCategory, string> = {
  abertura: "Abertura",
  "pronto-atendimento": "Pronto Atendimento",
  especialidade: "Especialidade",
  tratamento: "Tratamento",
  orientacao: "Orientação de saúde",
  institucional: "Institucional",
  convenios: "Convênios",
  campanha: "Campanha",
  agendamento: "Agendamento",
  video: "Vídeo",
  "arte-pronta": "Arte pronta",
  personagem: "Personagem",
  encerramento: "Encerramento",
};

export const THEME_LABELS: Record<Piece["theme"], string> = {
  claro: "Claro",
  escuro: "Escuro",
  petroleo: "Azul-petróleo",
  marca: "Teal da marca",
};

export const MEDIA_CATEGORY_LABELS: Record<string, string> = {
  marca: "Marca",
  institucional: "Institucional",
  estrutura: "Estrutura",
  "pronto-atendimento": "Pronto Atendimento",
  especialidades: "Especialidades",
  tratamentos: "Tratamentos",
  fisioterapia: "Fisioterapia",
  "pessoas-em-movimento": "Pessoas em movimento",
  personagens: "Personagens",
  campanhas: "Campanhas",
  convenios: "Convênios",
  videos: "Vídeos",
  "artes-prontas": "Artes prontas",
};

export const APPROVAL_LABELS = {
  rascunho: "Rascunho",
  "em-revisao": "Em revisão",
  aprovado: "Aprovado",
  reprovado: "Reprovado",
} as const;

export const APPROVAL_TONE = { rascunho: "neutral", "em-revisao": "warn", aprovado: "ok", reprovado: "danger" } as const;
