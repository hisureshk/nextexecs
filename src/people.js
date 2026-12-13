// Parses pasted rows: email, name, role, team (comma or tab separated; a header row is skipped).
export function parsePeople(text) {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    .map(l => l.split(/\t|,/).map(x => x.trim()))
    .filter(r => !/^e-?mail$/i.test(r[0]))
    .map(([email, name = '', role = 'participant', team = '']) => ({email, name, role: role || 'participant', team}));
}
