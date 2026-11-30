import {entryState} from '../../data/christmas';
export const prerender=false;
export function GET(){return Response.json({state:entryState()},{headers:{'Cache-Control':'no-store'}})}
