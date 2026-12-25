/**
 * Convert downloader errors into accurate Indonesian user messages.
 * Returning null tells the caller to try the alternate downloader.
 */
export function parseYouTubeError(error) {
    const msg = String(error?.message || error || '').toLowerCase();

    // Only explicit country/geo wording is a regional restriction. A generic
    // "not available" also occurs for mistyped, removed, or unknown video IDs.
    if (
        msg.includes('not available in your country') ||
        msg.includes('not available in this country') ||
        msg.includes('geo-restricted') ||
        msg.includes('geo restricted') ||
        msg.includes('geographic restriction') ||
        msg.includes('regional restriction')
    ) {
        return '❌ Video tidak tersedia di Indonesia (regional lock). Coba video lain.';
    }

    if (
        msg.includes('private') ||
        msg.includes('sign in') ||
        msg.includes('login')
    ) {
        return '❌ Video ini privat atau butuh login. Pastikan video bersifat publik.';
    }

    if (
        msg.includes('age') ||
        msg.includes('confirm your age') ||
        msg.includes('mature')
    ) {
        return '❌ Video ini dibatasi usia (18+). Tidak bisa diunduh.';
    }

    if (
        msg.includes('removed') ||
        msg.includes('deleted') ||
        msg.includes('no longer available')
    ) {
        return '❌ Video sudah dihapus atau tidak tersedia di YouTube.';
    }

    if (
        msg.includes('this video is unavailable') ||
        msg.includes('video unavailable')
    ) {
        return '❌ Video tidak tersedia di YouTube. Periksa kembali link dan huruf besar/kecil pada ID video.';
    }

    if (
        msg.includes('copyright') ||
        msg.includes('blocked') ||
        msg.includes('claim')
    ) {
        return '❌ Video diblokir karena masalah hak cipta.';
    }

    if (msg.includes('duration') || msg.includes('too long')) {
        const maxDurationSec = Number(process.env.MAX_DURATION_SEC || 900);
        return `❌ Video terlalu panjang (maks ${Math.round(maxDurationSec / 60)} menit).`;
    }

    if (
        msg.includes('filesize') ||
        msg.includes('too large') ||
        msg.includes('size')
    ) {
        const maxFileMb = Number(process.env.MAX_FILE_MB || 50);
        return `❌ File terlalu besar (maks ${maxFileMb} MB).`;
    }

    if (
        msg.includes('bot') ||
        msg.includes('captcha') ||
        msg.includes('signature') ||
        msg.includes('extract')
    ) {
        return null;
    }

    if (msg.includes('live') || msg.includes('premiere')) {
        return '❌ Live stream atau premiere tidak bisa diunduh. Tunggu sampai selesai.';
    }

    if (msg.includes('invalid') || msg.includes('url')) {
        return '❌ URL YouTube tidak valid. Pastikan link benar.';
    }

    return null;
}
