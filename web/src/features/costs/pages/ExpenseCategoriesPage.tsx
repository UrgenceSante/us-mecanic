import AdminListPage from "../../../shared/components/AdminListPage";
import {
  useCreateExpenseCategory,
  useDeactivateExpenseCategory,
  useReactivateExpenseCategory,
  useExpenseCategories,
  useRenameExpenseCategory,
} from "../api/expenseCategoryQueries";
import { expenseCategoryErrorMessage } from "../api/expenseCategoryErrors";
import ExpenseCategoryNameDialog from "../components/ExpenseCategoryNameDialog";

export default function ExpenseCategoriesPage() {
  return (
    <AdminListPage
      title="Catégories de dépense"
      info="Une catégorie désactivée n'est plus proposée à la saisie mais reste affichée sur les dépenses existantes."
      items={useExpenseCategories(true)}
      errorMessage={expenseCategoryErrorMessage}
      labels={{
        definite: "la catégorie",
        feminine: true,
        empty: "Aucune catégorie.",
        added: "Catégorie ajoutée",
        renamed: "Catégorie renommée",
        subject: "Catégorie",
        deactivateDetail: "mais restera affichée sur les dépenses existantes",
      }}
      create={useCreateExpenseCategory()}
      rename={useRenameExpenseCategory()}
      deactivate={useDeactivateExpenseCategory()}
      reactivate={useReactivateExpenseCategory()}
      renderNameDialog={(props) => <ExpenseCategoryNameDialog {...props} />}
    />
  );
}
