import {
  Checkbox,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
} from "@mui/material";
import { PUSH_EVENT_TYPES, type PushEventType } from "../types/push";

interface EventTypeFilterProps {
  value: PushEventType[];
  onChange: (value: PushEventType[]) => void;
}

/** Types d'événement suivis : au moins un doit rester coché. */
export default function EventTypeFilter({
  value,
  onChange,
}: EventTypeFilterProps) {
  const toggle = (type: PushEventType) =>
    onChange(
      value.includes(type) ? value.filter((t) => t !== type) : [...value, type],
    );

  return (
    <FormGroup>
      <FormLabel component="legend">Types d'alerte</FormLabel>
      {PUSH_EVENT_TYPES.map((t) => (
        <FormControlLabel
          key={t.value}
          label={t.label}
          control={
            <Checkbox
              checked={value.includes(t.value)}
              onChange={() => toggle(t.value)}
            />
          }
        />
      ))}
      {value.length === 0 && (
        <FormHelperText error>Cochez au moins un type d'alerte.</FormHelperText>
      )}
    </FormGroup>
  );
}
