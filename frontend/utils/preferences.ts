import AsyncStorage from '@react-native-async-storage/async-storage';

const INPUT_MODE_KEY = 'pocketpilot:inputMode';

export type InputModePreference = 'manual' | 'voice';

export async function getInputModePreference(): Promise<InputModePreference> {
  const value = await AsyncStorage.getItem(INPUT_MODE_KEY);
  return value === 'voice' ? 'voice' : 'manual';
}

export async function setInputModePreference(value: InputModePreference) {
  await AsyncStorage.setItem(INPUT_MODE_KEY, value);
}
