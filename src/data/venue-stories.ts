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
    pattern: 'Charter 803’s lineup has included themed Music Bingo, trivia and Survey Showdown. Check the next listing to see which game is on.',
    photo: '/images/venues/four-dogs-charter-803-game-night-crowd-2026.webp',
    alt: 'Guests playing a Four Dogs game together at tables at Charter 803 while colorful party lights illuminate the dining room',
    caption: 'A real Four Dogs game night at Charter 803.',
  },
  {
    venueId: 'top-dawg',
    pattern: 'At Top Dawg Tavern in Sandhill, teams play from their tables with the game shown on screens.',
    photo: '/images/venues/four-dogs-top-dawg-trivia-crowd-2026.webp',
    alt: 'Guests playing Four Dogs Trivia throughout Top Dawg Tavern in Sandhill, with game screens visible',
    caption: 'Teams playing trivia at Top Dawg Tavern.',
  },
  {
    venueId: 'bozes',
    pattern: 'Boze’s has hosted Music Bingo and Survey Showdown in West Columbia. Come ready to listen for songs or compare guesses with your table, depending on the night.',
    photo: '/images/venues/four-dogs-bozes-music-bingo-record-trophy-winner-2026.webp',
    alt: 'Smiling Boze’s Music Bingo winner holding a Four Dogs trophy and a vinyl-record-style award',
    caption: 'A Music Bingo prize moment at Boze’s.',
  },
  {
    venueId: 'wesco',
    pattern: 'WesCo Brew & Bowl has hosted trivia and Music Bingo in Cayce. Check the venue calendar for the current mix of games and karaoke.',
    photo: '/images/venues/four-dogs-wesco-group-with-prizes-2026.webp',
    alt: 'Six Four Dogs guests smiling together with a yellow Four Dogs shirt, a trophy and prize posters at WesCo Brew & Bowl in Cayce',
    caption: 'Guests and prizes at WesCo Brew & Bowl.',
  },
  {
    venueId: 'the-mill',
    pattern: 'The Mill rotates Monday games, including themed trivia, Survey Showdown and Are You Smarter Than a Barstool?',
    photo: '/images/venues/four-dogs-the-mill-trivia-team-belt-2026.webp',
    alt: 'Two smiling trivia participants at The Mill at Fountain Inn lifting the Four Dogs championship belt together',
    caption: 'A championship moment at The Mill.',
  },
];
