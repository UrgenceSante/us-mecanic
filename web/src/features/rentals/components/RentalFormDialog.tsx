import { useState } from "react";
import FormDialog from "../../../shared/components/FormDialog";
import FrenchDateField from "../../../shared/components/FrenchDateField";
import useFormErrors from "../../../shared/hooks/useFormErrors";
import CompanySelect from "../../companies/components/CompanySelect";
import { rentalFieldError } from "../api/rentalErrors";
import type { Rental, RentalInput } from "../types/rental";

interface RentalFormDialogProps {
  /** Location à modifier ; absente pour un ajout. */
  rental?: Rental;
  /** Propriétaire du véhicule, exclu des locataires proposés. */
  ownerId?: string;
  submitting: boolean;
  error: unknown;
  onSubmit: (input: RentalInput) => void;
  onClose: () => void;
}

type Field = "tenant" | "startDate" | "endDate";

export default function RentalFormDialog({ rental, ownerId, submitting, error, onSubmit, onClose }: RentalFormDialogProps) {
  const [tenantId, setTenantId] = useState(rental?.tenant.id ?? "");
  const [startDate, setStartDate] = useState(rental?.startDate ?? "");
  const [endDate, setEndDate] = useState(rental?.endDate ?? "");
  const { errors, validate, clear } = useFormErrors<Field>();
  const failure = rentalFieldError(error);

  // Erreur de validation locale d'abord, sinon celle renvoyée par l'API pour ce champ.
  const fieldProps = (field: Field, hint?: string) => {
    const message = errors[field] ?? (failure?.field === field ? failure.message : undefined);
    return { name: field, error: message !== undefined, helperText: message ?? hint };
  };

  const handleSubmit = () => {
    const valid = validate({
      tenant: tenantId === "" && "Choisissez une société",
      startDate: startDate === "" && "Indiquez la date de début",
    });
    if (valid) onSubmit({ tenantCompanyId: tenantId, startDate, endDate: endDate || null });
  };

  return (
    <FormDialog
      title={rental ? "Modifier la location" : "Ajouter une location"}
      submitLabel={rental ? "Enregistrer" : "Ajouter"}
      submitting={submitting}
      error={failure?.field === "general" ? failure.message : null}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <CompanySelect
        label="Société locataire"
        required
        value={tenantId}
        onChange={(id) => {
          setTenantId(id);
          clear("tenant");
        }}
        emptyLabel="Choisir une société"
        allowEmpty={false}
        excludeId={ownerId}
        current={rental?.tenant}
        {...fieldProps("tenant")}
      />
      <FrenchDateField
        layout="form"
        label="Date de début"
        required
        value={startDate}
        onChange={(value) => {
          setStartDate(value);
          clear("startDate");
        }}
        {...fieldProps("startDate")}
      />
      <FrenchDateField
        layout="form"
        label="Date de fin (facultative)"
        value={endDate}
        onChange={setEndDate}
        {...fieldProps("endDate", "Laissez vide si la fin n'est pas connue")}
      />
    </FormDialog>
  );
}
