import AdminListPage from "../../../shared/components/AdminListPage";
import {
  useCreateProblemReference,
  useDeactivateProblemReference,
  useReactivateProblemReference,
  useProblemReferences,
  useRenameProblemReference,
} from "../api/problemReferenceQueries";
import { problemReferenceErrorMessage } from "../api/problemReferenceErrors";
import type { ProblemReferenceConfig } from "../types/problemReference";
import ReferenceNameDialog from "./ReferenceNameDialog";

export default function ReferenceAdminPanel({ config }: { config: ProblemReferenceConfig }) {
  const { kind } = config;
  return (
    <AdminListPage
      items={useProblemReferences(kind, true)}
      errorMessage={(error) => problemReferenceErrorMessage(error, config)}
      labels={{
        definite: config.definite,
        feminine: config.feminine,
        empty: "Aucune valeur.",
        added: "Valeur ajoutée",
        renamed: "Valeur renommée",
      }}
      create={useCreateProblemReference(kind)}
      rename={useRenameProblemReference(kind)}
      deactivate={useDeactivateProblemReference(kind)}
      reactivate={useReactivateProblemReference(kind)}
      renderNameDialog={(props) => (
        <ReferenceNameDialog singular={config.singular} feminine={config.feminine} definite={config.definite} {...props} />
      )}
    />
  );
}
