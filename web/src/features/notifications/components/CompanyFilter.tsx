import {
  Checkbox,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
} from "@mui/material";
import { useCompanies } from "../../companies/api/companyQueries";

interface CompanyFilterProps {
  /** Vide = toutes les sociétés. */
  value: string[];
  onChange: (value: string[]) => void;
  /** Mode « Sélection » choisi, même sans société cochée encore. */
  selecting: boolean;
  onSelectingChange: (selecting: boolean) => void;
}

/** Sociétés suivies : « Toutes » (défaut) ou une sélection de sociétés actives. */
export default function CompanyFilter({
  value,
  onChange,
  selecting,
  onSelectingChange,
}: CompanyFilterProps) {
  const companies = useCompanies(false);
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((c) => c !== id) : [...value, id],
    );

  return (
    <FormGroup>
      <FormLabel id="company-filter-label">Sociétés suivies</FormLabel>
      <RadioGroup
        aria-labelledby="company-filter-label"
        value={selecting ? "selection" : "all"}
        onChange={(e) => {
          const next = e.target.value === "selection";
          onSelectingChange(next);
          if (!next) onChange([]);
        }}
      >
        <FormControlLabel
          value="all"
          control={<Radio />}
          label="Toutes les sociétés"
        />
        <FormControlLabel
          value="selection"
          control={<Radio />}
          label="Seulement certaines sociétés"
        />
      </RadioGroup>
      {selecting &&
        (companies.data ?? []).map((c) => (
          <FormControlLabel
            key={c.id}
            sx={{ ml: 3 }}
            label={c.name}
            control={
              <Checkbox
                checked={value.includes(c.id)}
                onChange={() => toggle(c.id)}
              />
            }
          />
        ))}
      {selecting && value.length === 0 && (
        <FormHelperText error>Cochez au moins une société.</FormHelperText>
      )}
    </FormGroup>
  );
}
