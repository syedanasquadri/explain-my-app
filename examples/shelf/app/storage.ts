import * as SecureStore from "expo-secure-store";

export async function saveKeys(accessToken: string, refreshToken: string) {
  await SecureStore.setItemAsync("access", accessToken);
  await SecureStore.setItemAsync("refresh", refreshToken);
}
