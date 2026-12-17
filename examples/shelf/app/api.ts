const API_URL = process.env.EXPO_PUBLIC_API_URL;

export async function sendCard(idToken: string) {
  const reply = await fetch(`${API_URL}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });

  if (!reply.ok) throw new Error("Sign-in failed");
  return reply.json();
}
