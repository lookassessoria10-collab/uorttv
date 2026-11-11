"use client";
import { Building2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Unit } from "@/types";
import { useAdmin } from "@/components/admin/store";
import { Field, PageHeader, Pill, Section, Select, TextInput, Toggle, useFeedback } from "@/components/admin/ui";
import { newUnit } from "@/lib/factories";
import { unitAddressLines } from "@/lib/manifest";
import { cn, slugify } from "@/lib/utils";

const TIMEZONES = ["America/Bahia", "America/Sao_Paulo", "America/Recife", "America/Fortaleza", "America/Maceio", "America/Belem", "America/Manaus", "America/Cuiaba"];

export default function UnidadesPage() {
  const { working, update } = useAdmin();
  const { confirm, toast } = useFeedback();
  const [selected, setSelected] = useState(working.units[0]?.id ?? "");
  const unit = working.units.find((u) => u.id === selected);

  const set = (fn: (u: Unit) => void) =>
    update((d) => {
      const u = d.units.find((x) => x.id === selected);
      if (u) fn(u);
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unidades"
        subtitle="Locais da UORT. Cada unidade pode ter várias TVs. O endereço só aparece nas peças depois de confirmado."
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              const u = newUnit(working);
              update((d) => void d.units.push(u));
              setSelected(u.id);
            }}
          >
            <Plus size={16} /> Nova unidade
          </button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {working.units.map((u) => (
            <button
              key={u.id}
              onClick={() => setSelected(u.id)}
              className={cn("card flex w-full items-center gap-3 p-4 text-left transition", selected === u.id ? "ring-2 ring-teal" : "hover:bg-mist")}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pale text-deep">
                <Building2 size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{u.name}</span>
                <span className="text-[12.5px] text-muted">{working.screens.filter((s) => s.unitId === u.id).length} TV(s)</span>
              </span>
              {!u.active && <Pill tone="neutral">Inativa</Pill>}
            </button>
          ))}
        </div>
        {unit && (
          <Section
            title={unit.name}
            actions={
              <button
                className="btn btn-danger btn-sm"
                disabled={working.screens.some((s) => s.unitId === unit.id) || working.settings.mainUnitId === unit.id}
                title="Só é possível excluir unidades sem TVs e que não sejam a unidade principal"
                onClick={async () => {
                  if (!(await confirm({ title: "Excluir unidade?", text: `“${unit.name}” será removida do rascunho.`, danger: true, confirmLabel: "Excluir" }))) return;
                  update((d) => {
                    d.units = d.units.filter((u) => u.id !== unit.id);
                    d.campaigns.forEach((c) => (c.unitIds = c.unitIds.filter((x) => x !== unit.id)));
                  });
                  setSelected(working.units[0]?.id ?? "");
                  toast("Unidade removida do rascunho.");
                }}
              >
                <Trash2 size={14} /> Excluir
              </button>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome">
                <TextInput value={unit.name} onChange={(e) => set((u) => void (u.name = e.target.value))} />
              </Field>
              <Field label="Identificador">
                <TextInput value={unit.slug} onChange={(e) => set((u) => void (u.slug = slugify(e.target.value)))} />
              </Field>
              <Field label="Edifício / centro empresarial" className="sm:col-span-2">
                <TextInput value={unit.building} onChange={(e) => set((u) => void (u.building = e.target.value))} />
              </Field>
              <Field label="Logradouro e número">
                <TextInput value={unit.street} onChange={(e) => set((u) => void (u.street = e.target.value))} />
              </Field>
              <Field label="Complemento">
                <TextInput value={unit.complement} onChange={(e) => set((u) => void (u.complement = e.target.value))} />
              </Field>
              <Field label="Bairro">
                <TextInput value={unit.district} onChange={(e) => set((u) => void (u.district = e.target.value))} />
              </Field>
              <div className="grid grid-cols-[1fr_80px] gap-3">
                <Field label="Cidade">
                  <TextInput value={unit.city} onChange={(e) => set((u) => void (u.city = e.target.value))} />
                </Field>
                <Field label="UF">
                  <TextInput maxLength={2} value={unit.state} onChange={(e) => set((u) => void (u.state = e.target.value.toUpperCase()))} />
                </Field>
              </div>
              <Field label="CEP">
                <TextInput value={unit.zip} onChange={(e) => set((u) => void (u.zip = e.target.value))} />
              </Field>
              <Field label="Fuso horário">
                <Select value={unit.timezone} onChange={(e) => set((u) => void (u.timezone = e.target.value))} options={TIMEZONES.map((t) => ({ value: t, label: t }))} />
              </Field>
              <div className="sm:col-span-2">
                <Toggle checked={unit.addressConfirmed} onChange={(v) => set((u) => void (u.addressConfirmed = v))} label="Endereço confirmado pela UORT" hint="Somente endereços confirmados aparecem nas peças (ex.: chamada para agendamento)." />
                <Toggle checked={unit.active} onChange={(v) => set((u) => void (u.active = v))} label="Unidade ativa" />
              </div>
            </div>
            <div className="mt-4 rounded-2xl bg-mist p-4 text-[13.5px]">
              <p className="label">Como aparece nas TVs</p>
              {unit.addressConfirmed ? unitAddressLines(unit).map((l, i) => <p key={i}>{l}</p>) : <p className="text-muted">Endereço oculto até ser confirmado.</p>}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
