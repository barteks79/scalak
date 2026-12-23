export const roles = {
  customer: { name: "Klient", note: "Zamawia i widzi swoje zamówienia" },
  admin: { name: "Administrator", note: "Widzi zamówienia wszystkich klientów" },
};
export type Role = keyof typeof roles;

/**
 * Konta pokazowe. Hasła są celowo jawne: formularz logowania sam je wpisuje, żeby każdy mógł obejrzeć sklep z obu stron.
 * Dlatego po zalogowaniu nie może być widać niczego poufnego.
 */
export const demoAccounts: Record<Role, { name: string; email: string; password: string }> = {
  customer: { name: "Jan Kowalski", email: "klient@scalak.example", password: "scalak-klient-2026" },
  admin: { name: "Anna Nowak", email: "admin@scalak.example", password: "scalak-demo-2026" },
};
