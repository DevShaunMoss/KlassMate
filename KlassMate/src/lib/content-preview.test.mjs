import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeveloperContentPreviewEnabled } from './content-preview.ts';

test('developer content preview requires the server-managed boolean app metadata claim', () => {
  assert.equal(isDeveloperContentPreviewEnabled({ klassmate_content_preview: true }), true);
  assert.equal(isDeveloperContentPreviewEnabled({ klassmate_content_preview: 'true' }), false);
  assert.equal(isDeveloperContentPreviewEnabled({ klassmate_content_preview: false }), false);
  assert.equal(isDeveloperContentPreviewEnabled({ user_metadata: { klassmate_content_preview: true } }), false);
  assert.equal(isDeveloperContentPreviewEnabled(null), false);
  assert.equal(isDeveloperContentPreviewEnabled(undefined), false);
});
