import { Stack, TextField } from "@mui/material";
import CompanyFilter from "./CompanyFilter";
import EventTypeFilter from "./EventTypeFilter";
import { LABEL_MAX_LENGTH, type PushSettings } from "../types/push";

interface DeviceSettingsFormProps {
  value: PushSettings;
  onChange: (value: PushSettings) => void;
  /** Mode « sélection de sociétés » (vrai si l'abonnement filtre des sociétés). */
  selecting: boolean;
  onSelectingChange: (selecting: boolean) => void;
}

/** Libellé de l'appareil, types d'alerte et sociétés suivies. */
export default function DeviceSettingsForm({
  value,
  onChange,
  selecting,
  onSelectingChange,
}: DeviceSettingsFormProps) {
  return (
    <Stack gap={2}>
      <TextField
        label="Libellé de l'appareil (facultatif)"
        placeholder="iPad atelier"
        value={value.label}
        onChange={(e) => onChange({ ...value, label: e.target.value })}
        slotProps={{ htmlInput: { maxLength: LABEL_MAX_LENGTH } }}
        helperText={`${value.label.length} / ${LABEL_MAX_LENGTH}`}
      />
      <EventTypeFilter
        value={value.eventTypes}
        onChange={(eventTypes) => onChange({ ...value, eventTypes })}
      />
      <CompanyFilter
        value={value.companyIds}
        onChange={(companyIds) => onChange({ ...value, companyIds })}
        selecting={selecting}
        onSelectingChange={onSelectingChange}
      />
    </Stack>
  );
}
