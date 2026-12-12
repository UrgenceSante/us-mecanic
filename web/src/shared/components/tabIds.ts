/** Identifiant de l'onglet `value` d'un groupe d'onglets `idPrefix` (à donner au `Tab`). */
export const tabId = (idPrefix: string, value: string) => `${idPrefix}-tab-${value}`;
/** Identifiant du panneau de l'onglet `value` (à donner à `aria-controls` du `Tab`). */
export const tabPanelId = (idPrefix: string, value: string) => `${idPrefix}-panel-${value}`;
