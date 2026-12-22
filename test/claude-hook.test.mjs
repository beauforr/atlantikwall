import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { verboden } from '../.claude/hooks/alleen-lezen-git.mjs';

test('Claude mag git lezen', () => {
  for (const o of [
    'git status --short',
    'git diff --stat | cat',
    'cd x && git log --oneline -3; git --no-pager show HEAD',
    'git -C "c:/een map" diff',
    'git branch --show-current',
    'git branch -a 2>/dev/null',
    'git stash list',
    'git remote -v',
    'git tag',
    'gh run list',
    'grep -rn "git push" docs',
    'echo "eerst git status; git commit"',
    "cat > x.md <<'E'\ngit push\nE",
    'ls .github; cat .gitignore',
    'npm test',
  ])
    assert.equal(verboden(o), undefined, o);
});

test('Claude mag git niets laten wijzigen', () => {
  for (const o of [
    'git commit -m "x"',
    'git add . && git commit -m x',
    'cd x; git push',
    'git -C "c:/een map" push origin main',
    'git -c user.name=x commit',
    'git stash',
    'git stash pop',
    'git reset --hard',
    'git checkout -- src',
    'git switch -c x',
    'git restore .',
    'git clean -fdx',
    'git branch nieuw',
    'git branch -D oud',
    'git tag v1',
    'git config user.name x',
    'FOO=1 git rebase main',
    'bash -c "git push"',
    'powershell -Command "git commit -m x"',
    'echo "$(git push)"',
    'if true; then git push; fi',
    'git.exe push',
    '& git push',
    'gh pr merge 3',
    'gh workflow run deploy.yml',
  ])
    assert.ok(verboden(o), o);
});

test('de hook weigert met code 2 en een uitleg', () => {
  const draai = (command) =>
    spawnSync(process.execPath, ['.claude/hooks/alleen-lezen-git.mjs'], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
      encoding: 'utf8',
    });
  assert.equal(draai('git status').status, 0);
  const nee = draai('git push');
  assert.equal(nee.status, 2);
  assert.match(nee.stderr, /only reads git/);
});
