/** Nombre de filtres renseignés (valeur non vide), pour le bouton « Filtres (n) ». */
export function countActiveFilters(values: object): number {
  return Object.values(values).filter((v) => v !== undefined && v !== "").length;
}
