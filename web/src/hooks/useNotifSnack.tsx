import { useSnackbar } from "notistack";

export default function useNotifSnack() {
  const { enqueueSnackbar } = useSnackbar();

  const notifySuccess = (msg: string) =>
    enqueueSnackbar(msg, { variant: "success" });
  const notifyError = (msg: string) =>
    enqueueSnackbar(msg, { variant: "error" });
  const notifyWarning = (msg: string, autoHideDuration?: number) =>
    enqueueSnackbar(msg, { variant: "warning", autoHideDuration });

  return { notifyError, notifySuccess, notifyWarning };
}
