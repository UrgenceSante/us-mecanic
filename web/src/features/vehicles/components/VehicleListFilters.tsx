import { MenuItem, TextField } from "@mui/material";
import FilterBar from "../../../shared/components/FilterBar";
import { countActiveFilters } from "../../../shared/format/countActiveFilters";
import VehicleTypeSelect from "../../vehicle-types/components/VehicleTypeSelect";
import type useVehicleListFilters from "../hooks/useVehicleListFilters";
import { vehicleStatusLabels, type VehicleStatus } from "../types/vehicle";
import VehicleCompanyFilter from "./VehicleCompanyFilter";

type Filters = ReturnType<typeof useVehicleListFilters>;

/** Barre de filtres du parc : « Rechercher » toujours visible, sélecteurs repliables en mobile (voir FilterBar). */
export default function VehicleListFilters({ values, setters }: Pick<Filters, "values" | "setters">) {
  return (
    <FilterBar
      activeCount={countActiveFilters({ status: values.status, type: values.type, owner: values.owner, currentUser: values.currentUser })}
      primary={
        <TextField
          label="Rechercher"
          placeholder="Immatriculation, marque, modèle, n° interne"
          size="small"
          value={values.search}
          onChange={(e) => setters.setSearch(e.target.value)}
          sx={{ flex: { xs: "none", sm: "1 1 240px" }, minWidth: { sm: 240 } }}
        />
      }
    >
      <TextField
        select
        label="Statut"
        size="small"
        value={values.status}
        onChange={(e) => setters.setStatus(e.target.value as VehicleStatus | "")}
        sx={{ minWidth: 170 }}
      >
        <MenuItem value="">Tous</MenuItem>
        {Object.entries(vehicleStatusLabels).map(([value, label]) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      <VehicleTypeSelect value={values.type} onChange={setters.setType} emptyLabel="Tous" includeInactive size="small" minWidth={170} />
      <VehicleCompanyFilter label="Propriétaire" value={values.owner} onChange={setters.setOwner} allowMissing />
      <VehicleCompanyFilter label="Utilisateur actuel" value={values.currentUser} onChange={setters.setCurrentUser} />
    </FilterBar>
  );
}
