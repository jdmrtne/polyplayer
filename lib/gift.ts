export type Gift = {
  on: { welcome: boolean; start: boolean; captions: boolean; song: boolean; letter: boolean; notes: boolean; voice: boolean };
  welcome: string; name: string; since: string; captions: Record<string, string>; letter: string;
  notes: { title: string; text: string }[]; song: string; voice: string; photo: string; // storage paths
  songs: { path: string; name: string }[]; voices: { path: string; name: string }[];
};
export const EMPTY: Gift = { on: { welcome: false, start: false, captions: false, song: false, letter: false, notes: false, voice: false },
  welcome: "", name: "", since: "", captions: {}, letter: "", notes: [], song: "", voice: "", photo: "", songs: [], voices: [] };

// Gifts saved before multiple songs have a single "song" path.
export const songsOf = (g: Gift) => g.songs.length ? g.songs : g.song ? [{ path: g.song, name: "Our song" }] : [];
export const voicesOf = (g: Gift) => g.voices.length ? g.voices : g.voice ? [{ path: g.voice, name: "Voice message" }] : [];
