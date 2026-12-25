import assert from 'node:assert/strict';
import http from 'node:http';
import test, { after, before } from 'node:test';

let server;
let baseUrl;
let postToDemucs;
let toDemucsSharedPath;

before(async () => {
    server = http.createServer((req, res) => {
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (chunk) => {
            body += chunk;
        });
        req.on('end', () => {
            const payload = JSON.parse(body || '{}');
            if (payload.stem_type === 'timeout') return;

            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(
                JSON.stringify({
                    ok: true,
                    result_path: '/tmp/demucs-job-test/no_vocals.wav',
                    received: payload,
                }),
            );
        });
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;

    process.env.DEMUCS_SERVICE_URL = baseUrl;
    process.env.DEMUCS_SHARED_MOUNT = '/shared-temp';
    process.env.DEMUCS_TIMEOUT_MS = '100';
    process.env.DEMUCS_HEADERS_TIMEOUT_MS = '100';

    ({ postToDemucs, toDemucsSharedPath } = await import(
        '../src/services/audioEffects.js?demucs-test'
    ));
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
});

test('maps bot /tmp paths into the Demucs shared mount', () => {
    assert.equal(
        toDemucsSharedPath('/tmp/input.wav'),
        '/shared-temp/input.wav',
    );
    assert.equal(toDemucsSharedPath('/data/input.wav'), '/data/input.wav');
});

test('posts a separation request and returns the sidecar payload', async () => {
    const payload = await postToDemucs(
        { input_path: '/shared-temp/input.wav', stem_type: 'no_vocals' },
        'Demucs failed',
    );

    assert.equal(payload.ok, true);
    assert.equal(payload.received.input_path, '/shared-temp/input.wav');
    assert.equal(payload.received.stem_type, 'no_vocals');
});

test('reports a controlled timeout for a stalled sidecar', async () => {
    await assert.rejects(
        postToDemucs(
            { input_path: '/shared-temp/input.wav', stem_type: 'timeout' },
            'Demucs failed',
        ),
        /Demucs timeout: proses melebihi 1 menit/,
    );
});
