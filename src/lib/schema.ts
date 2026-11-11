/**
 * Modelos de conteúdo da UORT TV.
 *
 * Os esquemas Zod são a fonte única de verdade: validam os dados recebidos pela API,
 * os arquivos JSON versionados (data/store.json e data/drafts.json) e geram os tipos TypeScript.
 */
import { z } from "zod";

export const SCHEMA_VERSION = 1;

/* ------------------------------------------------------------------ */
/* Primitivos                                                          */
/* ------------------------------------------------------------------ */

export const idSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9][a-z0-9-_]*$/, "Use letras minúsculas, números e hífens.");

export const slugSchema = z
  .string()
  .min(2, "Mínimo de 2 caracteres.")
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens (ex.: recepcao-horizontal).");

export const orientationSchema = z.enum(["horizontal", "vertical"]);
export const isoDateTime = z.string().max(40);
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário no formato HH:MM.");
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor no formato #RRGGBB.");
const shortText = (max: number) => z.string().max(max);

export const transitionSchema = z.enum([
  "fade",
  "dissolve",
  "zoom",
  "slide",
  "rise",
  "mask",
  "arc",
]);

export const ORIENTATIONS = orientationSchema.options;
export const TRANSITIONS = transitionSchema.options;

/* ------------------------------------------------------------------ */
/* Mídias                                                              */
/* ------------------------------------------------------------------ */

export const mediaCategorySchema = z.enum([
  "marca",
  "institucional",
  "estrutura",
  "pronto-atendimento",
  "especialidades",
  "tratamentos",
  "fisioterapia",
  "pessoas-em-movimento",
  "personagens",
  "campanhas",
  "convenios",
  "videos",
  "artes-prontas",
]);

export const mediaAuthorizationSchema = z.enum([
  "autorizada", // autorização de uso confirmada
  "pendente", // aguardando confirmação
  "nao-requer", // marca, logotipo ou arte sem pessoas
  "restrita", // não deve ser usada em exibição pública
]);

export const mediaSchema = z.object({
  id: idSchema,
  name: shortText(140).min(1),
  kind: z.enum(["image", "video"]),
  /** Caminho relativo à pasta public/ (ex.: media/coluna-hero-3f9a1c2b.webp). Conteúdo imutável. */
  file: z.string().regex(/^media\/[a-zA-Z0-9._-]+$/),
  mime: z.string().max(60),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z.number().int().nonnegative(),
  durationSec: z.number().positive().optional(),
  /** Imagem substituta (pôster) para vídeos. */
  posterId: idSchema.optional(),
  category: mediaCategorySchema,
  tags: z.array(shortText(40)).max(20).default([]),
  /** Orientação natural do arquivo (calculada pelas dimensões). */
  orientation: z.enum(["horizontal", "vertical", "quadrada"]),
  alt: shortText(300).default(""),
  origin: shortText(300).default(""),
  authorization: mediaAuthorizationSchema,
  authorizationNotes: shortText(500).default(""),
  /** Imagem gerada por IA ou ilustrativa: nunca apresentar como instalação real. */
  illustrative: z.boolean().default(false),
  campaignIds: z.array(idSchema).default([]),
  specialties: z.array(shortText(60)).default([]),
  archived: z.boolean().default(false),
  createdAt: isoDateTime,
  createdBy: shortText(80).default(""),
});

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

export const templateIdSchema = z.enum([
  "abertura",
  "pronto-atendimento",
  "especialidade",
  "tratamentos",
  "orientacao",
  "institucional",
  "mensagem",
  "movimento",
  "convenios",
  "campanha",
  "agendamento",
  "video",
  "arte-pronta",
  "personagem",
]);

export const pieceCategorySchema = z.enum([
  "abertura",
  "pronto-atendimento",
  "especialidade",
  "tratamento",
  "orientacao",
  "institucional",
  "convenios",
  "campanha",
  "agendamento",
  "video",
  "arte-pronta",
  "personagem",
  "encerramento",
]);

export const focalSchema = z.object({
  x: z.number().min(0).max(100).default(50),
  y: z.number().min(0).max(100).default(50),
});

/** Ajuste de enquadramento específico de uma orientação. */
export const slotFrameSchema = z.object({
  mediaId: idSchema.optional(),
  focal: focalSchema.optional(),
  zoom: z.number().min(1).max(2.5).optional(),
});

