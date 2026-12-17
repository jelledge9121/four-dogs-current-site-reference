import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { resolve } from 'node:path';

// Built once from the approved original, which remains available at full size.
export const prerender = true;
export function getStaticPaths() {
  return [480, 800, 1200, 1536].map(width => ({params: {width: String(width)}}));
}
export const GET: APIRoute = async ({params}) => {
  const original = resolve('public/images/weddings/four-dogs-wedding-outdoor-ceremony-under-willow.webp');
  const pixels = await sharp(original).resize({width: Number(params.width), withoutEnlargement:true})
    .webp({quality: 78, effort: 5}).toBuffer();
  return new Response(new Uint8Array(pixels), {headers: {'Content-Type':'image/webp'}});
};
