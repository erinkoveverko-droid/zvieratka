import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMPTY_DATA, type AppData } from './types';

const KEY = 'zvieratka:v1';

export async function loadData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as AppData;
    if (parsed.version !== 1) return EMPTY_DATA;
    return { ...EMPTY_DATA, ...parsed };
  } catch {
    return EMPTY_DATA;
  }
}

export async function saveData(data: AppData) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Uloženie zlyhalo — appka beží ďalej, skúsi to pri ďalšej zmene.
  }
}