export const mediaSlotSchema = z.object({
  mediaId: idSchema.optional(),
  focal: focalSchema.default({ x: 50, y: 50 }),
  zoom: z.number().min(1).max(2.5).default(1),
  /** Substituições por orientação: outra foto, outro ponto focal ou outro zoom. */
  horizontal: slotFrameSchema.optional(),
  vertical: slotFrameSchema.optional(),
});

export const qrConfigSchema = z.object({
  enabled: z.boolean().default(false),
  target: z.enum(["whatsapp", "site", "agendamento", "custom"]).default("whatsapp"),
  url: z.string().max(500).optional(),
  label: shortText(120).default(""),
});

export const pieceItemSchema = z.object({
  title: shortText(80),
  text: shortText(200).default(""),
});

export const approvalStatusSchema = z.enum(["rascunho", "em-revisao", "aprovado", "reprovado"]);

export const approvalSchema = z.object({
  status: approvalStatusSchema.default("rascunho"),
  /** Conteúdo clínico: só pode ser publicado depois de aprovado. */
  requiresApproval: z.boolean().default(true),
  createdBy: shortText(80).default(""),
  reviewedBy: shortText(80).default(""),
  approvedAt: z.string().max(40).default(""),
  imageAuthorization: z.enum(["confirmada", "pendente", "nao-se-aplica"]).default("pendente"),
  mediaOrigin: shortText(300).default(""),
  notes: shortText(1000).default(""),
});

export const pieceSchema = z.object({
  id: idSchema,
  name: shortText(120).min(1, "Informe o nome interno."),
  category: pieceCategorySchema,
  template: templateIdSchema,
  /** Variação visual do template (layout alternativo). */
  variant: shortText(40).default("padrao"),
  theme: z.enum(["claro", "escuro", "petroleo", "marca"]).default("claro"),
  accentColor: hexColor.optional(),
  backgroundColor: hexColor.optional(),
  content: z.object({
    eyebrow: shortText(80).default(""),
    title: shortText(160).default(""),
    highlight: shortText(80).default(""),
    subtitle: shortText(240).default(""),
    body: shortText(400).default(""),
    items: z.array(pieceItemSchema).max(8).default([]),
    footer: shortText(200).default(""),
    disclaimer: shortText(240).default(""),
    /** Usa telefone, WhatsApp e endereço das configurações institucionais. */
    useInstitutionalContact: z.boolean().default(true),
    showContact: z.boolean().default(false),
    showHours: z.boolean().default(false),
    showLogo: z.boolean().default(false),
    showMedicalInfo: z.boolean().default(false),
    qr: qrConfigSchema.default({ enabled: false, target: "whatsapp", label: "" }),
    /** Convênios: quantos por página. */
    perPage: z.number().int().min(2).max(16).optional(),
    /** Datas ou chamada de campanha (ex.: "16 de outubro"). */
    dateLabel: shortText(80).default(""),
  }),
  media: z.object({
    primary: mediaSlotSchema.default({ focal: { x: 50, y: 50 }, zoom: 1 }),
    secondary: mediaSlotSchema.default({ focal: { x: 50, y: 50 }, zoom: 1 }),
    gallery: z.array(mediaSlotSchema).max(6).default([]),
    /** Arte pronta: arquivos específicos por orientação. */
    artHorizontalId: idSchema.optional(),
    artVerticalId: idSchema.optional(),
    videoId: idSchema.optional(),
    /** Vídeo: usar a duração do arquivo em vez da duração configurada. */
    useVideoDuration: z.boolean().default(false),
  }),
  durationSec: z.number().min(3).max(300).default(8),
  transition: transitionSchema.default("fade"),
  orientations: z.array(orientationSchema).min(1).default(["horizontal", "vertical"]),
  approval: approvalSchema,
  archived: z.boolean().default(false),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

/* ------------------------------------------------------------------ */
/* Playlists, telas, unidades e campanhas                              */
/* ------------------------------------------------------------------ */

export const playlistItemSchema = z.object({
  uid: idSchema,
  pieceId: idSchema,
  durationSec: z.number().min(3).max(300).optional(),
  transition: transitionSchema.optional(),
  hidden: z.boolean().default(false),
  /** "alta": a peça também é repetida no meio do ciclo. */
  priority: z.enum(["normal", "alta"]).default("normal"),
});

export const playlistSchema = z.object({
  id: idSchema,
  name: shortText(120).min(1),
  description: shortText(400).default(""),
  items: z.array(playlistItemSchema).max(200),
  updatedAt: isoDateTime,
});

export const scheduleRuleSchema = z.object({
  id: idSchema,
  label: shortText(120).default(""),
  /** 0 = domingo ... 6 = sábado */
  weekdays: z.array(z.number().int().min(0).max(6)).min(1),
  start: timeSchema,
  end: timeSchema,
  playlistId: idSchema,
});

export const playbackSchema = z.object({
  showQr: z.boolean().default(true),
  showProgress: z.boolean().default(false),
  /** Margem de segurança (overscan), em % da menor dimensão. */
  safeAreaPct: z.number().min(0).max(10).default(4),
  /** Recarrega a página uma vez por dia neste horário (0-23) quando houver conexão. -1 desativa. */
  dailyReloadHour: z.number().int().min(-1).max(23).default(4),
  /** Ajuste do palco: "contain" preserva a proporção projetada com faixas na cor da marca. */
  fit: z.enum(["contain", "cover"]).default("contain"),
  /**
   * Rotação aplicada pelo próprio player, para TVs instaladas em pé cujo sistema não permite
   * girar a imagem. 0 = sem rotação.
   */
  rotation: z.union([z.literal(0), z.literal(90), z.literal(270)]).default(0),
});

export const screenSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: shortText(120).min(1),
  unitId: idSchema,
  location: shortText(160).default(""),
  orientation: orientationSchema,
  resolution: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }),
  playlistId: idSchema,
  scheduleRules: z.array(scheduleRuleSchema).default([]),
  status: z.enum(["ativa", "inativa", "manutencao"]).default("ativa"),
  /** Intervalo de verificação de nova programação publicada (segundos). */
  refreshIntervalSec: z.number().int().min(30).max(3600).default(120),
  playback: playbackSchema,
  notes: shortText(500).default(""),
});

