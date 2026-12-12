import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { IconButton, Paper, Stack, Typography } from "@mui/material";
import Amount from "../../../shared/components/Amount";
import ExpenseStatusChips from "./ExpenseStatusChips";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import InvoiceActions from "../../documents/components/InvoiceActions";
import { canAttachInvoice, isManualExpense, type Expense } from "../types/expense";

interface ExpenseCardsProps {
  vehicleId: string;
  expenses: Expense[];
  /** Faux : véhicule sorti du parc, aucune action. */
  editable: boolean;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

const touchTarget = { width: 44, height: 44 };

/** Rendu mobile : une dépense par carte empilée. */
export default function ExpenseCards({ vehicleId, expenses, editable, onEdit, onDelete }: ExpenseCardsProps) {
  return (
    <Stack gap={1}>
      {expenses.map((expense) => (
        <Paper key={expense.id} variant="outlined" sx={{ padding: 1.5, color: expense.isPlanned ? "text.secondary" : undefined }} data-testid="expense-card">
          <Stack direction="row" alignItems="flex-start" gap={1}>
            <Stack flexGrow={1} gap={0.5} minWidth={0}>
              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                <Amount value={expense.amount} fontWeight="bold" />
                <ExpenseStatusChips expense={expense} />
              </Stack>
              <Typography variant="body2">
                {formatDateOnly(expense.date)} · {expense.categoryName ?? "Sans catégorie"}
              </Typography>
              {expense.label && (
                <Typography variant="body2" color="text.secondary">
                  {expense.label}
                </Typography>
              )}
              <InvoiceActions
                vehicleId={vehicleId}
                target={{ kind: "expense", id: expense.id }}
                date={formatDateOnly(expense.date)}
                documentCount={expense.documentCount}
                canAdd={canAttachInvoice(expense)}
              />
            </Stack>
            {editable && isManualExpense(expense) && (
              <Stack direction="row" sx={{ marginTop: -0.5, marginRight: -0.5 }}>
                <IconButton sx={touchTarget} aria-label={`Modifier la dépense du ${formatDateOnly(expense.date)}`} onClick={() => onEdit(expense)}>
                  <EditIcon />
                </IconButton>
                <IconButton sx={touchTarget} aria-label={`Supprimer la dépense du ${formatDateOnly(expense.date)}`} onClick={() => onDelete(expense)}>
                  <DeleteIcon />
                </IconButton>
              </Stack>
            )}
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
