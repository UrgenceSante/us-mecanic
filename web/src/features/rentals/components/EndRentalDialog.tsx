import { DialogContentText } from "@mui/material";
import { useState } from "react";
import FormDialog from "../../../shared/components/FormDialog";
import FrenchDateField from "../../../shared/components/FrenchDateField";
import useFormErrors from "../../../shared/hooks/useFormErrors";
import { todayLocalIso } from "../../mileage/types/date";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import { rentalFieldError } from "../api/rentalErrors";
import type { Rental } from "../types/rental";

interface EndRentalDialogProps {
  rental: Rental;
  submitting: boolean;
  error: unknown;
  onConfirm: (endDate: string) => void;
  onClose: () => void;
}

/** Terminer une location : date de fin proposée au jour même, modifiable. */
export default function EndRentalDialog({ rental, submitting, error, onConfirm, onClose }: EndRentalDialogProps) {
  const [endDate, setEndDate] = useState(todayLocalIso());
  const { validate, clear, fieldProps } = useFormErrors<"endDate">();
  const failure = rentalFieldError(error);
  const onField = failure?.field === "endDate";

  const handleSubmit = () => {
    if (validate({ endDate: endDate === "" && "Indiquez la date de fin" })) onConfirm(endDate);
  };

  const props = fieldProps("endDate");
  return (
    <FormDialog
      title="Terminer la location"
      submitLabel="Terminer"
      maxWidth="xs"
      submitting={submitting}
      error={failure && !onField ? failure.message : null}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <DialogContentText>
        Location à {rental.tenant.name} depuis le {formatDateOnly(rental.startDate)}.
      </DialogContentText>
      <FrenchDateField
        layout="form"
        label="Date de fin"
        required
        value={endDate}
        onChange={(value) => {
          setEndDate(value);
          clear("endDate");
        }}
        {...props}
        error={props.error || onField}
        helperText={props.helperText ?? (onField ? failure?.message : undefined)}
      />
    </FormDialog>
  );
}
