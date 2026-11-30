// The existing Netlify request metrics count these fixed paths. No form fields are accepted.
import type { APIRoute } from "astro";
export const prerender = false;
const allowed =
  /^(landing-(paid|campaign|organic-search|referral|direct-or-unknown|unknown)|card-(0[1-9]|10)-(pdf|png)|card-pack|certificate|spotify|event|calendar|entry-received|recommendation-received|player-open)$/;
export const GET: APIRoute = ({ params }) =>
  new Response(null, {
    status: allowed.test(params.action || "") ? 204 : 404,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
