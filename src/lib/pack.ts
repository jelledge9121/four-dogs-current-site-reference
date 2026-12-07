import { addDays, localToday, selectEvents, type Event } from './event-system';
import type { Venue } from '../data/venues';
import hostData from '../data/pack/hosts.json';

type Host = {id:string; name:string; role:string; bio:string[]; newest?:boolean; facts?:{label:string;answer:string}[]; quoteLabel?:string; quote?:string; closing?:string};
export const hosts:Host[] = hostData.hosts;
export const portraits: Record<string, {src:string; srcset?:string; width:number; height:number; alt:string}> = {
  joey: {src:'/images/team/joey-elledge.webp',width:348,height:500,alt:'Joey Elledge in a light button-down shirt'},
  jim: {src:'/images/team/jim-kennedy.webp',width:360,height:360,alt:'Jim Kennedy smiling for his portrait'},
  elle: {src:'/images/team/elle.webp',width:211,height:260,alt:'Elle Martinez behind her laptop at a Four Dogs event'},
  morgan: {src:'/images/pack/morgan-olney-320.webp',srcset:'/images/pack/morgan-olney-320.webp 320w, /images/pack/morgan-olney-640.webp 640w',width:320,height:400,alt:'Morgan Olney smiling in her professional headshot'}
};
export type Edition = {date:string; title?:string; question?:string; answers:{host:string;answer:string}[]};
export type Appearance = {host:string;eventSlug:string;source:string};
export function publicEditions(entries:Edition[], now:Date) {
  const today = localToday(now);
  const day = new Date(today+'T12:00:00Z').getUTCDay();
  const monday = addDays(today,-((day+6)%7));
  const visible = entries.filter(e => e.date<=today && (e.question?.trim() || e.title?.trim()))
    .map(e => ({...e, answers:(e.answers ?? []).filter(a=>hosts.some(h=>h.id===a.host) && a.answer.trim())}))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const current=visible.find(e=>e.date.length===10 && e.date>=monday && e.question);
  return {current, archive:visible.filter(e=>e!==current && e.answers.length)};
}
export function publicAppearances(events:Event[], venues:Venue[], credits:Appearance[], now:Date) {
  if (!credits.length) return [];
  const upcoming = selectEvents(events,venues,{now});
  return upcoming.flatMap(event => {
    const ids = new Set(credits.filter(c=>c.eventSlug===event.slug && /^https:\/\//.test(c.source)).map(c=>c.host));
    const people = hosts.filter(h=>ids.has(h.id));
    return people.length ? [{event, people}] : [];
  });
}
