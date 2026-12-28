import fs from 'node:fs';
import sharp from 'sharp';

// Re-encode approved originals. Never generate or replace the subjects.
const photos = {
  'public-trivia': 'public/images/gallery/four-dogs-entertainment-event-photo-19.webp',
  'long-table': 'public/images/gallery/four-dogs-trivia-friends-long-table.webp',
  'bingo-table': 'public/images/gallery/music-bingo-group-family.webp',
  'private-party': 'public/images/gallery/four-dogs-private-event-dance-floor-01-poster.webp',
  'home-crowd': 'public/images/gallery/four-dogs-survey-showdown-bozes-women.jpg',
  'wedding-floor': 'public/images/wedding.jpg',
};
fs.mkdirSync('public/images/optimized', { recursive: true });
for (const [name, source] of Object.entries(photos)) {
  for (const width of (name !== 'home-crowd' ? [480, 800] : [480, 800, 960, 1440])) {
    await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`public/images/optimized/${name}-${width}.webp`);
  }
}
// The master remains the fallback. Lossless WebP avoids sending a 512 px badge in a 60 px header.
await sharp('public/images/logo.png').resize({width:144}).webp({lossless:true})
  .toFile('public/images/optimized/logo-144.webp');
// The approved script is teal ink on white. Its red channel separates the
// lettering from the paper, including the antialiased edges of small letters.
const { data: red, info } = await sharp('public/images/weddings/four-dogs-script.jpeg')
  .resize({ width: 640 }).extractChannel('red').raw().toBuffer({ resolveWithObject: true });
const alpha = Buffer.from(red.map(value => Math.max(0, Math.min(255, (250 - value) * 255 / 245))));
await sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#076079' } })
  .joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } })
  .webp({ lossless: true }).toFile('public/images/optimized/wedding-script-transparent.webp');
console.log('Prepared responsive WebP versions of approved event photographs.');
