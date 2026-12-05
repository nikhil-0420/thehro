import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeInput,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  validateFileBeforeUpload,
} from './analyze.js';
import { ApiError } from './client.js';

test('validateFileBeforeUpload accepts valid image and audio files', () => {
  assert.equal(validateFileBeforeUpload(null), null);
  assert.equal(
    validateFileBeforeUpload({ name: 'shot.png', size: 1024, type: 'image/png' }),
    null
  );
  assert.equal(
    validateFileBeforeUpload({ name: 'call.webm', size: 2048, type: 'video/webm' }),
    null
  );
});

test('validateFileBeforeUpload rejects oversized files with 413 FILE_TOO_LARGE', () => {
  const err = validateFileBeforeUpload({
    name: 'huge.png',
    size: MAX_FILE_BYTES + 1,
    type: 'image/png',
  });
  assert.ok(err instanceof ApiError);
  assert.equal(err.status, 413);
  assert.equal(err.code, 'FILE_TOO_LARGE');
});

test('validateFileBeforeUpload rejects unsupported file types with 415 UNSUPPORTED_TYPE', () => {
  const err = validateFileBeforeUpload({
    name: 'photo.heic',
    size: 512,
    type: 'image/heic',
  });
  assert.ok(err instanceof ApiError);
  assert.equal(err.status, 415);
  assert.equal(err.code, 'UNSUPPORTED_TYPE');
});

test('analyzeInput rejects empty input and overly long text before network call', async () => {
  await assert.rejects(
    () => analyzeInput({ text: '   ', file: null }),
    (err) => err instanceof ApiError && err.status === 400 && err.code === 'BAD_REQUEST'
  );

  await assert.rejects(
    () => analyzeInput({ text: 'a'.repeat(MAX_TEXT_CHARS + 1), file: null }),
    (err) => err instanceof ApiError && err.status === 400 && err.code === 'BAD_REQUEST'
  );
});
