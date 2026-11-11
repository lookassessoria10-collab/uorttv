import type { Media } from "@/types";

/** No painel, as mídias são lidas pelo servidor (inclusive as ainda não implantadas). */
export const adminMediaUrl = (m: Pick<Media, "file">) => `/api/admin/media-file/${m.file.replace(/^media\//, "")}`;
