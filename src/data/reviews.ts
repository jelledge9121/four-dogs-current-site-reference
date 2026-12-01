export type Review = {
  id: string;
  quote?: string;
  excerpts: {
    homepage: string;
    forVenues: string;
    privateEvents?: string;
    customerService?: string;
  };
  name: string;
  title: string;
  source: string;
  sourceUrl?: string;
  receivedOn?: string;
  location?: string;
  eventType?: string;
  venue?: string;
  featured: boolean;
  approved: boolean;
};

export const reviews: Review[] = [
  {
    id: 'angela-music-bingo-guest',
    excerpts: {
      homepage: 'I have been to numerous events and ALWAYS have a great time. Each of their employees are so fun and nice to participate in the event they host.',
      forVenues: 'I have brought friends and family of all ages to these events and they always have fun.',
      privateEvents: 'This year Four dogs hosted Music Bingo and Trivia for my 40th birthday and everyone had the BEST TIME. Even the elementary kids could participate in the activities.',
      customerService: 'Joey was so great to work with. He worked hard to make my event personalized and was fantastic at communicating.',
    },
    name: 'Angela Angus',
    title: '40th Birthday Party Client & Returning Guest',
    source: 'Five-Star Google Review',
    sourceUrl: 'https://g.page/r/CZdi3avqIRmqEAI',
    receivedOn: '2026-12-01',
    eventType: 'Music Bingo & Trivia',
    featured: true,
    approved: true,
  },
  {
    id: 'gabrielle-stephen-howland-wedding-google',
    quote: "Four Dogs Entertainment! You’s guys has LESS THAN A WEEK and you still over delivered! Having you’s guys was a serious relieve for my ✨husband✨ (oh how I love saying that) and I. The party was jumpin’ and for someone that doesn’t usually get on the floor I was absolutely BOPPING! You’s guys brought the party and the house down even with only 5 days to prepare and I am in AWE!",
    excerpts: {
      homepage: "The party was jumpin’ and for someone that doesn’t usually get on the floor I was absolutely BOPPING!",
      forVenues: "You’s guys brought the party and the house down even with only 5 days to prepare and I am in AWE!",
    },
    name: 'Gabrielle and Stephen Howland',
    title: 'Wedding Couple · Google 5-Star Review',
    source: 'Google 5-star review',
    eventType: 'Wedding DJ & MC',
    featured: true,
    approved: true,
  },
  {
    id: 'leslie-lane-girls-in-aviation-facebook',
    quote: "I want to reach out and thank this DJ Joey for his incredible generosity and support and our girls in aviation day he graciously donated his time drove 2 hours to be a part of our event and did not charge; his willingness to give back and make this a special day a success speaks volumes about his character and heart for the community. his time and talent and generosity helped make the event more memorable to the girls and everyone involved it's wonderful to work with somebody who goes above and beyond to support such a meaningful cause we are truly grateful for his kindness professionalism and willingness to make a difference highly recommend Joey to anyone looking for a DJ who only not does a great job but has a heart for giving back to our community thank you for helping make girls and aviation day so special",
    excerpts: {
      homepage: "It's wonderful to work with somebody who goes above and beyond to support such a meaningful cause.",
      forVenues: 'His time and talent and generosity helped make the event more memorable to the girls and everyone involved.',
    },
    name: 'Leslie Lane',
    title: 'Girls In Aviation Day · Facebook Recommendation',
    source: 'Facebook recommendation',
    eventType: 'Community Event DJ & Hosting',
    featured: true,
    approved: true,
  },
  {
    id: 'mckell-tew-girls-in-aviation-google',
    quote: 'Joey and Four Dogs Entertainment were amazing at our Girls In Aviation Day! Kept the 150+ person crowd engaged, and hyped up for the entire afternoon. All family friendly music, high quality equipment with amazing sound and a very aesthetic set up! We love Four Dogs Entertainment!!!',
    excerpts: {
      homepage: 'Kept the 150+ person crowd engaged, and hyped up for the entire afternoon. All family friendly music, high quality equipment with amazing sound and a very aesthetic set up!',
      forVenues: 'Kept the 150+ person crowd engaged, and hyped up for the entire afternoon.',
    },
    name: 'McKell Tew',
    title: 'Girls In Aviation Day · Google 5-Star Review',
    source: 'Google 5-star review',
    eventType: 'Community Event DJ & Hosting',
    featured: true,
    approved: true,
  },
  {
    id: 'brooke-holladay-google',
    quote: 'The dance music and karaoke that Four Dogs provided for my 50th birthday party made it an absolute blast! I will definitely use them again in the future.',
    excerpts: {
      homepage: 'The dance music and karaoke that Four Dogs provided for my 50th birthday party made it an absolute blast! I will definitely use them again in the future.',
      forVenues: 'The dance music and karaoke that Four Dogs provided for my 50th birthday party made it an absolute blast!',
    },
    name: 'Brooke Holladay',
    title: '50th Birthday Party Client · Google 5-Star Review',
    source: 'Google 5-star review',
    location: 'Lexington, South Carolina',
    eventType: 'Birthday Party DJ & Karaoke',
    featured: true,
    approved: true,
  },
  {
    id: 'tamra-johnson-scmesa-google',
    quote: "Joe was great to work with! He communicated well throughout the process, went out of his way to understand what we were looking for, and made sure our group had a great experience. We received a lot of positive feedback from our members and would be happy to work with him again.",
    excerpts: {
      homepage: "Joe was great to work with! He communicated well throughout the process, went out of his way to understand what we were looking for, and made sure our group had a great experience.",
      forVenues: 'We received a lot of positive feedback from our members and would be happy to work with him again.',
    },
    name: 'Tamra Johnson',
    title: 'SCMESA Conference Entertainment · Google 5-Star Review',
    source: 'Google 5-star review provided by Four Dogs Entertainment',
    eventType: 'Conference Entertainment',
    featured: true,
    approved: true,
  },
  {
    id: 'arif-charter-803-business-owner',
    quote: 'It is my pleasure to wholeheartedly recommend Four Dogs Entertainment and DJ Joey. Over the years, we have built an outstanding working relationship based on professionalism, trust, and a shared commitment to providing the very best entertainment for our community. At Charter 803, we don’t simply schedule events together, we collaborate, exchange ideas, and continuously work as partners to create fun, engaging, and memorable experiences for our guests.\n\nDJ Joey is dependable, organized, easy to work with, and genuinely passionate about what he does. Whether it’s Music Bingo, Trivia, or any special event, Four Dogs Entertainment consistently delivers a first-class experience with enthusiasm and professionalism. Their dedication to excellence has made them an invaluable business partner, and I am grateful for the relationship we have built together. I highly recommend Four Dogs Entertainment to any business or organization looking for exceptional entertainment and a true partner who cares about serving their community.',
    excerpts: {
      homepage: 'Four Dogs Entertainment consistently delivers a first-class experience with enthusiasm and professionalism.',
      forVenues: 'We don’t simply schedule events together, we collaborate, exchange ideas, and continuously work as partners to create fun, engaging, and memorable experiences for our guests.',
    },
    name: 'Arif',
    title: 'Owner, Charter 803 Bar & Grill',
    source: 'Verified business-owner testimonial',
    location: 'Lexington, South Carolina',
    eventType: 'Venue Entertainment',
    venue: 'Charter 803 Bar & Grill',
    featured: true,
    approved: true,
  },
  {
    id: 'hydrocephalus-association-walk-facebook',
    quote: 'We were looking for a DJ at the very last minute, and these guys not only came through for us, they were absolutely wonderful! They were incredibly easy to work with, professional, accommodating, and truly took the time to understand exactly what we needed. They helped make our event even more special and kept everything running smoothly. We were very impressed with their service and would highly recommend them to anyone looking for a fantastic DJ!',
    excerpts: {
      homepage: 'We were looking for a DJ at the very last minute, and these guys not only came through for us, they were absolutely wonderful! They were incredibly easy to work with, professional, accommodating, and truly took the time to understand exactly what we needed. They helped make our event even more special and kept everything running smoothly. We were very impressed with their service and would highly recommend them to anyone looking for a fantastic DJ!',
      forVenues: 'They were incredibly easy to work with, professional, accommodating, and truly took the time to understand exactly what we needed.',
    },
    name: 'Columbia, South Carolina - Hydrocephalus Association WALK',
    title: 'DJ & Event Entertainment · Facebook Recommendation',
    source: 'Facebook recommendation provided by Four Dogs Entertainment',
    location: 'Columbia, South Carolina',
    eventType: 'DJ & Event Entertainment',
    featured: true,
    approved: true,
  },
  {
    id: 'sparky-superfan-facebook',
    quote: 'We first came out for Sports Trivia Night at The Yard and had so much fun that we’ve kept coming back. Joey puts tremendous effort into making each themed night unique and engaging for all involved.',
    excerpts: {
      homepage: 'We first came out for Sports Trivia Night at The Yard and had so much fun that we’ve kept coming back.',
      forVenues: 'Joey puts tremendous effort into making each themed night unique and engaging for all involved.',
    },
    name: 'Sparky Superfan',
    title: 'Facebook Recommendation',
    source: 'Facebook recommendation provided by Four Dogs Entertainment',
    eventType: 'Trivia',
    featured: true,
    approved: true,
  },
  {
    id: 'jordan-anderson-facebook',
    quote: 'We couldn’t have asked for a better DJ for our Spring Formal! Joey brought the perfect mix of current hits, timeless throwbacks, and crowd favorites that kept everyone on the dance floor all night long. Not only was the music great, but the DJ’s setup was professional, with great lighting and sound quality that elevated the entire event.',
    excerpts: {
      homepage: 'We couldn’t have asked for a better DJ for our Spring Formal! Joey brought the perfect mix of current hits, timeless throwbacks, and crowd favorites that kept everyone on the dance floor all night long.',
      forVenues: 'The DJ’s setup was professional, with great lighting and sound quality that elevated the entire event.',
    },
    name: 'Jordan Anderson',
    title: 'Spring Formal Client',
    source: 'Facebook recommendation provided by Four Dogs Entertainment',
    eventType: 'DJ Event',
    featured: true,
    approved: true,
  },
  {
    id: 'susan-leonard-facebook',
    quote: 'Joey is such a nice person with excellent communication skills! He would answer all of my text and calls and concerns almost immediately! We hired him to play at our son’s engagement party and I’m so glad we did!',
    excerpts: {
      homepage: 'Joey is such a nice person with excellent communication skills! We hired him to play at our son’s engagement party and I’m so glad we did!',
      forVenues: 'Joey is such a nice person with excellent communication skills!',
    },
    name: 'Susan Leonard',
    title: 'Engagement Party Client',
    source: 'Facebook recommendation provided by Four Dogs Entertainment',
    eventType: 'Private Event',
    featured: true,
    approved: true,
  },
  {
    id: 'adrian-blessed-mejia-guest',
    quote: 'Very family oriented! I can’t wait to visit again with some friends!',
    excerpts: {
      homepage: 'Very family oriented! I can’t wait to visit again with some friends!',
      forVenues: 'Very family oriented! I can’t wait to visit again with some friends!',
    },
    name: 'Adrian Blessed Mejia',
    title: 'Four Dogs Guest',
    source: 'Guest feedback provided by Four Dogs Entertainment',
    featured: true,
    approved: true,
  },
];

export const featuredReviews = reviews.filter((review) => review.featured && review.approved);
export const guestReviews = featuredReviews.filter((review) => review.id !== 'arif-charter-803-business-owner');
export const venueOwnerReview = reviews.find((review) => review.id === 'arif-charter-803-business-owner');

export const angelaReview = guestReviews.find((review) => review.id === 'angela-music-bingo-guest');
