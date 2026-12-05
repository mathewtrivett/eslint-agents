export interface Inventory {
  available(sku: string): number;
  restock(sku: string, quantity: number): void;
}

export function createInventory(stock: Record<string, number>): Inventory {
  const levels = new Map(Object.entries(stock));
  return {
    available: (sku) => levels.get(sku) ?? 0,
    restock: (sku, quantity) => {
      levels.set(sku, (levels.get(sku) ?? 0) + quantity);
    },
  };
}
