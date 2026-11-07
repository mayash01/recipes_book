import { Product, Recipe } from './types';

// Backup to / restore from a JSON file (web version)

export type Backup = {
  app: 'recipe-book';
  version: 1;
  exportedAt: string;
  recipes: Recipe[];
  products: Product[];
};

export async function exportBackup(recipes: Recipe[], products: Product[]) {
  const backup: Backup = {
    app: 'recipe-book',
    version: 1,
    exportedAt: new Date().toISOString(),
    recipes,
    products,
  };
  const date = new Date().toISOString().slice(0, 10);
  const file = new File([JSON.stringify(backup, null, 2)], `recipe-book-${date}.json`, {
    type: 'application/json',
  });

  // On iPhone this opens the share sheet: "Save to Files", WhatsApp, email…
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Recipe Book backup' });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickBackupFile(): Promise<Backup | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        const data = JSON.parse(await file.text());
        if (data?.app !== 'recipe-book' || !Array.isArray(data.recipes)) {
          throw new Error('This is not a Recipe Book backup file.');
        }
        resolve({ ...data, products: data.products ?? [] });
      } catch (error) {
        reject(error instanceof SyntaxError ? new Error('The file could not be read.') : error);
      }
    };
    input.click();
  });
}

// Imported items replace items with the same id; everything else is kept
export function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const ids = new Set(incoming.map((x) => x.id));
  return [...current.filter((x) => !ids.has(x.id)), ...incoming];
}
