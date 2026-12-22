// PreToolUse-hook: Claude mag de geschiedenis en de branch nooit wijzigen, enkel lezen.
// De eigenaar bekijkt alles zelf en maakt de commit; een push publiceert de site meteen.
// Een vangnet tegen vergissingen, geen beveiliging. Getest in test/claude-hook.test.mjs.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const LEZEN = new Set(
  'status diff log show blame grep shortlog describe rev-parse rev-list merge-base name-rev cat-file ls-files ls-tree for-each-ref check-ignore check-attr count-objects whatchanged help version --version --help'.split(' '),
);
/** Deze kunnen lezen én wijzigen: enkel zo mogen ze. */
const LEZEN_MET = {
  branch: /^(\s+(-a|-r|-v|-vv|--all|--list|--remotes|--show-current|--contains\s+\S+|--merged|--no-merged))*$/,
  remote: /^(\s+(-v|show|get-url)(\s+\S+)?)?$/,
  tag: /^(\s+(-l|--list|-n\d*)(\s+\S+)?)?$/,
  stash: /^\s+(list|show)\b/,
  worktree: /^\s+list\b/,
  config: /^\s+(--get\S*|--list|-l|get|list)\b/,
  reflog: /^(\s+show\b.*)?$/,
};
/** Publiceren of samenvoegen via GitHub kan ook zonder git. */
const GH = /^gh(?:\.exe)?\s+(?:pr\s+(?:create|merge|close|edit)|workflow\s+run|run\s+(?:rerun|delete)|release\s+(?:create|delete|edit)|repo\s+(?:delete|edit|sync|rename))\b/;

/** De losse opdrachten in een regel. Tekst tussen aanhalingstekens telt niet, tenzij een shell ze uitvoert. */
function opdrachten(regel) {
  const ingebed = [...regel.matchAll(/(?:\b(?:bash|sh|zsh)(?:\.exe)?\s+-\w*c|-Command|\beval|\biex)\s+(["'])([\s\S]*?)\1/gi)].flatMap((m) => opdrachten(m[2]));
  const kaal = regel
    .replace(/<<-?\s*(["']?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\s|$)/g, '$3')
    .replace(/@(["'])\r?\n[\s\S]*?\r?\n\1@/g, 'TEKST')
    .replace(/'[^']*'/g, 'TEKST')
    // Tussen dubbele aanhalingstekens voert $(...) wel iets uit.
    .replace(/"((?:[^"\\`]|\\.|`.)*)"/g, (_, t) => `TEKST${(t.match(/\$\([^)]*\)/g) ?? []).join(' ')}`);
  return [
    ...ingebed,
    ...kaal
      .split(/&&|\|\||[;|&\n(){}`]/)
      .map((s) => s.trim().replace(/^(?:(?:\w+=\S*|sudo|command|exec|time|then|do|else|xargs(?:\s+-\S+)*)\s+)+/, '')),
  ];
}

/** De opdracht die niet mag, of undefined. */
export function verboden(regel) {
  return opdrachten(regel).find((o) => {
    if (GH.test(o)) return true;
    const git = /^(?:\S*[\\/])?git(?:\.exe)?((?:\s+(?:-C\s+\S+|-c\s+\S+|--(?:git-dir|work-tree)[= ]\S+|--no-pager|-P|--no-optional-locks))*)(?:\s+(\S+)([\s\S]*))?$/.exec(o);
    if (!git || !git[2]) return false;
    return !(LEZEN.has(git[2]) || LEZEN_MET[git[2]]?.test(git[3].replace(/\s*\d?>\S*.*$/, '').trimEnd()));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const regel = JSON.parse(readFileSync(0, 'utf8')).tool_input?.command ?? '';
  const fout = verboden(regel);
  if (fout) {
    console.error(
      `Geblokkeerd: "${fout.slice(0, 80)}". In this repo Claude only reads git. Leave the changes uncommitted; the owner reviews them and commits. To undo your own edit, edit the file back.`,
    );
    process.exit(2);
  }
}
