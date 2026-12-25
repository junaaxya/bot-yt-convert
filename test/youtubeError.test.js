import test from 'node:test';
import assert from 'node:assert/strict';

import { parseYouTubeError } from '../src/services/youtubeError.js';

test('generic unavailable is not mislabeled as an Indonesia regional lock', () => {
    assert.equal(
        parseYouTubeError(new Error('ERROR: [youtube] abc: This video is unavailable')),
        '❌ Video tidak tersedia di YouTube. Periksa kembali link dan huruf besar/kecil pada ID video.',
    );
});

test('explicit country restriction remains a regional-lock error', () => {
    assert.equal(
        parseYouTubeError(
            new Error('This video is not available in your country due to a geo restriction'),
        ),
        '❌ Video tidak tersedia di Indonesia (regional lock). Coba video lain.',
    );
});

test('removed and private videos retain specific messages', () => {
    assert.equal(
        parseYouTubeError(new Error('This video has been removed')),
        '❌ Video sudah dihapus atau tidak tersedia di YouTube.',
    );
    assert.equal(
        parseYouTubeError(new Error('Private video. Sign in if you have been granted access')),
        '❌ Video ini privat atau butuh login. Pastikan video bersifat publik.',
    );
});

test('extractor errors request fallback instead of claiming a regional lock', () => {
    assert.equal(parseYouTubeError(new Error('signature extraction failed')), null);
});
