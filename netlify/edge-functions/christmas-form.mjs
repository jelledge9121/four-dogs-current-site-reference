// Limit validation to the campaign's form routes. Netlify Forms remains the storage backend.
import campaign from "../../src/data/christmas/active.mjs";
export const config = {
  path: [
    "/christmas-bingo/forms",
    "/christmas-bingo/forms/",
    "/christmas-bingo/entry-received",
    "/christmas-bingo/entry-received/",
    "/christmas-bingo/recommendation-received",
    "/christmas-bingo/recommendation-received/",
  ],
  method: "POST",
};
const message = (text, status) =>
  new Response(
    text + " Return to the Christmas Lights Bingo page to continue.",
    {
      status,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
export default async function guard(request, context) {
  const data = await request
    .clone()
    .formData()
    .catch(() => null);
  if (!data) return message("Please submit the campaign form.", 400);
  const entry =
    data.get("form-name") === "doggone-christmas-bingo-entry-" + campaign.year;
  const recommendation =
    data.get("form-name") ===
    "doggone-christmas-lights-recommendations-" + campaign.year;
  if (!entry && !recommendation) return message("Unknown form.", 400);
  if (data.get("bot-field")) return message("Submission unavailable.", 422);
  const validText = (key, max) => {
    const value = data.get(key);
    return (
      typeof value === "string" &&
      value.trim().length > 0 &&
      value.length <= max
    );
  };
  if (!validText("name", 120) || !validText("city", 100))
    return message("A name and city are required.", 422);
  const email = data.get("email");
  if (
    (entry || email) &&
    !(
      typeof email === "string" &&
      email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
  )
    return message("Check the email address.", 422);
  if (entry) {
    const now = Date.now(),
      preview = /^deploy-preview-\d+--4dogsentertainment\.netlify\.app$/.test(
        new URL(request.url).hostname,
      );
    if (now >= Date.parse(campaign.closesExclusive))
      return message("Giveaway entries are closed.", 410);
    if (
      !preview &&
      (!campaign.rulesApproved || now < Date.parse(campaign.opens))
    )
      return message("Giveaway entries have not opened.", 403);
    if (preview && data.get("preview") !== "yes")
      return message("Use the preview test form.", 422);
    if (data.get("eligible") !== "yes" || data.get("completed") !== "yes")
      return message("Complete both required confirmations.", 422);
  } else {
    if (!validText("display", 140) || !validText("description", 800))
      return message("A display name and short description are required.", 422);
    const link = data.get("link");
    if (
      link &&
      !(
        typeof link === "string" &&
        link.length <= 500 &&
        /^https?:\/\//i.test(link)
      )
    )
      return message("Use a public web link.", 422);
  }
  return context.next();
}
