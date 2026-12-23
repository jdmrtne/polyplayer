// Edit this file. Everything she reads on /gift comes from here.
export const GIFT = {
  name: "Love",               // her name or nickname
  since: "2026-01-01",        // the day you became a couple (YYYY-MM-DD)
  song: "/song.mp3",          // put the file at public/song.mp3, or use ""
  // Key = the exact file name you uploaded.
  captions: {
    "first-date.jpg": "Our first date. Write what you remember about it.",
  } as Record<string, string>,
  letter: "Happy monthsary.\n\nWrite your letter here.",
};
