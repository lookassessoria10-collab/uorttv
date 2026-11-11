import type { FC } from "react";
import type { InstitutionalContext, RenderPiece } from "@/types";

export interface TemplateProps {
  p: RenderPiece;
  ctx: InstitutionalContext;
  /** Largura e altura do palco de referência, em px. */
  W: number;
  H: number;
  /** Margem de segurança (overscan + respiro), em px. */
  pad: number;
  /** Duração efetiva da peça, em segundos. */
  dur: number;
  /** Chamado quando a peça não consegue ser exibida (ex.: vídeo incompatível sem pôster). */
  onFail?: (reason: string) => void;
}

export interface TemplateRender {
  horizontal: FC<TemplateProps>;
  vertical: FC<TemplateProps>;
}
