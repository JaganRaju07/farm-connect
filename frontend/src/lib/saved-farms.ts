export interface SavedFarm {
  id: string;
  name: string;
  city: string;
}

export const SAVED_FARMS_KEY = 'farmconnect_saved_farms';
export const SAVED_FARMS_CHANGE_EVENT = 'farmconnect:saved-farms-change';

function isSavedFarm(value: unknown): value is SavedFarm {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('id' in value) ||
    !('name' in value) ||
    !('city' in value)
  ) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.city === 'string'
  );
}

export function getSavedFarms(): SavedFarm[] {
  const saved = localStorage.getItem(SAVED_FARMS_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error('Saved farms data must be a list.');
  }

  return parsed.filter(isSavedFarm);
}

export function saveFarm(farm: SavedFarm): void {
  const farms = getSavedFarms().filter(savedFarm => savedFarm.id !== farm.id);
  localStorage.setItem(SAVED_FARMS_KEY, JSON.stringify([...farms, farm]));
  window.dispatchEvent(new Event(SAVED_FARMS_CHANGE_EVENT));
}

export function removeSavedFarm(farmId: string): void {
  const farms = getSavedFarms().filter(farm => farm.id !== farmId);
  localStorage.setItem(SAVED_FARMS_KEY, JSON.stringify(farms));
  window.dispatchEvent(new Event(SAVED_FARMS_CHANGE_EVENT));
}
