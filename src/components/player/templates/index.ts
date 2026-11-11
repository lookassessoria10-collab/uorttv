import type { TemplateId } from "@/types";
import type { TemplateRender } from "./types";
import abertura from "./abertura";
import prontoAtendimento from "./pronto-atendimento";
import especialidade from "./especialidade";
import tratamentos from "./tratamentos";
import orientacao from "./orientacao";
import institucional from "./institucional";
import mensagem from "./mensagem";
import movimento from "./movimento";
import convenios from "./convenios";
import campanha from "./campanha";
import agendamento from "./agendamento";
import { artePronta, personagem, video } from "./midia";

export const TEMPLATE_RENDERERS: Record<TemplateId, TemplateRender> = {
  abertura,
  "pronto-atendimento": prontoAtendimento,
  especialidade,
  tratamentos,
  orientacao,
  institucional,
  mensagem,
  movimento,
  convenios,
  campanha,
  agendamento,
  video,
  "arte-pronta": artePronta,
  personagem,
};

export type { TemplateProps } from "./types";
