const status = document.querySelector("#status");

google.accounts.id.initialize({
  client_id: window.GOOGLE_CLIENT_ID,
  callback: finishSignIn,
});
google.accounts.id.renderButton(document.querySelector("#google"), { theme: "outline" });

async function finishSignIn({ credential }) {
  const reply = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });

  if (!reply.ok) {
    status.textContent = "We couldn't sign you in.";
    return;
  }
  location.assign("/dinners");
}
