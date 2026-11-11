#!/usr/bin/env node
/**
 * Gera a estrutura inicial de dados: data/store.json (publicado) e data/drafts.json (rascunho).
 *
 *   npm run seed            cria os arquivos somente se ainda não existirem
 *   npm run seed -- --force sobrescreve (apaga a programação atual!)
 *
 * As mídias demonstrativas ficam em public/media e estão descritas em scripts/seed-media.json.
 * Todo conteúdo clínico nasce "em revisão": precisa ser aprovado no painel antes de uma nova publicação.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");
const storePath = path.join(root, "data/store.json");
const draftsPath = path.join(root, "data/drafts.json");

if (!force && (fs.existsSync(storePath) || fs.existsSync(draftsPath))) {
  console.log("data/store.json ou data/drafts.json já existem. Use --force para recriar.");
  process.exit(0);
}

const NOW = "2026-11-10T12:00:00.000Z";
const media = JSON.parse(fs.readFileSync(path.join(root, "scripts/seed-media.json"), "utf8"));

const slot = (mediaId, x = 50, y = 50, extra = {}) => ({ mediaId, focal: { x, y }, zoom: 1, ...extra });
const empty = () => ({ focal: { x: 50, y: 50 }, zoom: 1 });

const clinical = (extra = {}) => ({
  status: "em-revisao",
  requiresApproval: true,
  createdBy: "Conteúdo inicial da UORT TV",
  reviewedBy: "",
  approvedAt: "",
  imageAuthorization: "pendente",
  mediaOrigin: "",
  notes: "Texto de saúde proposto para a programação inicial. Precisa de revisão da equipe médica da UORT antes de nova publicação.",
  ...extra,
});
const info = (extra = {}) => ({
  status: "em-revisao",
  requiresApproval: false,
  createdBy: "Conteúdo inicial da UORT TV",
  reviewedBy: "",
  approvedAt: "",
  imageAuthorization: "pendente",
  mediaOrigin: "",
  notes: "Peça informativa da programação inicial, montada com dados institucionais confirmados.",
  ...extra,
});

function piece(p) {
  return {
    variant: "padrao",
    theme: "claro",
    durationSec: 8,
    transition: "fade",
    orientations: ["horizontal", "vertical"],
    archived: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...p,
    content: {
      eyebrow: "",
      title: "",
      highlight: "",
      subtitle: "",
      body: "",
      items: [],
      footer: "",
      disclaimer: "",
      useInstitutionalContact: true,
      showContact: false,
      showHours: false,
      showLogo: false,
      showMedicalInfo: false,
      qr: { enabled: false, target: "whatsapp", label: "" },
      dateLabel: "",
      ...p.content,
    },
    media: {
      primary: empty(),
      secondary: empty(),
      gallery: [],
      useVideoDuration: false,
      ...p.media,
    },
  };
}

const realPhotos = "Fotos reais da sessão oficial da clínica (material das landing pages).";
const aiImage = "Imagem ilustrativa gerada por IA, aprovada como referência nas landing pages. Não representa paciente real.";

const pieces = [
  piece({
    id: "abertura-institucional",
    name: "01 · Abertura institucional",
    category: "abertura",
    template: "abertura",
    variant: "abertura",
    theme: "petroleo",
    durationSec: 6,
    transition: "dissolve",
    content: {
      eyebrow: "Ortopedia e Traumatologia · Salvador",
      title: "Movimento em todas as fases da vida.",
      showLogo: true,
    },
    media: { primary: slot("fachada-pronto-atendimento", 62, 38) },
    approval: info({ imageAuthorization: "confirmada", mediaOrigin: realPhotos }),
  }),
  piece({
    id: "pronto-atendimento-chamada",
    name: "02 · Pronto Atendimento Ortopédico",
    category: "pronto-atendimento",
    template: "pronto-atendimento",
    variant: "chamada",
    theme: "claro",
    transition: "mask",
    content: {
      eyebrow: "Pronto Atendimento Ortopédico",
      title: "Torção, queda ou dor repentina?",
      highlight: "dor repentina?",
      subtitle: "A UORT conta com Pronto Atendimento Ortopédico em Salvador.",
      body: "Não é preciso agendar durante o horário de funcionamento.",
      showHours: true,
      showContact: true,
    },
    media: {
      primary: slot("pa-sala-atendimento", 55, 55, { vertical: { mediaId: "pa-box-observacao", focal: { x: 50, y: 45 } } }),
    },
    approval: info({ imageAuthorization: "confirmada", mediaOrigin: realPhotos }),
  }),
  piece({
    id: "especialidade-coluna",
    name: "03 · Especialidade Coluna",
    category: "especialidade",
    template: "especialidade",
    variant: "painel",
    theme: "claro",
    transition: "slide",
    content: {
      eyebrow: "Especialidade",
      highlight: "Coluna",
      title: "Dor na coluna atrapalhando sua rotina?",
      body: "Avaliação especializada para entender a causa e indicar o tratamento adequado.",
      items: [
        { title: "Hérnia de disco", text: "" },
        { title: "Lombalgia", text: "" },
        { title: "Dor ciática", text: "" },
      ],
      showContact: true,
    },
    media: { primary: slot("coluna-avaliacao", 68, 42, { vertical: { focal: { x: 70, y: 40 } } }) },
    approval: clinical({ imageAuthorization: "nao-se-aplica", mediaOrigin: aiImage }),
  }),
  piece({
    id: "orientacao-postura-trabalho",
    name: "04 · Orientação: movimento e postura no trabalho",
    category: "orientacao",
    template: "orientacao",
    variant: "lista",
    theme: "petroleo",
    transition: "rise",
    content: {
      eyebrow: "Orientação de saúde",
      title: "Sua coluna também trabalha o dia todo.",
      items: [
        { title: "Faça pausas", text: "Levante e caminhe um pouco a cada hora." },
        { title: "Ajuste a tela", text: "Deixe o monitor na altura dos olhos." },
        { title: "Apoie os pés", text: "Mantenha os pés apoiados no chão ao sentar." },
      ],
      disclaimer: "Dor persistente merece avaliação de um ortopedista.",
    },
    media: { primary: slot("coluna-rotina", 40, 45) },
    approval: clinical({ imageAuthorization: "nao-se-aplica", mediaOrigin: aiImage }),
  }),
  piece({
    id: "especialidade-joelho",
    name: "05 · Especialidade Joelho",
    category: "especialidade",
    template: "especialidade",
    variant: "tipografico",
    theme: "petroleo",
    transition: "arc",
    content: {
      eyebrow: "Especialidade",
      highlight: "Joelho",
      title: "Seu joelho está limitando seus movimentos?",
      body: "A avaliação ortopédica ajuda a investigar o que está acontecendo.",
      showContact: true,
    },
    approval: clinical({ imageAuthorization: "nao-se-aplica", notes: "Peça tipográfica: a foto de joelho disponível está em baixa resolução para TV. Substitua quando houver original." }),
  }),
  piece({
    id: "fisioterapia",
    name: "06 · Fisioterapia",
    category: "institucional",
    template: "mensagem",
    variant: "tipografico",
    theme: "marca",
    transition: "zoom",
    content: {
      eyebrow: "Fisioterapia na UORT",
      title: "Recuperar movimentos também faz parte do cuidado.",
      highlight: "faz parte do cuidado.",
      body: "Reabilitação no mesmo endereço das consultas com os ortopedistas.",
    },
    approval: clinical({ imageAuthorization: "nao-se-aplica", notes: "Sem foto: aguardando imagem real ou autorizada de atendimento fisioterapêutico." }),
  }),
  piece({
    id: "estrutura-uort",
    name: "07 · Estrutura da UORT",
    category: "institucional",
    template: "institucional",
    variant: "galeria",
    theme: "escuro",
    durationSec: 7,
    transition: "dissolve",
    content: {
      eyebrow: "Estrutura",
      title: "Um espaço preparado para cuidar do seu movimento.",
      items: [
        { title: "Recepção", text: "" },
        { title: "Consultório", text: "" },
        { title: "Sala de raio X", text: "" },
      ],
    },
    media: {
      gallery: [slot("recepcao-uort", 50, 35), slot("consultorio-uort", 60, 50), slot("raio-x-uort", 40, 50)],
    },
    approval: info({ imageAuthorization: "confirmada", mediaOrigin: realPhotos }),
  }),
  piece({
    id: "pronto-atendimento-horarios",
    name: "08 · Pronto Atendimento: horários",
    category: "pronto-atendimento",
    template: "pronto-atendimento",
    variant: "horarios",
    theme: "petroleo",
    transition: "fade",
    content: {
      eyebrow: "Horários",
      title: "Pronto Atendimento Ortopédico",
      subtitle: "Atendimento sem agendamento prévio durante o horário de funcionamento.",
      showHours: true,
      showContact: true,
    },
    media: { primary: slot("pa-consultorio", 50, 50, { vertical: { mediaId: "fachada-pronto-atendimento", focal: { x: 55, y: 40 } } }) },
    approval: info({ imageAuthorization: "confirmada", mediaOrigin: realPhotos }),
  }),
  piece({
    id: "especialidade-ombro",
    name: "09 · Especialidade Ombro",
    category: "especialidade",
    template: "especialidade",
    variant: "imersivo",
    theme: "escuro",
    transition: "zoom",
    content: {
      eyebrow: "Especialidade",
      highlight: "Ombro",
      title: "Dor no ombro ao levantar o braço?",
      body: "Avaliação especializada para identificar a origem da dor e orientar o tratamento.",
      showContact: true,
    },
    media: { primary: slot("ombro-avaliacao", 62, 40, { vertical: { focal: { x: 58, y: 35 } } }) },
    approval: clinical({ imageAuthorization: "nao-se-aplica", mediaOrigin: aiImage }),
  }),
  piece({
    id: "tratamentos-recursos",
    name: "10 · Tratamentos e recursos terapêuticos",
    category: "tratamento",
    template: "tratamentos",
    variant: "grade",
    theme: "claro",
    transition: "rise",
    content: {
      eyebrow: "Tratamentos na UORT",
      title: "Recursos terapêuticos para o seu tratamento",
      items: [
        { title: "SIS", text: "Sistema Super Indutivo." },
        { title: "Ondas de choque", text: "Terapia aplicada na região indicada pelo ortopedista." },
        { title: "Ácido hialurônico", text: "Infiltração realizada pelo ortopedista, quando indicada." },
        { title: "Fisioterapia", text: "Reabilitação e recuperação de movimentos." },
      ],
      disclaimer: "A indicação de cada tratamento depende de avaliação profissional.",
    },
    approval: clinical({ imageAuthorization: "nao-se-aplica" }),
  }),
  piece({
    id: "convenios",
    name: "11 · Convênios",
    category: "convenios",
    template: "convenios",
    variant: "grade",
    theme: "claro",
    durationSec: 9,
    transition: "fade",
    content: {
      eyebrow: "Convênios",
      title: "Conheça os convênios atendidos pela UORT",
      perPage: 8,
    },
    approval: info({ imageAuthorization: "nao-se-aplica", mediaOrigin: "Logos oficiais dos convênios." }),
  }),
  piece({
    id: "especialidade-quadril",
    name: "12 · Especialidade Quadril",
    category: "especialidade",
    template: "especialidade",
    variant: "recorte",
    theme: "claro",
    transition: "arc",
    content: {
      eyebrow: "Especialidade",
      highlight: "Quadril",
      title: "Dor no quadril ao caminhar ou levantar?",
      body: "O ortopedista avalia a mobilidade e investiga a causa do desconforto.",
      showContact: true,
    },
    media: { primary: slot("quadril-avaliacao", 55, 45) },
    approval: clinical({ imageAuthorization: "nao-se-aplica", mediaOrigin: aiImage }),
  }),
  piece({
    id: "orientacao-prevencao-lesoes",
    name: "13 · Orientação: prevenção de lesões",
    category: "orientacao",
    template: "orientacao",
    variant: "cartoes",
    theme: "claro",
    transition: "slide",
    content: {
      eyebrow: "Prevenção",
      title: "Esporte com mais segurança",
      items: [
        { title: "Aqueça antes", text: "Prepare músculos e articulações antes da atividade." },
        { title: "Evolua aos poucos", text: "Aumente a intensidade de forma gradual." },
        { title: "Respeite o descanso", text: "A recuperação também faz parte do treino." },
      ],
      disclaimer: "Sentiu dor durante a atividade? Procure avaliação ortopédica.",
    },
    approval: clinical({ imageAuthorization: "nao-se-aplica" }),
  }),
  piece({
    id: "agendamento",
    name: "14 · Chamada para agendamento",
    category: "agendamento",
    template: "agendamento",
    variant: "padrao",
    theme: "petroleo",
    transition: "fade",
    content: {
      eyebrow: "Agendamento",
      title: "Agende sua consulta",
      subtitle: "Fale com a UORT pelo telefone ou pelo WhatsApp.",
      showContact: true,
      qr: { enabled: true, target: "whatsapp", label: "Aponte a câmera do celular para falar pelo WhatsApp" },
    },
    approval: info({ imageAuthorization: "nao-se-aplica" }),
  }),
  piece({
    id: "encerramento-institucional",
    name: "15 · Encerramento institucional",
    category: "encerramento",
    template: "abertura",
    variant: "encerramento",
    theme: "petroleo",
    durationSec: 6,
    transition: "dissolve",
    content: {
      eyebrow: "UORT Ortopedia e Traumatologia",
      title: "Movimento em todas as fases da vida.",
      showLogo: true,
      showContact: true,
    },
    approval: info({ imageAuthorization: "nao-se-aplica" }),
  }),
  piece({
    id: "movimento-fases",
    name: "Movimento em todas as fases da vida",
    category: "institucional",
    template: "movimento",
    variant: "fases",
    theme: "petroleo",
    durationSec: 9,
    transition: "dissolve",
    content: {
      eyebrow: "Movimento é o que nos move",
      title: "Movimento em todas as fases da vida.",
      items: [
        { title: "Brincar", text: "Infância" },
        { title: "Trabalhar", text: "Rotina" },
        { title: "Praticar esporte", text: "Atividade" },
        { title: "Caminhar com autonomia", text: "Maturidade" },
      ],
    },
    approval: info({ imageAuthorization: "nao-se-aplica", notes: "Versão tipográfica: aguardando fotografias autorizadas de pessoas em diferentes fases da vida." }),
  }),
  piece({
    id: "campanha-novembro-azul",
    name: "Campanha · Novembro Azul",
    category: "campanha",
    template: "campanha",
    variant: "faixa",
    theme: "escuro",
    accentColor: "#3B82C4",
    transition: "mask",
    content: {
      eyebrow: "Novembro Azul",
      dateLabel: "Novembro",
      title: "Cuidar da saúde também é movimento.",
      body: "Neste mês, lembre-se de manter seus exames de rotina em dia.",
    },
    approval: info({ imageAuthorization: "nao-se-aplica", notes: "Campanha demonstrativa de apoio institucional. Confirme com a UORT antes de manter na programação." }),
  }),
  piece({
    id: "campanha-prevencao-quedas",
    name: "Campanha · Prevenção de quedas",
    category: "campanha",
    template: "campanha",
    variant: "lista",
    theme: "claro",
    accentColor: "#178C9C",
    transition: "arc",
    content: {
      eyebrow: "Campanha de prevenção",
      dateLabel: "Dezembro",
      title: "Prevenir quedas é cuidar da independência.",
      items: [
        { title: "Ambientes iluminados", text: "" },
        { title: "Tapetes bem presos", text: "" },
        { title: "Calçados firmes", text: "" },
      ],
      disclaimer: "Em caso de queda com dor ou dificuldade para se movimentar, procure avaliação.",
    },
    approval: clinical({ status: "rascunho", imageAuthorization: "nao-se-aplica" }),
  }),
  piece({
    id: "personagem-maia",
    name: "Personagem institucional (aguardando arquivos oficiais)",
    category: "personagem",
    template: "personagem",
    variant: "padrao",
    theme: "claro",
    content: {
      eyebrow: "UORT",
      title: "Olá! Este espaço está reservado para a personagem oficial da UORT.",
      body: "",
    },
    approval: info({
      status: "rascunho",
      notes: "Template preparado. Use somente os arquivos finais e aprovados da personagem oficial; não substituir por outra personagem.",
    }),
  }),
];

const item = (pieceId, n) => ({ uid: `${pieceId}-${n}`, pieceId, hidden: false, priority: "normal" });

const mainOrder = [
  "abertura-institucional",
  "pronto-atendimento-chamada",
  "especialidade-coluna",
  "orientacao-postura-trabalho",
  "especialidade-joelho",
  "fisioterapia",
  "estrutura-uort",
  "pronto-atendimento-horarios",
  "especialidade-ombro",
  "tratamentos-recursos",
  "convenios",
  "especialidade-quadril",
  "orientacao-prevencao-lesoes",
  "agendamento",
  "encerramento-institucional",
];
const corridorOrder = [
  "abertura-institucional",
  "pronto-atendimento-chamada",
  "especialidade-coluna",
  "movimento-fases",
  "especialidade-ombro",
  "pronto-atendimento-horarios",
  "especialidade-quadril",
  "fisioterapia",
  "especialidade-joelho",
  "orientacao-prevencao-lesoes",
  "agendamento",
  "encerramento-institucional",
];

const playlists = [
  {
    id: "pl-institucional",
    name: "Programação institucional",
    description: "Sequência completa: abertura, pronto atendimento, especialidades, orientações, convênios e contato.",
    items: mainOrder.map((id, i) => item(id, i + 1)),
    updatedAt: NOW,
  },
  {
    id: "pl-corredor",
    name: "Corredor (circulação rápida)",
    description: "Sequência mais curta para áreas de passagem, sem a peça de convênios.",
    items: corridorOrder.map((id, i) => item(id, i + 1)),
    updatedAt: NOW,
  },
];

const playback = { showQr: true, showProgress: false, safeAreaPct: 4, dailyReloadHour: 4, fit: "contain" };
const screens = [
  {
    id: "tv-recepcao",
    slug: "recepcao-horizontal",
    name: "Recepção · TV horizontal",
    unitId: "uort-salvador",
    location: "Recepção principal",
    orientation: "horizontal",
    resolution: { width: 1920, height: 1080 },
    playlistId: "pl-institucional",
    scheduleRules: [],
    status: "ativa",
    refreshIntervalSec: 120,
    playback,
    notes: "",
  },
  {
    id: "tv-corredor",
    slug: "corredor-vertical",
    name: "Corredor · TV vertical",
    unitId: "uort-salvador",
    location: "Corredor dos consultórios",
    orientation: "vertical",
    resolution: { width: 1080, height: 1920 },
    playlistId: "pl-corredor",
    scheduleRules: [],
    status: "ativa",
    refreshIntervalSec: 120,
    playback: { ...playback, showQr: false },
    notes: "QR Code desativado: distância de leitura inadequada no corredor.",
  },
  {
    id: "tv-espera",
    slug: "espera-horizontal",
    name: "Sala de espera · TV horizontal",
    unitId: "uort-salvador",
    location: "Sala de espera",
    orientation: "horizontal",
    resolution: { width: 1920, height: 1080 },
    playlistId: "pl-institucional",
    scheduleRules: [],
    status: "ativa",
    refreshIntervalSec: 120,
    playback,
    notes: "",
  },
];

const campaigns = [
  {
    id: "novembro-azul-2026",
    name: "Novembro Azul 2026",
    description: "Campanha demonstrativa de apoio institucional. Confirme com a UORT antes de manter.",
    category: "data-comemorativa",
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
    priority: 5,
    pieceIds: ["campanha-novembro-azul"],
    unitIds: ["uort-salvador"],
    screenIds: [],
    orientations: ["horizontal", "vertical"],
    mode: "intercalar",
    interval: 5,
    accentColor: "#3B82C4",
    updatedAt: NOW,
  },
  {
    id: "prevencao-quedas-2026",
    name: "Prevenção de quedas (programada)",
    description: "Campanha demonstrativa agendada para dezembro. Só entra na reprodução depois de aprovada e publicada.",
    category: "prevencao",
    startDate: "2026-12-01",
    endDate: "2026-12-20",
    dailyStart: "07:00",
    dailyEnd: "19:00",
    weekdays: [1, 2, 3, 4, 5, 6],
    enabled: true,
    priority: 6,
    pieceIds: ["campanha-prevencao-quedas"],
    unitIds: ["uort-salvador"],
    screenIds: ["tv-recepcao", "tv-espera"],
    orientations: ["horizontal", "vertical"],
    mode: "bloco",
    interval: 4,
    accentColor: "#178C9C",
    updatedAt: NOW,
  },
];

const insurerIds = [
  ["asfeb-saude", "ASFEB"],
  ["unimed-cnu", "CNU – Central Nacional Unimed"],
  ["sulamerica", "SulAmérica"],
  ["proasa", "Proasa"],
  ["saude-caixa", "Saúde Caixa"],
  ["postal-saude", "Postal Saúde"],
  ["seguros-unimed", "Seguros Unimed"],
  ["geap", "GEAP"],
  ["saude-para-todos", "Cartão Saúde Para Todos"],
  ["planassiste", "PlanAssiste"],
  ["petrobras", "Petrobras"],
  ["prosocial", "ProSocial"],
  ["nordeste-saude", "Nordeste Saúde"],
];

const settings = {
  clinic: {
    name: "UORT Ortopedia e Traumatologia",
    shortName: "UORT",
    tagline: "Movimento em todas as fases da vida.",
    institutionalMessage: "Referência em Ortopedia e Traumatologia em Salvador.",
    legalName: "",
    cnpj: "",
  },
  brand: {
    logoColorId: "logo-uort",
    logoWhiteId: "logo-uort-branco",
    colors: {
      petrol: "#0B252C",
      deep: "#0C5E6B",
      teal: "#178C9C",
      cyan: "#00C2CB",
      pale: "#E6F3F5",
      mist: "#F7FAFA",
      ink: "#0B252C",
    },
    fonts: { display: "Onest", body: "Figtree" },
  },
  contact: {
    phone: "(71) 3011-1719",
    phoneE164: "+557130111719",
    whatsapp: "(71) 99993-0498",
    whatsappNumber: "5571999930498",
    whatsappMessage: "Olá! Vi a TV da UORT e gostaria de agendar uma consulta.",
    email: "",
  },
  links: { site: "https://www.uort.com.br/", instagram: "https://www.instagram.com/clinicauort/", scheduling: "" },
  mainUnitId: "uort-salvador",
  medical: {
    clinicRegistration: "",
    technicalDirector: "",
    technicalDirectorCrm: "",
    technicalDirectorRqe: "",
    showOnPieces: false,
  },
  urgentCare: {
    name: "Pronto Atendimento Ortopédico",
    hours: [
      { label: "Segunda a sexta", weekdays: [1, 2, 3, 4, 5], open: "07:00", close: "19:00" },
      { label: "Sábado", weekdays: [6], open: "07:00", close: "13:00" },
    ],
    exceptions: [],
    note: "",
    noAppointmentNote: "Não é preciso agendar durante o horário de funcionamento.",
  },
  appointments: { hours: [], note: "Horário das consultas agendadas: a confirmar com a UORT." },
  insurers: insurerIds.map(([id, name]) => ({ id, name, logoMediaId: `convenio-${id}`, active: true })),
  insurerNote: "A cobertura pode variar conforme o plano e o tipo de atendimento. Confirme no agendamento.",
  contingency: { title: "UORT Ortopedia e Traumatologia", message: "Movimento em todas as fases da vida." },
  playback: { defaultDurationSec: 8, defaultTransition: "fade", refreshIntervalSec: 120, timezone: "America/Bahia" },
};

const units = [
  {
    id: "uort-salvador",
    name: "UORT Salvador",
    slug: "salvador",
    building: "Centro Empresarial Thomé de Souza",
    street: "Av. Antônio Carlos Magalhães, 3244",
    complement: "Salas 616 e 617",
    district: "Caminho das Árvores",
    city: "Salvador",
    state: "BA",
    zip: "",
    timezone: "America/Bahia",
    active: true,
    addressConfirmed: true,
  },
];

const data = { schemaVersion: 1, settings, units, screens, playlists, pieces, campaigns, media };

// A versão publicada não inclui o que ainda depende de aprovação (campanha de dezembro e personagem).
const draftOnly = new Set(["campanha-prevencao-quedas", "personagem-maia"]);
const publishedData = {
  ...data,
  pieces: pieces.filter((p) => !draftOnly.has(p.id)),
  campaigns: campaigns.filter((c) => c.id !== "prevencao-quedas-2026"),
};

const store = {
  version: 1,
  versionId: "v1-inicial",
  publishedAt: NOW,
  data: publishedData,
  history: [
    {
      version: 1,
      versionId: "v1-inicial",
      publishedAt: NOW,
      publishedBy: "Configuração inicial",
      notes: "Programação demonstrativa inicial. Conteúdos clínicos aguardando revisão da UORT.",
      scope: { screenIds: screens.map((s) => s.id), campaigns: true, settings: true },
    },
  ],
};
const drafts = { revision: 1, publishedRevision: 1, updatedAt: NOW, updatedBy: "Configuração inicial", basedOnVersion: 1, data };

fs.mkdirSync(path.join(root, "data"), { recursive: true });
fs.writeFileSync(storePath, JSON.stringify(store, null, 2) + "\n");
fs.writeFileSync(draftsPath, JSON.stringify(drafts, null, 2) + "\n");
console.log(`OK: ${pieces.length} peças, ${playlists.length} playlists, ${screens.length} telas, ${campaigns.length} campanhas, ${media.length} mídias.`);
