import AdminListPage from "../../../shared/components/AdminListPage";
import {
  useCreateVehicleType,
  useDeactivateVehicleType,
  useReactivateVehicleType,
  useRenameVehicleType,
  useVehicleTypes,
} from "../api/vehicleTypeQueries";
import { vehicleTypeErrorMessage } from "../api/vehicleTypeErrors";
import VehicleTypeNameDialog from "../components/VehicleTypeNameDialog";

export default function VehicleTypesPage() {
  return (
    <AdminListPage
      title="Types de véhicule"
      info="Un type désactivé n'est plus proposé pour de nouveaux véhicules mais reste affiché sur ceux qui l'ont déjà."
      items={useVehicleTypes(true)}
      errorMessage={vehicleTypeErrorMessage}
      labels={{
        definite: "le type",
        empty: "Aucun type de véhicule.",
        added: "Type ajouté",
        renamed: "Type renommé",
        subject: "Type",
        deactivateDetail: "mais restera affiché sur les véhicules qui l'ont déjà",
      }}
      create={useCreateVehicleType()}
      rename={useRenameVehicleType()}
      deactivate={useDeactivateVehicleType()}
      reactivate={useReactivateVehicleType()}
      renderNameDialog={(props) => <VehicleTypeNameDialog {...props} />}
    />
  );
}
