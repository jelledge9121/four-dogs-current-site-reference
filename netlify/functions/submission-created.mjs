// Native Netlify event function. The platform authenticates submission-created events.
import config from "../../src/data/christmas/active.mjs";
export async function handler(event) {
  const payload = JSON.parse(event.body || "{}").payload;
  const ok = { statusCode: 204, body: "" };
  if (
    !payload ||
    payload.form_name !== "doggone-christmas-bingo-entry-" + config.year
  )
    return ok;
  const data = payload.data || {};
  const received = Date.parse(payload.created_at);
  if (
    !config.rulesApproved ||
    data.preview === "yes" ||
    data.newsletter !== "yes" ||
    data.eligible !== "yes" ||
    data.completed !== "yes" ||
    data["bot-field"] ||
    !Number.isFinite(received) ||
    received < Date.parse(config.opens) ||
    received >= Date.parse(config.closesExclusive)
  )
    return ok;
  const token = process.env.MAILERLITE_API_TOKEN,
    group = process.env.MAILERLITE_NEWSLETTER_GROUP_ID;
  if (!token || !group)
    throw Error(
      "Newsletter configuration missing. Reconcile consent from the private Forms export.",
    );
  const response = await fetch(
    "https://connect.mailerlite.com/api/subscribers",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: data.email, groups: [group] }),
    },
  );
  if (!response.ok)
    throw Error("Newsletter sync returned HTTP " + response.status);
  // Never log names, email addresses, tokens or provider response bodies.
  const subscriber = (await response.json()).data;
  console.info(
    subscriber?.status === "active"
      ? "christmas_newsletter_active"
      : "christmas_newsletter_sync_received",
    config.year,
  );
  return ok;
}
