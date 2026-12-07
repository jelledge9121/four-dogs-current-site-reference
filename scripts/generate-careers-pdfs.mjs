import { mkdir, readFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { finished } from 'node:stream/promises';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

const roles = JSON.parse(await readFile('src/data/careers.json', 'utf8'));
const dir = 'public/downloads/careers';
await mkdir(dir, {recursive:true});
const navy = '#0C0F26', cyan = '#29C4DC', cream = '#F2F0E8';
const left = 48, width = 516;
for (const role of roles) {
  const url = 'https://4dogsentertainment.com/join-our-team/'+role.slug+'/apply/';
  const pdf = new PDFDocument({size:'LETTER', margin:0, autoFirstPage:false,
    info:{Title:role.title+' | Four Dogs Entertainment', Author:'Four Dogs Entertainment'}});
  const stream = pdf.pipe(createWriteStream(dir+'/'+role.pdf));
  function page(number) {
    pdf.addPage();
    pdf.rect(0,0,612,99).fill(navy);
    pdf.image('public/images/logo.png',left,12,{fit:[76,74],align:'center',valign:'center'});
    pdf.fillColor(cyan).font('Helvetica-Bold').fontSize(10).text('FOUR DOGS ENTERTAINMENT  /  CAREERS',142,23);
    pdf.fillColor('#ffffff').font('Times-Bold').fontSize(29).text(role.title,142,40);
    pdf.font('Helvetica').fontSize(11.5).text(role.line,142,74);
    pdf.rect(0,99,612,3).fill(cyan);
    pdf.fillColor(navy).font('Helvetica').fontSize(9).text(number+' / 2',518,755,{width:46,align:'right'});
  }
  function body(text,x,y,w=width,size=11) {
    pdf.font('Helvetica').fontSize(size).fillColor(navy).text(text,x,y,{width:w,lineGap:2});
    return pdf.y;
  }
  function title(text,y) {
    pdf.fillColor(navy).font('Times-Bold').fontSize(19).text(text,left,y,{width});
    return pdf.y+3;
  }
  function list(items,y) {
    for (const item of items) {
      pdf.circle(left+4,y+5,1.6).fill(navy);
      y=body(item,left+15,y,width-15)+3;
    }
    return y;
  }
  page(1);
  const facts = [
    ['Location','Lexington, Columbia and surrounding Midlands communities'],
    ['Schedule',role.schedule],
    ...(role.rate ? [['Compensation',role.rate]]:[]),
    ['Reports to','Owner, Four Dogs Entertainment']
  ];
  const blockHeight = 18*facts.length+19;
  pdf.rect(left,122,width,blockHeight).fill(cream);
  facts.forEach(([label,value],i)=>{
    const y=133+i*18;
    pdf.font('Helvetica-Bold').fontSize(10.5).fillColor(navy).text(label,left+12,y);
    body(value,left+108,y,width-120,10.5);
  });
  let y=title('About the Opportunity',122+blockHeight+18);
  for (const paragraph of role.intro) y=body(paragraph,left,y)+5;
  y=title('Responsibilities',y+6);
  y=list(role.responsibilities,y);
  if(y>739) throw Error(role.title+' page 1 overflow '+y);

  page(2);
  y=title('Qualifications',122);
  y=list(role.qualifications,y);
  y=body(role.experience,left,y+2)+5;
  y=body(role.encouragement,left,y)+8;
  y=title(role.developmentTitle,y);
  if (role.rate) { for(const paragraph of role.development) y=body(paragraph,left,y)+4; }
  else y=list(role.development,y);
  y=title(role.payTitle,y+4);
  y=body(role.pay,left,y)+10;
  if(y>600) throw Error(role.title+' page 2 overflow '+y);

  const top=609;
  pdf.rect(left,top,width,113).fill(cream);
  pdf.font('Times-Bold').fontSize(20).fillColor(navy).text('Ready to Join the Pack?',left+14,top+12);
  body(role.closing,left+14,top+39,width-140,10.8);
  pdf.font('Helvetica-Bold').fontSize(11).fillColor(navy)
    .text('Open the online application',left+14,top+83,{link:url,underline:true});
  const qr=await QRCode.toBuffer(url,{width:456,margin:4,errorCorrectionLevel:'M',color:{dark:'#0C0F26',light:'#ffffff'}});
  pdf.image(qr,461,top+8,{width:97,height:97,link:url});
  pdf.font('Times-BoldItalic').fontSize(13).fillColor(navy).text('Bring your people. We’ll bring the Doggone Good Time.',left,748,{width:465});
  pdf.end();
  await finished(stream);
}