export const unitSchema = z.object({
  id: idSchema,
  name: shortText(120).min(1),
  slug: slugSchema,
  building: shortText(160).default(""),
  street: shortText(160).default(""),
  complement: shortText(160).default(""),
  district: shortText(120).default(""),
  city: shortText(120).default(""),
  state: shortText(2).default(""),
  zip: shortText(12).default(""),
  timezone: z.string().max(60).default("America/Bahia"),
  active: z.boolean().default(true),
  /** Exibir o endereço nas peças somente depois de confirmado. */
  addressConfirmed: z.boolean().default(false),
});

export const campaignSchema = z.object({
  id: idSchema,
  name: shortText(120).min(1),
  description: shortText(600).default(""),
  category: z.enum(["institucional", "sazonal", "prevencao", "servico", "data-comemorativa"]),
  startDate: dateSchema,
  endDate: dateSchema,
  /** Horário diário opcional (fuso da unidade). */
  dailyStart: timeSchema.optional(),
  dailyEnd: timeSchema.optional(),
  weekdays: z.array(z.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
  enabled: z.boolean().default(true),
  /** 1 (baixa) a 10 (alta). Define a ordem entre campanhas simultâneas. */
  priority: z.number().int().min(1).max(10).default(5),
  pieceIds: z.array(idSchema).default([]),
  unitIds: z.array(idSchema).default([]),
  /** Vazio = todas as telas das unidades participantes. */
  screenIds: z.array(idSchema).default([]),
  orientations: z.array(orientationSchema).min(1).default(["horizontal", "vertical"]),
  /**
   * intercalar: insere as peças a cada N peças da playlist;
   * bloco: exibe as peças no início de cada ciclo;
   * exclusiva: substitui a playlist enquanto estiver ativa.
   */
  mode: z.enum(["intercalar", "bloco", "exclusiva"]).default("intercalar"),
  interval: z.number().int().min(1).max(20).default(4),
  accentColor: hexColor.optional(),
  updatedAt: isoDateTime,
});

/* ------------------------------------------------------------------ */
/* Configurações institucionais                                        */
/* ------------------------------------------------------------------ */

export const hoursRowSchema = z.object({
  label: shortText(60),
  weekdays: z.array(z.number().int().min(0).max(6)),
  open: timeSchema,
  close: timeSchema,
});

export const hoursExceptionSchema = z.object({
  id: idSchema,
  date: dateSchema,
  label: shortText(120),
  closed: z.boolean().default(true),
  open: timeSchema.optional(),
  close: timeSchema.optional(),
  /** Exibir aviso nas telas a partir de N dias antes. */
  noticeDaysBefore: z.number().int().min(0).max(30).default(3),
});

export const insurerSchema = z.object({
  id: idSchema,
  name: shortText(80).min(1),
  logoMediaId: idSchema.optional(),
  active: z.boolean().default(true),
});

export const settingsSchema = z.object({
  clinic: z.object({
    name: shortText(120),
    shortName: shortText(40),
    tagline: shortText(160),
    institutionalMessage: shortText(300),
    legalName: shortText(160).default(""),
    cnpj: shortText(20).default(""),
  }),
  brand: z.object({
    logoColorId: idSchema.optional(),
    logoWhiteId: idSchema.optional(),
    colors: z.object({
      petrol: hexColor,
      deep: hexColor,
      teal: hexColor,
      cyan: hexColor,
      pale: hexColor,
      mist: hexColor,
      ink: hexColor,
    }),
    fonts: z.object({
      display: z.enum(["Onest", "Manrope", "Inter"]).default("Onest"),
      body: z.enum(["Figtree", "Manrope", "Inter"]).default("Figtree"),
    }),
  }),
  contact: z.object({
    phone: shortText(30),
    phoneE164: shortText(20),
    whatsapp: shortText(30),
    whatsappNumber: z.string().regex(/^\d{12,13}$/, "Somente números com DDI e DDD (ex.: 5571999930498)."),
    whatsappMessage: shortText(200).default(""),
    email: shortText(120).default(""),
  }),
  links: z.object({
    site: z.string().max(300).default(""),
    instagram: z.string().max(300).default(""),
    scheduling: z.string().max(300).default(""),
  }),
  /** Unidade cujo endereço é usado nas peças quando a tela não define outra. */
  mainUnitId: idSchema,
  medical: z.object({
    /** Registro do estabelecimento no CRM (ex.: CRM-BA nº ...). Não inventar. */
    clinicRegistration: shortText(120).default(""),
    technicalDirector: shortText(120).default(""),
    technicalDirectorCrm: shortText(60).default(""),
    technicalDirectorRqe: shortText(60).default(""),
    /** Exibir a linha de responsabilidade técnica nas peças que pedem esse rodapé. */
    showOnPieces: z.boolean().default(false),
  }),
  urgentCare: z.object({
    name: shortText(80),
    hours: z.array(hoursRowSchema).max(7),
    exceptions: z.array(hoursExceptionSchema).max(60),
    note: shortText(240).default(""),
    noAppointmentNote: shortText(240).default(""),
  }),
  appointments: z.object({
    /** Horário das consultas agendadas (pode ser diferente do Pronto Atendimento). */
    hours: z.array(hoursRowSchema).max(7),
    note: shortText(240).default(""),
  }),
  insurers: z.array(insurerSchema).max(60),
  insurerNote: shortText(240),
  contingency: z.object({
    title: shortText(120),
    message: shortText(240),
  }),
  playback: z.object({
    defaultDurationSec: z.number().min(3).max(120).default(8),
    defaultTransition: transitionSchema.default("fade"),
    refreshIntervalSec: z.number().int().min(30).max(3600).default(120),
    timezone: z.string().max(60).default("America/Bahia"),
  }),
});

/* ------------------------------------------------------------------ */
/* Documento completo                                                  */
/* ------------------------------------------------------------------ */

export const publicationSchema = z.object({
  version: z.number().int().nonnegative(),
  versionId: shortText(60),
  publishedAt: isoDateTime,
  publishedBy: shortText(80),
  notes: shortText(500).default(""),
  scope: z.object({
    screenIds: z.array(idSchema),
    campaigns: z.boolean(),
    settings: z.boolean(),
  }),
  commitSha: shortText(60).optional(),
});

export const contentDataSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  settings: settingsSchema,
  units: z.array(unitSchema).max(50),
  screens: z.array(screenSchema).max(200),
  playlists: z.array(playlistSchema).max(200),
  pieces: z.array(pieceSchema).max(1000),
  campaigns: z.array(campaignSchema).max(200),
  media: z.array(mediaSchema).max(5000),
});

/** data/store.json: a última versão publicada. É o que o player reproduz. */
export const publishedStoreSchema = z.object({
  version: z.number().int().nonnegative(),
  versionId: shortText(60),
  publishedAt: isoDateTime,
  data: contentDataSchema,
  history: z.array(publicationSchema).max(50),
});

/** data/drafts.json: área de trabalho do painel. Nunca é lida pelo player público. */
export const draftDocSchema = z.object({
  revision: z.number().int().nonnegative(),
  updatedAt: isoDateTime,
  updatedBy: shortText(80),
  basedOnVersion: z.number().int().nonnegative(),
  /** Revisão do rascunho no momento da última publicação (para saber se há alterações não publicadas). */
  publishedRevision: z.number().int().nonnegative().default(0),
  data: contentDataSchema,
});
