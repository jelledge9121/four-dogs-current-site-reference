import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';

// Use the exact existing website badge. Decode the archived indexed PNG and
// flatten it onto white for clean printing; preserve the original aspect ratio.
const png = readFileSync('public/images/logo.png');
let width, height, palette, transparency, compressed = [];
for (let p = 8; p < png.length;) {
  const len = png.readUInt32BE(p), type = png.toString('ascii', p + 4, p + 8), data = png.subarray(p + 8, p + 8 + len);
  if (type === 'IHDR') {
    width = data.readUInt32BE(0); height = data.readUInt32BE(4);
    if (data[8] !== 8 || data[9] !== 3 || data[12] !== 0) throw Error('Unexpected indexed badge PNG format');
  } else if (type === 'PLTE') palette = data;
  else if (type === 'tRNS') transparency = data;
  else if (type === 'IDAT') compressed.push(data);
  p += len + 12;
}
if (!width || !height || !palette || !compressed.length) throw Error('Website badge is missing');
const raw = inflateSync(Buffer.concat(compressed));
if (raw.length !== (width + 1) * height) throw Error('Invalid badge PNG scanlines');
const rgb = Buffer.alloc(width * height * 3), pixels = Buffer.alloc(width * height);
function paeth(a,b,c) { const p=a+b-c, x=Math.abs(p-a), y=Math.abs(p-b), z=Math.abs(p-c); return x<=y && x<=z?a:y<=z?b:c; }
for (let y=0; y<height; y++) {
  const filter=raw[y*(width+1)];
  if (filter>4) throw Error('Unsupported badge PNG filter');
  for (let x=0; x<width; x++) {
    const i=y*width+x, a=x?pixels[i-1]:0, b=y?pixels[i-width]:0, c=x&&y?pixels[i-width-1]:0;
    const value=(raw[y*(width+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;
    pixels[i]=value;
    const alpha=(transparency?.[value]??255)/255;
    for(let k=0;k<3;k++) rgb[i*3+k]=Math.round(palette[value*3+k]*alpha+255*(1-alpha));
  }
}
const logo = deflateSync(rgb);
const navy='0.05 0.08 0.16', teal='0.02 0.36 0.43', gray='0.18 0.21 0.26';
const letters = [
  {slug:'trivia', subtitle:'Trivia Preparation Leave', subX:201.5, paragraphs:[
    ['Please excuse the bearer of this letter from normal workplace responsibilities', 'as needed to properly prepare for Trivia Night.'],
    ['Preparation for Trivia Night may include, but is not limited to: studying wildly', 'unnecessary facts, refreshing pop culture knowledge, arguing with confidence', 'about answers that may or may not be correct, assembling the smartest available', 'teammates, and arriving fully ready for a doggone good time.'],
    ['Failure to allow adequate preparation time may result in reduced recall, poor', 'buzzer confidence, preventable second-guessing, and avoidable embarrassment', 'in front of friends, coworkers, or complete strangers.']
  ]},
  {slug:'music-bingo', subtitle:'Music Bingo Preparation Leave', subX:172, paragraphs:[
    ['Please excuse the bearer of this letter from normal workplace responsibilities', 'as needed to properly prepare for Music Bingo.'],
    ['Preparation for Music Bingo may include, but is not limited to: reviewing iconic', 'songs, warming up the vocal cords for unnecessary confidence, gathering the', 'team group chat, mentally preparing for aggressive singalongs, and arriving fully', 'ready for a doggone good time.'],
    ['Failure to allow adequate preparation time may result in lowered morale, missed', 'bangers, delayed table strategy, and unnecessary emotional distress when', 'somebody else marks the song first.']
  ]}
];
const escape = s => s.replace(/([\\()])/g,'\\$1');
const stream = (bytes,extra='')=>Buffer.concat([Buffer.from(`<< /Length ${bytes.length} ${extra} >>\nstream\n`),bytes,Buffer.from('\nendstream')]);
mkdirSync('public/downloads',{recursive:true});
for (const letter of letters) {
  const ops=[];
  const text=(s,x,y,font='F2',size=12,color=gray)=>ops.push(`${color} rg BT /${font} ${size} Tf 1 0 0 1 ${x} ${792-y} Tm (${escape(s)}) Tj ET`);
  const rect=(x,y,w,h,color)=>ops.push(`${color} rg ${x} ${792-y-h} ${w} ${h} re f`);
  const line=(x1,y1,x2,y2,color=teal,w=1)=>ops.push(`${color} RG ${w} w ${x1} ${792-y1} m ${x2} ${792-y2} l S`);
  rect(0,0,612,10,navy); rect(0,10,612,2,teal);
  const logoW=112, logoH=logoW*height/width;
  ops.push(`q ${logoW} 0 0 ${logoH} ${(612-logoW)/2} ${792-23-logoH} cm /Logo Do Q`);
  text('FOUR DOGS ENTERTAINMENT',231.6,145,'F3',10,teal);
  text('Department of Questionable Excuses',148.5,164,'F1',20,navy);
  text('Official Work Excuse Letter',130,203,'F1',29,navy);
  text(letter.subtitle,letter.subX,229,'F3',18,teal);
  rect(55,243,502,25,'0.94 0.96 0.97');
  text('FOR FUN ONLY  |  NOT ACTUAL HR OR MEDICAL DOCUMENTATION',158,259,'F3',9,navy);
  text('To Whom It May Concern,',60,295);
  let y=321;
  for (const paragraph of [...letter.paragraphs,['We appreciate your understanding and support of this very serious community','entertainment obligation.']]) {
    for (const sentence of paragraph) { text(sentence,60,y); y+=16; }
    y+=9;
  }
  text('Sincerely,',60,y+6); text('Four Dogs Entertainment',60,y+22);
  text('Dr. Joey Elledge',60,y+48,'F4',21,navy);
  line(60,y+54,300,y+54,navy,0.8);
  text('Chief Excuse Officer',60,y+70,'F3',11,navy);
  text('Department of Unnecessary Recreational Studies',60,y+85,'F2',9,gray);
  // A deliberately unofficial stamp, not a real credential or HR authorization.
  ops.push(`${teal} RG 1.5 w 386 ${792-(y+70)} 165 57 re S`);
  text('OFFICIALLY UNOFFICIAL',407.4,y+33,'F3',10,teal);
  text('APPROVED FOR FUN',411.7,y+51,'F3',11,teal);
  text('Doctorate is real. Department is not.',60,y+102,'F4',11,navy);
  if (y+102>710) throw Error('Work excuse letter overflow');
  line(43,729,569,729);
  text('For a Doggone Good Time',235.2,749,'F4',13,navy);
  text('4dogsentertainment.com',252.5,768,'F3',9,teal);
  rect(0,782,612,10,navy);
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R /F4 7 0 R >> /XObject << /Logo 8 0 R >> >> /Contents 9 0 R >>',
    ...['Times-Bold','Helvetica','Helvetica-Bold','Times-Italic'].map(font=>`<< /Type /Font /Subtype /Type1 /BaseFont /${font} /Encoding /WinAnsiEncoding >>`),
    stream(logo,`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode`),
    stream(Buffer.from(ops.join('\n'),'ascii')),
    `<< /Title (${escape(letter.subtitle)} | Four Dogs Entertainment) /Author (Four Dogs Entertainment) /Subject (Entertainment parody, not actual HR or medical documentation) >>`
  ];
  const parts=[Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n','latin1')], offsets=[0]; let bytes=parts[0].length;
  for (const [i,obj] of objects.entries()) {
    offsets.push(bytes);
    const part=Buffer.concat([Buffer.from(`${i+1} 0 obj\n`),Buffer.isBuffer(obj)?obj:Buffer.from(obj),Buffer.from('\nendobj\n')]);
    parts.push(part); bytes+=part.length;
  }
  parts.push(Buffer.from(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 10 0 R >>\nstartxref\n${bytes}\n%%EOF\n`));
  writeFileSync(`public/downloads/four-dogs-${letter.slug}-work-excuse-signed.pdf`,Buffer.concat(parts));
  console.log(`Generated ${letter.subtitle}`);
}
