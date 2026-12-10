import assert from 'node:assert/strict';
import test from 'node:test';
import { MOVING_SIGN_LETTERS } from '../../alphabet-learning/data/alphabet.ts';
import { STORIES } from '../data/stories.ts';

test('story ids are unique and scenes start with narration and end with a finale', () => {
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  for (const s of STORIES) {
    assert.equal(s.scenes[0].type, 'narrate');
    assert.equal(s.scenes[s.scenes.length - 1].type, 'finale');
  }
});

test('every learned letter has a quiz, and a camera check only for still signs', () => {
  for (const story of STORIES) {
    for (const scene of story.scenes.filter((x) => x.type === 'learn')) {
      const letter = (scene as { letter: string }).letter;
      assert.ok(story.words[letter], `${story.id}: missing word for ${letter}`);
      assert.ok(story.scenes.some((x) => x.type === 'quiz' && x.letter === letter));
      const hasCamera = story.scenes.some((x) => x.type === 'camera' && x.letter === letter);
      assert.equal(hasCamera, !MOVING_SIGN_LETTERS.has(letter));
    }
  }
});

test('the four stories together teach 15 letters', () => {
  const letters = new Set(STORIES.flatMap((s) => Object.keys(s.words)));
  assert.equal(letters.size, 15);
});
