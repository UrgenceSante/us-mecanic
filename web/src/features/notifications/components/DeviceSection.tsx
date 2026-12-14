import { Alert, CircularProgress } from "@mui/material";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { pushErrorMessage } from "../api/pushErrors";
import { PermissionDeniedError, useDevicePush } from "../hooks/useDevicePush";
import DevicePanel from "./DevicePanel";

type Mutate<T> = (
  vars: T,
  o: { onSuccess: () => void; onError: (e: unknown) => void },
) => void;

/** Section de l'appareil courant : état d'abonnement, actions et retours à l'utilisateur. */
export default function DeviceSection({
  publicKey,
}: {
  publicKey: string | null;
}) {
  const device = useDevicePush(true, publicKey);
  const { notifySuccess, notifyError } = useNotifSnack();

  const run = <T,>(mutate: Mutate<T>, vars: T, ok: string) =>
    mutate(vars, {
      onSuccess: () => notifySuccess(ok),
      onError: (e) =>
        notifyError(
          e instanceof PermissionDeniedError
            ? "Notifications bloquées par le navigateur."
            : pushErrorMessage(e),
        ),
    });

  const busy =
    device.activate.isPending ||
    device.update.isPending ||
    device.deactivate.isPending ||
    device.test.isPending;

  if (device.loading)
    return (
      <CircularProgress aria-label="Chargement" sx={{ alignSelf: "center" }} />
    );
  if (device.loadError != null)
    return <Alert severity="error">{pushErrorMessage(device.loadError)}</Alert>;

  return (
    <DevicePanel
      key={device.subscription?.id ?? "none"}
      subscription={device.subscription}
      busy={busy}
      onActivate={(s) =>
        run(
          device.activate.mutate,
          s,
          "Notifications activées sur cet appareil.",
        )
      }
      onSave={(s) => run(device.update.mutate, s, "Réglages enregistrés.")}
      onDeactivate={() =>
        run(
          device.deactivate.mutate,
          undefined,
          "Notifications désactivées sur cet appareil.",
        )
      }
      onTest={() =>
        run(device.test.mutate, undefined, "Notification de test envoyée.")
      }
    />
  );
}
