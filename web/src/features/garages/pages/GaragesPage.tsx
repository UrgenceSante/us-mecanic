import AdminListPage from "../../../shared/components/AdminListPage";
import { useCreateGarage, useDeactivateGarage, useReactivateGarage, useGarages, useRenameGarage } from "../api/garageQueries";
import { garageErrorMessage } from "../api/garageErrors";
import GarageNameDialog from "../components/GarageNameDialog";

export default function GaragesPage() {
  return (
    <AdminListPage
      title="Garages"
      info="Un garage désactivé n'est plus proposé à la saisie mais reste affiché sur les interventions existantes."
      items={useGarages(true)}
      errorMessage={garageErrorMessage}
      labels={{
        definite: "le garage",
        empty: "Aucun garage.",
        added: "Garage ajouté",
        renamed: "Garage renommé",
        subject: "Garage",
        deactivateDetail: "mais restera affiché sur les interventions existantes",
      }}
      create={useCreateGarage()}
      rename={useRenameGarage()}
      deactivate={useDeactivateGarage()}
      reactivate={useReactivateGarage()}
      renderNameDialog={(props) => <GarageNameDialog {...props} />}
    />
  );
}
