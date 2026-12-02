// Public-cleared photos and factual programming examples. Optional evidence is
// rendered only after approval; never add private venue reports to this file.
export type VerifiedVenueEvidence = { text: string; source: string; context: string; approved: true };
export type VenueStory = {
  venueId: string; pattern: string; photo: string; alt: string; caption: string;
  background?: VerifiedVenueEvidence;
  testimonial?: VerifiedVenueEvidence;
  attendance?: VerifiedVenueEvidence;
  returningCustomers?: VerifiedVenueEvidence;
  observation?: VerifiedVenueEvidence;
};
export const venueStories: VenueStory[] = [
  {
    venueId: 'charter-803',
    pattern: 'Themed Music Bingo, trivia and original Four Dogs game nights at Charter 803.',
    photo: '/images/venues/four-dogs-charter-803-game-night-crowd-2026.webp',
    alt: 'Guests playing a Four Dogs game together at tables at Charter 803 while colorful party lights illuminate the dining room',
    caption: 'A real Four Dogs game night at Charter 803.',
  },
  {
    venueId: 'top-dawg',
    pattern: 'Trivia and theme-led game nights at Top Dawg Tavern in Sandhill.',
    photo: '/images/venues/four-dogs-top-dawg-trivia-crowd-2026.webp',
    alt: 'Guests playing Four Dogs Trivia throughout Top Dawg Tavern in Sandhill, with game screens visible',
    caption: 'Teams playing trivia at Top Dawg Tavern.',
  },
  {
    venueId: 'bozes',
    pattern: 'Music Bingo and team games on Wednesdays at Boze’s in West Columbia.',
    photo: '/images/venues/four-dogs-bozes-music-bingo-record-trophy-winner-2026.webp',
    alt: 'Smiling Boze’s Music Bingo winner holding a Four Dogs trophy and a vinyl-record-style award',
    caption: 'A Music Bingo prize moment at Boze’s.',
  },
  {
    venueId: 'wesco',
    pattern: 'Tuesday trivia and selected winter Thursday Music Bingo dates at WesCo.',
    photo: '/images/venues/four-dogs-wesco-group-with-prizes-2026.webp',
    alt: 'Six Four Dogs guests smiling together with a yellow Four Dogs shirt, a trophy and prize posters at WesCo Brew & Bowl in Cayce',
    caption: 'Guests and prizes at WesCo Brew & Bowl.',
  },
  {
    venueId: 'the-mill',
    pattern: 'Monday trivia and original team challenges at The Mill at Fountain Inn.',
    photo: '/images/venues/four-dogs-the-mill-trivia-team-belt-2026.webp',
    alt: 'Two smiling trivia participants at The Mill at Fountain Inn lifting the Four Dogs championship belt together',
    caption: 'A championship moment at The Mill.',
  },
];
