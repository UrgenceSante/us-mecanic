import { DialogContentText } from "@mui/material";
import { useState } from "react";
import AmountField from "../../../shared/components/AmountField";
import FormDialog from "../../../shared/components/FormDialog";
import { parseAmount } from "../../../shared/format/parseAmount";
import useFormErrors from "../../../shared/hooks/useFormErrors";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import type { Intervention } from "../types/intervention";

interface EditAmountDialogProps {
  intervention: Intervention;
  submitting: boolean;
  error: string | null;
  /** null = vider le montant. */
  onSubmit: (amount: number | null) => void;
  onClose: () => void;
}

/** Petit dialogue de modification du montant d'une intervention (champ vide = montant retiré). */
export default function EditAmountDialog({ intervention, submitting, error, onSubmit, onClose }: EditAmountDialogProps) {
  const [amount, setAmount] = useState(intervention.amount == null ? "" : String(intervention.amount).replace(".", ","));
  const { errors, validate, clear } = useFormErrors<"amount">();

  const handleSubmit = () => {
    const parsed = parseAmount(amount);
    if (validate({ amount: parsed.error })) onSubmit(parsed.value);
  };

  return (
    <FormDialog
      title="Modifier le montant"
      submitLabel="Enregistrer"
      maxWidth="xs"
      submitting={submitting}
      error={error}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <DialogContentText>
        Intervention du {formatDateOnly(intervention.date)} ({intervention.work})
      </DialogContentText>
      <AmountField
        name="amount"
        errorText={errors.amount}
        value={amount}
        onChange={(value) => {
          setAmount(value);
          clear("amount");
        }}
        hint="Laisser vide pour retirer le montant"
      />
    </FormDialog>
  );
}
