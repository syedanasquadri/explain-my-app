import { useState } from "react";
import { Button, Text, View } from "react-native";
import { router } from "expo-router";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { sendCard } from "./api";
import { saveKeys } from "./storage";

export default function Login() {
  const [error, setError] = useState("");

  async function signIn() {
    const answer = await GoogleSignin.signIn();

    if (answer.type === "cancelled") {
      return;
    }

    const { idToken } = answer.data;
    if (!idToken) {
      return setError("Google didn't send an ID. Try again.");
    }

    const session = await sendCard(idToken);

    await saveKeys(session.accessToken, session.refreshToken);

    router.replace(session.isNew ? "/welcome" : "/books");
  }

  return (
    <View>
      <Text>Shelf</Text>
      <Button title="Continue with Google" onPress={signIn} />
      {error ? <Text>{error}</Text> : null}
    </View>
  );
}
