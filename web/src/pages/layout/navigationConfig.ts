export interface NavItem {
  label: string;
  to: string;
  /** Si vrai, seule la route exacte met l'entrée en évidence. */
  end?: boolean;
}

/** Entrées du quotidien, affichées directement dans la barre. */
export const mainNavItems: NavItem[] = [
  { label: "Tableau de bord", to: "/", end: true },
  { label: "Parc", to: "/vehicles" },
  { label: "Coûts", to: "/costs" },
  { label: "Mes notifications", to: "/notifications" },
];

/** Référentiels et pages d'administration, regroupés dans un menu. */
export const adminNavItems: NavItem[] = [
  { label: "Types de véhicule", to: "/vehicle-types" },
  { label: "Types d'échéance", to: "/deadline-types" },
  { label: "Sociétés", to: "/companies" },
  { label: "Garages", to: "/garages" },
  { label: "Catégories de dépense", to: "/expense-categories" },
  { label: "Catégories de document", to: "/document-categories" },
  { label: "Référentiels problèmes", to: "/problem-references" },
  { label: "Appareils abonnés", to: "/notification-subscriptions" },
];

/** Accueil de l'administration, en tête du menu. */
export const adminHomeItem: NavItem = {
  label: "Vue d'ensemble",
  to: "/admin",
  end: true,
};

/** Entrées du menu Administration : l'accueil, puis les référentiels. */
export const adminMenuItems: NavItem[] = [adminHomeItem, ...adminNavItems];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
