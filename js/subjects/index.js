// Hier werden Fächer angemeldet. Ein neues Fach braucht nur ein Modul mit derselben Form wie ./mathe/index.js.
import mathe from './mathe/index.js';

export const subjects = [mathe];
export const getSubject = (id) => subjects.find((s) => s.id === id) ?? null;
export const getWorld = (subject, id) => subject?.worlds.find((w) => w.id === id) ?? null;
