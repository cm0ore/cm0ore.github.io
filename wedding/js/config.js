/* Site settings. This is the only file you should need to edit after setup (see SETUP.md). */
window.WEDDING = {
  // Your Cloudflare Worker URL, e.g. 'https://wedding-guests.yourname.workers.dev'.
  // Leave empty to run in demo mode: characters are only saved in this browser.
  API_BASE: 'https://wedding-guests.stewbertgrant.workers.dev',

  // The RSVP questions are drawn by the site itself and sent to the Google Form behind the scenes.
  // FORM_ACTION is the form's link ending in /formResponse. Each question needs the form's entry id.
  // If you change a question or an option in Google Forms, change it here too: option text must match exactly.
  FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSfj9a1YSG5GiR94IflXB9Ug7XzW_ckiON-LLZhXySOx9eP2ZQ/formResponse',
  FORM_FIELDS: [
    { id: 1205324566, label: 'Full name', type: 'text', required: true, autocomplete: 'name' },
    { id: 102741468, label: 'Email', type: 'email', required: true, autocomplete: 'email' },
    { id: 1578181105, label: 'Phone number', type: 'tel', autocomplete: 'tel' },
    { id: 1204815839, label: 'Which events will you attend?', hint: 'Check all that apply', type: 'checks', options: [
      'Hike: Sept 24, Friday 9:00 am  - In Marin Headlands',
      'Setup: Sept 24, Friday 1:00pm  - Muir Woods Community Park Association',
      'Open Mic: Sept 24, Friday 5:00pm - Muir Woods Community Park Association',
      'Ceremony & Reception : Sept 25, Saturday 4:15 - 11:00pm - Muir Woods Community Park Association',
      'Cleanup Brunch: Sept 26, Sunday 9:00 - Muir Woods Community Park Association',
    ] },
    { id: 1919095417, label: 'Would you like to share a story, song, comedy act, juggling routine, etc. at the open mic on Friday?', type: 'radio', options: ['Yes', 'No'] },
    { id: 1666924879, label: 'What would you do?', type: 'text', showIf: [1919095417, 'Yes'] },
    { id: 1778943726, label: 'Dietary restrictions', type: 'radio', options: ['Vegetarian', 'Vegan', 'Kosher', 'Gluten-free'] },
    { id: 2007246293, label: 'Food allergies', type: 'text' },
  ],

  // Fallback only: if FORM_FIELDS is removed, the Google Form is shown in a frame instead.
  FORM_EMBED_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSfj9a1YSG5GiR94IflXB9Ug7XzW_ckiON-LLZhXySOx9eP2ZQ/viewform?embedded=true',
  FORM_HEIGHT: 1700,

  // The ceremony day (used for the countdown).
  DATE: '2027-09-25T16:15:00-07:00',

  // The couple always appear in the simulation. Tweak these with the creator's "Copy look code"
  // button on the RSVP page and paste the result in as `look`.
  HOSTS: [
    {
      id: 'host-stewart',
      name: 'Stewart',
      host: true,
      look: { body: 5, skin: 2, head: 1, eyes: 0, eyeColor: 4, brows: 2, nose: 2, mouth: 1, lips: 0, marks: 1,
        hair: 3, hairColor: 4, facialHair: 1, outfit: 0, color: 0, layer: 0, accent: 15, neck: 1, shoes: 3, item: 0, pet: 0 },
      lines: ['I cannot believe she said yes!', 'Thank you all for coming!!', 'Has anyone seen my vows?', 'Try the tacos. Trust me.'],
    },
    {
      id: 'host-camille',
      name: 'Camille',
      host: true,
      look: { body: 7, skin: 3, head: 0, eyes: 7, eyeColor: 2, brows: 3, nose: 1, mouth: 18, lips: 1, marks: 1,
        hair: 31, hairColor: 3, outfit: 7, color: 3, accent: 23, layer: 0, neck: 5, shoes: 6, hat: 1, item: 1, pet: 0 },
      lines: ['Best. Day. Ever.', 'Go make a character on the RSVP page!', 'Somebody hold my bouquet, I need cake.', 'Dance floor. Now. Everyone!'],
    },
  ],

  // Placeholder guests, only shown until real RSVPs arrive.
  DEMO_GUESTS: [
    { name: 'Auntie Pat', look: { body: 4, skin: 6, eyes: 4, brows: 1, nose: 5, mouth: 1, lips: 2, hair: 29, hairColor: 12, outfit: 17, color: 22, accent: 13, neck: 5, shoes: 5, hat: 5, item: 4 }, lines: ['I knew it from the first dinner.', 'Who wants to dance with me?'] },
    { name: 'Big Mike', look: { body: 9, skin: 9, eyes: 0, brows: 2, nose: 6, mouth: 1, hair: 1, hairColor: 0, facialHair: 10, outfit: 42, color: 9, accent: 0, shoes: 17, item: 3, pet: 1 }, lines: ['The corgi is my plus one.', 'Where is the beer fridge?'] },
    { name: 'Dr. Lou', look: { body: 1, skin: 1, eyes: 1, brows: 9, nose: 3, mouth: 3, hair: 34, hairColor: 13, outfit: 58, color: 3, layer: 10, glasses: 12, shoes: 1, item: 7 }, lines: ['Running on pure champagne and science.'] },
    { name: 'Jess', look: { body: 7, skin: 4, eyes: 2, brows: 3, nose: 1, mouth: 18, lips: 3, marks: 512, hair: 15, hairColor: 9, outfit: 18, color: 13, accent: 13, shoes: 6, hat: 3, item: 5 }, lines: ['Sparkle mode: ON', 'I cried at the arch, no regrets.'] },
    { name: 'Ranger Rick', look: { body: 3, skin: 7, eyes: 0, brows: 2, nose: 2, mouth: 0, hair: 2, hairColor: 2, facialHair: 2, outfit: 31, color: 14, accent: 7, shoes: 17, hat: 37, pet: 12 }, lines: ['Please do not lick the banana slugs.', 'Muir Woods is just down the road!'] },
    { name: 'Bubbles', look: { body: 8, skin: 2, eyes: 8, brows: 1, nose: 8, mouth: 13, hair: 18, hairColor: 15, outfit: 27, color: 24, accent: 12, neck: 16, shoes: 11, hat: 12, item: 17 }, lines: ['Honk honk! Congrats!!', 'I brought bubbles for the send-off.'] },
    { name: 'Theo', look: { body: 11, skin: 11, eyes: 16, brows: 1, nose: 1, mouth: 4, hair: 27, hairColor: 0, outfit: 5, color: 15, accent: 13, neck: 14, shoes: 4, glasses: 1, item: 6, pet: 2 }, lines: ['A martini, shaken, for the happy couple.'] },
    { name: 'Rosa', look: { body: 6, skin: 8, eyes: 7, brows: 3, nose: 2, mouth: 0, lips: 4, hair: 17, hairColor: 1, outfit: 20, color: 23, accent: 15, shoes: 10, hat: 30, item: 14 }, lines: ['Taco count: 4. And counting.', 'Love you both so much!'] },
    { name: 'Gus', look: { body: 10, skin: 5, eyes: 5, brows: 7, nose: 5, mouth: 9, hair: 6, hairColor: 7, facialHair: 9, outfit: 51, color: 18, shoes: 12, hat: 0, item: 7, pet: 9 }, lines: ['zzz... five more minutes...', 'Wake me up for cake.'] },
    { name: 'Nova', look: { body: 0, skin: 13, eyes: 15, brows: 11, nose: 0, mouth: 17, hair: 37, hairColor: 18, outfit: 28, color: 3, accent: 9, shoes: 7, hat: 0, item: 9 }, lines: ['Came all the way from space for this.'] },
    { name: 'Hank', look: { body: 2, skin: 3, eyes: 11, brows: 4, nose: 2, mouth: 19, hair: 0, outfit: 24, color: 12, shoes: 9, hat: 27, item: 21 }, lines: ['Safety first. Party second.', 'Is the pickle a snack or a hazard?'] },
    { name: 'Priya', look: { body: 7, skin: 6, eyes: 7, brows: 3, nose: 1, mouth: 0, lips: 3, piercings: 4, hair: 25, hairColor: 0, outfit: 21, color: 15, accent: 13, neck: 6, shoes: 5, hat: 4, item: 23 }, lines: ['The view from the lawn is unreal.', 'Best wedding of the decade.'] },
    { name: 'Officer Dee', look: { body: 9, skin: 10, eyes: 3, brows: 2, nose: 2, mouth: 1, hair: 23, hairColor: 0, outfit: 25, color: 20, shoes: 14, hat: 21, glasses: 4, item: 7 }, lines: ['You are all under arrest... for having too much fun!'] },
    { name: 'Wiz', look: { body: 1, skin: 0, eyes: 3, brows: 7, nose: 4, mouth: 3, hair: 14, hairColor: 14, facialHair: 12, outfit: 33, color: 22, accent: 13, shoes: 3, hat: 25, item: 8, pet: 15 }, lines: ['I foresee a long and happy marriage.'] },
  ],
};
