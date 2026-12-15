/**
 * arknights-ios-bilibili (Shadowrocket)
 *
 * Copyright (C) 2026
 * Licensed under the GNU General Public License v3.0 (GPL-3.0).
 * See LICENSE for the full license text.
 *
 * Disclaimer: This project is an independent personal tool and is NOT
 * affiliated with Arknights / Hypergryph or Bilibili in any way.
 */
(() => {
    "use strict";

    const STATE_KEY = "arknights_ios_bilibili_v1";
    const SLOT_PREFIX = "ak_bili_sr_slot_";
    const SLOT_TTL_MS = 30000;
    const PANEL_PATH = "/ak-bili-panel";
    const PROXY_HOST = "https://wpg-api.biligame.com";
    const PROXY_U8_BASE = PROXY_HOST + "/__akbili_u8";
    const PROXY_GS_BASE = PROXY_HOST + "/__akbili_gs";

    const CFG = {
        defaultU8Base: "https://as.hypergryph.com/u8",
        defaultGsBase: "https://ak-gs-b.hypergryph.com",
        defaultHvTpl: "https://ak-conf.hypergryph.com/config/prod/b/{0}/version",
        u8AppId: "1",
        u8Channel: "2",
        u8SubChannel: "2",
        u8World: "2",
        u8AppKey: "ea3e65c0259e6ae1a6eabca899fcb6b0",
        battleKey: "pM6Umv*^hVQuB6t&",
        bili: {
            qrGenUrl: "https://wpg-api.biligame.com/api/pcg/qrcode/login/generate",
            qrPollUrl: "https://wpg-api.biligame.com/api/pcg/qrcode/login/status/poll",
            autoLoginUrl: "https://wpg-api.biligame.com/api/pcg/auto.login",
            gameId: "952",
            merchantId: "",
            zoneId: "",
            appKey: "8783abfb533544c59e598cddc933d1bf",
        },
    };

    const PANEL_RE = /^https:\/\/ak-conf\.hypergryph\.com\/ak-bili-panel(\/[^?#]*)?(?:\?([^#]*))?$/;
    const PROXY_U8_RE = /^https:\/\/wpg-api\.biligame\.com\/__akbili_u8(\/[^?#]*)?(?:\?([^#]*))?$/;
    const PROXY_GS_RE = /^https:\/\/wpg-api\.biligame\.com\/__akbili_gs(\/[^?#]*)?(?:\?([^#]*))?$/;
    const AUTH_JUMP_RE = /^https:\/\/as\.hypergryph\.com(\/(?:general\/v1\/(?:gen_scan\/login|scan_status)|user\/(?:auth\/v[12]\/(?:token_by_[^/?#]+|one_login)|info\/v1\/(?:basic|additional|need_cloud_auth|app_check|logout|bind_device|switch_device_check)|oauth2\/v[12]\/grant|online\/v1\/loginout)))(?:\?([^#]*))?$/i;
    const NET_CFG_RE = /^(https:\/\/game-config\.hypergryph\.com\/api\/remote_config\/[^/]+\/[^/]+)\/([^/]+)\/([^/]+)\/network_config(?:\?([^#]*))?$/;
    const REMOTE_CFG_RE = /^https:\/\/game-config\.hypergryph\.com\/api\/remote_config(?:\/[^?#]*)?(?:\?([^#]*))?$/;

    const HOP_HEADER_RE = /^(?:content-length|content-encoding|transfer-encoding|connection)$/i;
    const FORWARD_STRIP_RE = /^(?:host|content-length|content-encoding|transfer-encoding|connection|x-ak-bypass)$/i;

    const MD5_S = [
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
    ];
    const MD5_K = [
        0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
        0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
        0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
        0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
        0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
        0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
        0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
        0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
    ];

    let settled = false;

    function doneOnce(payload) {
        if (settled) return;
        settled = true;
        if (typeof $done === "function") $done(payload);
    }

    function isPlainObject(v) {
        return v !== null && typeof v === "object" && !Array.isArray(v);
    }

    function hasHeader(headers, targetName) {
        if (!isPlainObject(headers)) return false;
        const lower = targetName.toLowerCase();
        return Object.keys(headers).some((k) => k.toLowerCase() === lower);
    }

    function hex2(b) {
        const v = b & 0xff;
        return (v < 16 ? "0" : "") + v.toString(16);
    }

    function hexToBytes(hex) {
        const out = new Uint8Array(hex.length >>> 1);
        for (let i = 0; i < out.length; i++) {
            out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
        }
        return out;
    }

    function bytesToHexUpper(bytes) {
        let out = "";
        for (let i = 0; i < bytes.length; i++) out += hex2(bytes[i]);
        return out.toUpperCase();
    }

    function utf8ToBytes(str) {
        const encoded = encodeURIComponent(String(str));
        const out = [];
        for (let i = 0; i < encoded.length; i++) {
            if (encoded[i] === "%") {
                out.push(parseInt(encoded.slice(i + 1, i + 3), 16));
                i += 2;
            } else {
                out.push(encoded.charCodeAt(i));
            }
        }
        return out;
    }

    function quoteStrict(v) {
        return encodeURIComponent(String(v === undefined || v === null ? "" : v))
            .replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
    }

    function encodeForm(obj) {
        return Object.keys(obj)
            .filter((k) => obj[k] !== undefined && obj[k] !== null)
            .map((k) => quoteStrict(k) + "=" + quoteStrict(obj[k]))
            .join("&");
    }

    // ── Digest Helpers ────────────────────────────────────────

    function md5Hex(str) {
        const bytes = utf8ToBytes(str);
        const origLen = bytes.length;
        bytes.push(0x80);
        while (bytes.length % 64 !== 56) bytes.push(0);
        const lo = (origLen * 8) >>> 0;
        const hi = Math.floor((origLen * 8) / 0x100000000) >>> 0;
        for (let i = 0; i < 4; i++) bytes.push((lo >>> (i * 8)) & 0xff);
        for (let i = 0; i < 4; i++) bytes.push((hi >>> (i * 8)) & 0xff);

        let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
        const m = new Array(16);
        for (let off = 0; off < bytes.length; off += 64) {
            for (let i = 0; i < 16; i++) {
                const j = off + i * 4;
                m[i] = bytes[j] | (bytes[j + 1] << 8) | (bytes[j + 2] << 16) | (bytes[j + 3] << 24);
            }
            let a = a0, b = b0, c = c0, d = d0;
            for (let i = 0; i < 64; i++) {
                let f, g;
                if (i < 16) { f = (b & c) | (~b & d); g = i; }
                else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
                else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) & 15; }
                else { f = c ^ (b | ~d); g = (7 * i) & 15; }
                const tmp = (a + f + MD5_K[i] + m[g]) | 0;
                const s = MD5_S[i];
                const rot = (tmp << s) | (tmp >>> (32 - s));
                a = d; d = c; c = b; b = (b + rot) | 0;
            }
            a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
        }
        let out = "";
        for (const w of [a0, b0, c0, d0]) {
            out += hex2(w) + hex2(w >>> 8) + hex2(w >>> 16) + hex2(w >>> 24);
        }
        return out;
    }

    function rotl32(v, s) {
        return (v << s) | (v >>> (32 - s));
    }

    function sha1Bytes(messageBytes) {
        const padded = messageBytes.slice();
        const bitLen = padded.length * 8;
        padded.push(0x80);
        while (padded.length % 64 !== 56) padded.push(0);
        const hi = Math.floor(bitLen / 0x100000000);
        const lo = bitLen >>> 0;
        for (let i = 3; i >= 0; i--) padded.push((hi >>> (i * 8)) & 0xff);
        for (let i = 3; i >= 0; i--) padded.push((lo >>> (i * 8)) & 0xff);

        let h0 = 0x67452301;
        let h1 = 0xefcdab89;
        let h2 = 0x98badcfe;
        let h3 = 0x10325476;
        let h4 = 0xc3d2e1f0;
        const w = new Array(80);

        for (let off = 0; off < padded.length; off += 64) {
            for (let i = 0; i < 16; i++) {
                const j = off + i * 4;
                w[i] = (padded[j] << 24) | (padded[j + 1] << 16) | (padded[j + 2] << 8) | padded[j + 3];
            }
            for (let i = 16; i < 80; i++) {
                w[i] = rotl32(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4;
            for (let i = 0; i < 80; i++) {
                let f, k;
                if (i < 20) {
                    f = (b & c) | (~b & d);
                    k = 0x5a827999;
                } else if (i < 40) {
                    f = b ^ c ^ d;
                    k = 0x6ed9eba1;
                } else if (i < 60) {
                    f = (b & c) | (b & d) | (c & d);
                    k = 0x8f1bbcdc;
                } else {
                    f = b ^ c ^ d;
                    k = 0xca62c1d6;
                }
                const temp = (rotl32(a, 5) + f + e + k + w[i]) | 0;
                e = d;
                d = c;
                c = rotl32(b, 30);
                b = a;
                a = temp;
            }
            h0 = (h0 + a) | 0;
            h1 = (h1 + b) | 0;
            h2 = (h2 + c) | 0;
            h3 = (h3 + d) | 0;
            h4 = (h4 + e) | 0;
        }

        const out = [];
        for (const h of [h0, h1, h2, h3, h4]) {
            out.push((h >>> 24) & 0xff, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff);
        }
        return out;
    }

    function hmacSha1Hex(keyStr, msgStr) {
        let kb = utf8ToBytes(keyStr);
        if (kb.length > 64) kb = sha1Bytes(kb);
        while (kb.length < 64) kb.push(0);
        const ipad = kb.map((x) => x ^ 0x36);
        const opad = kb.map((x) => x ^ 0x5c);
        return sha1Bytes(opad.concat(sha1Bytes(ipad.concat(utf8ToBytes(msgStr)))))
            .map(hex2)
            .join("");
    }

    function signParamsHmac(params, appKey) {
        const keys = Object.keys(params || {})
            .filter((k) => k && k !== "sign")
            .sort();
        const parts = [];
        for (const k of keys) {
            const raw = params[k];
            const val = raw === null || raw === undefined
                ? ""
                : (typeof raw === "object" ? JSON.stringify(raw) : String(raw));
            parts.push(k + "=" + val);
        }
        return hmacSha1Hex(appKey, parts.join("&"));
    }

    function biliSign(params, appKey) {
        const keys = Object.keys(params || {}).sort();
        let plain = "";
        for (const k of keys) {
            if (k !== "sign" && params[k] !== undefined && params[k] !== null) {
                plain += String(params[k]);
            }
        }
        return md5Hex(plain + appKey);
    }

    const AES128 = (() => {
        const SBOX = new Uint8Array(256);
        const INV_SBOX = new Uint8Array(256);
        const RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];
        const xtime = (a) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
        const gmul = (a, b) => {
            let p = 0;
            for (let i = 0; i < 8; i++) {
                if (b & 1) p ^= a;
                a = xtime(a);
                b >>>= 1;
            }
            return p;
        };
        const rotl8 = (x, n) => ((x << n) | (x >>> (8 - n))) & 0xff;
        const pow = new Uint8Array(256);
        const log = new Uint8Array(256);
        for (let i = 0, x = 1; i < 255; i++) {
            pow[i] = x;
            log[x] = i;
            x = gmul(x, 3);
        }
        pow[255] = 1;
        for (let i = 0; i < 256; i++) {
            const inv = i === 0 ? 0 : pow[255 - log[i]];
            const s = inv ^ rotl8(inv, 1) ^ rotl8(inv, 2) ^ rotl8(inv, 3) ^ rotl8(inv, 4) ^ 0x63;
            SBOX[i] = s;
            INV_SBOX[s] = i;
        }
        function expandKey(keyBytes) {
            const w = new Uint8Array(176);
            for (let i = 0; i < 16; i++) w[i] = keyBytes[i];
            for (let i = 16, r = 0; i < 176; i += 4) {
                let t0 = w[i - 4], t1 = w[i - 3], t2 = w[i - 2], t3 = w[i - 1];
                if (i % 16 === 0) {
                    const tmp = SBOX[t0];
                    t0 = SBOX[t1] ^ RCON[r++];
                    t1 = SBOX[t2];
                    t2 = SBOX[t3];
                    t3 = tmp;
                }
                w[i] = w[i - 16] ^ t0;
                w[i + 1] = w[i - 15] ^ t1;
                w[i + 2] = w[i - 14] ^ t2;
                w[i + 3] = w[i - 13] ^ t3;
            }
            return w;
        }
        function addRoundKey(s, w, off) {
            for (let i = 0; i < 16; i++) s[i] ^= w[off + i];
        }
        function encBlock(block, w) {
            const s = Uint8Array.from(block);
            addRoundKey(s, w, 0);
            for (let r = 1; r <= 10; r++) {
                for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]];
                let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
                t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
                t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
                if (r < 10) {
                    for (let c = 0; c < 16; c += 4) {
                        const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
                        const x = a0 ^ a1 ^ a2 ^ a3;
                        s[c] ^= x ^ xtime(a0 ^ a1);
                        s[c + 1] ^= x ^ xtime(a1 ^ a2);
                        s[c + 2] ^= x ^ xtime(a2 ^ a3);
                        s[c + 3] ^= x ^ xtime(a3 ^ a0);
                    }
                }
                addRoundKey(s, w, r * 16);
            }
            return s;
        }
        function decBlock(block, w) {
            const s = Uint8Array.from(block);
            addRoundKey(s, w, 160);
            for (let r = 9; r >= 0; r--) {
                let t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
                t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
                t = s[3]; s[3] = s[7]; s[7] = s[11]; s[11] = s[15]; s[15] = t;
                for (let i = 0; i < 16; i++) s[i] = INV_SBOX[s[i]];
                addRoundKey(s, w, r * 16);
                if (r > 0) {
                    for (let c = 0; c < 16; c += 4) {
                        const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
                        s[c] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
                        s[c + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
                        s[c + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
                        s[c + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
                    }
                }
            }
            return s;
        }
        function decryptCbc(ct, keyBytes, iv) {
            if (ct.length === 0 || ct.length % 16 !== 0) return null;
            const w = expandKey(keyBytes);
            const out = new Uint8Array(ct.length);
            let prev = iv;
            for (let off = 0; off < ct.length; off += 16) {
                const blk = ct.subarray(off, off + 16);
                const dec = decBlock(blk, w);
                for (let i = 0; i < 16; i++) out[off + i] = dec[i] ^ prev[i];
                prev = blk;
            }
            const pad = out[out.length - 1];
            if (pad < 1 || pad > 16) return null;
            for (let i = out.length - pad; i < out.length; i++) {
                if (out[i] !== pad) return null;
            }
            return out.subarray(0, out.length - pad);
        }
        function encryptCbc(pt, keyBytes, iv, origCt, startOff) {
            const w = expandKey(keyBytes);
            const pad = 16 - (pt.length % 16);
            const paddedLen = pt.length + pad;
            const start = (origCt && origCt.length === paddedLen && startOff > 0) ? (startOff & ~15) : 0;
            const out = new Uint8Array(paddedLen);
            if (start > 0) out.set(origCt.subarray(0, start), 0);
            let prev = start > 0 ? origCt.subarray(start - 16, start) : iv;
            const blk = new Uint8Array(16);
            for (let off = start; off < paddedLen; off += 16) {
                for (let i = 0; i < 16; i++) {
                    const b = off + i < pt.length ? pt[off + i] : pad;
                    blk[i] = b ^ prev[i];
                }
                const enc = encBlock(blk, w);
                out.set(enc, off);
                prev = enc;
            }
            return out;
        }
        return { decryptCbc, encryptCbc };
    })();

    const PLATFORM_KEY_BYTES = [0x70, 0x6c, 0x61, 0x74, 0x66, 0x6f, 0x72, 0x6d];

    function patchTopLevelPlatformByte(bytes) {
        const n = bytes.length;
        let depth = 0;
        let inStr = false;
        let i = 0;
        while (i < n) {
            const b = bytes[i];
            if (inStr) {
                if (b === 0x5c) { i += 2; continue; }
                if (b === 0x22) inStr = false;
                i++;
                continue;
            }
            if (b === 0x7b || b === 0x5b) { depth++; i++; continue; }
            if (b === 0x7d || b === 0x5d) { depth--; i++; continue; }
            if (b === 0x22) {
                if (depth === 1 && i + 10 < n && bytes[i + 9] === 0x22) {
                    let match = true;
                    for (let k = 0; k < 8; k++) {
                        if (bytes[i + 1 + k] !== PLATFORM_KEY_BYTES[k]) { match = false; break; }
                    }
                    if (match) {
                        let j = i + 10;
                        while (j < n && (bytes[j] === 0x20 || bytes[j] === 0x09 || bytes[j] === 0x0a || bytes[j] === 0x0d)) j++;
                        if (j < n && bytes[j] === 0x3a) {
                            j++;
                            while (j < n && (bytes[j] === 0x20 || bytes[j] === 0x09 || bytes[j] === 0x0a || bytes[j] === 0x0d)) j++;
                            if (j < n && bytes[j] === 0x30) {
                                const next = j + 1 < n ? bytes[j + 1] : 0;
                                if (next === 0x2c || next === 0x7d || next === 0x20 || next === 0x09 || next === 0x0a || next === 0x0d) {
                                    bytes[j] = 0x31;
                                    return j;
                                }
                            }
                        }
                    }
                }
                inStr = true;
                i++;
                continue;
            }
            i++;
        }
        return -1;
    }

    function rewriteBattleDataHex(hexStr, loginTime) {
        if (!loginTime || typeof hexStr !== "string") return null;
        if (hexStr.length < 64 || hexStr.length % 32 !== 0 || !/^[0-9a-fA-F]+$/.test(hexStr)) return null;
        try {
            const raw = hexToBytes(hexStr);
            const ct = raw.subarray(0, raw.length - 16);
            const iv = raw.subarray(raw.length - 16);
            const key = hexToBytes(md5Hex(CFG.battleKey + String(loginTime)));
            const ptBytes = AES128.decryptCbc(ct, key, iv);
            if (!ptBytes || ptBytes.length < 2 || ptBytes[0] !== 0x7b) return null;
            const changedIdx = patchTopLevelPlatformByte(ptBytes);
            if (changedIdx < 0) return null;
            const newCt = AES128.encryptCbc(ptBytes, key, iv, ct, changedIdx);
            return bytesToHexUpper(newCt) + bytesToHexUpper(iv);
        } catch (_) {
            return null;
        }
    }

    // ── State Storage ($persistentStore) ──────────────────────

    function makeDefaultState() {
        return {
            cred: null,
            pendingQr: null,
            routes: {
                u8Base: CFG.defaultU8Base,
                gsBase: CFG.defaultGsBase,
                hvTpl: CFG.defaultHvTpl,
                loginTime: "",
            },
        };
    }

    function hasCred(state) {
        return Boolean(state && state.cred && state.cred.uid && state.cred.accessKey);
    }

    function loadState() {
        const def = makeDefaultState();
        if (typeof $persistentStore !== "object" || !$persistentStore || typeof $persistentStore.read !== "function") {
            return def;
        }
        try {
            const raw = $persistentStore.read(STATE_KEY);
            if (!raw) return def;
            const p = JSON.parse(raw);
            if (!isPlainObject(p)) return def;
            const r = isPlainObject(p.routes) ? p.routes : {};
            return {
                cred: isPlainObject(p.cred) && p.cred.uid && p.cred.accessKey ? {
                    uid: String(p.cred.uid),
                    accessKey: String(p.cred.accessKey),
                    nick: String(p.cred.nick || p.cred.uid),
                    expires: Number(p.cred.expires || 0),
                    updatedAt: Number(p.cred.updatedAt || 0),
                } : null,
                pendingQr: isPlainObject(p.pendingQr) && p.pendingQr.ticket ? {
                    ticket: String(p.pendingQr.ticket),
                    createdAt: Number(p.pendingQr.createdAt || 0),
                } : null,
                routes: {
                    u8Base: String(r.u8Base || def.routes.u8Base),
                    gsBase: String(r.gsBase || def.routes.gsBase),
                    hvTpl: String(r.hvTpl || def.routes.hvTpl),
                    loginTime: String(r.loginTime || ""),
                },
            };
        } catch (_) {
            return def;
        }
    }

    function saveState(state) {
        if (typeof $persistentStore !== "object" || !$persistentStore || typeof $persistentStore.write !== "function") {
            return false;
        }
        try {
            return Boolean($persistentStore.write(JSON.stringify(state), STATE_KEY));
        } catch (_) {
            return false;
        }
    }

    function pushReqSlot(url, entry) {
        if (typeof $persistentStore !== "object" || !$persistentStore) return;
        const key = SLOT_PREFIX + md5Hex(url);
        let list = [];
        try {
            const raw = $persistentStore.read(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const now = Date.now();
                    list = parsed.filter((x) => isPlainObject(x) && (now - Number(x.ts || 0)) <= SLOT_TTL_MS);
                }
            }
        } catch (_) {}
        list.push(entry);
        try {
            $persistentStore.write(JSON.stringify(list), key);
        } catch (_) {}
    }

    function popReqSlot(url) {
        if (typeof $persistentStore !== "object" || !$persistentStore) return null;
        const key = SLOT_PREFIX + md5Hex(url);
        let list = [];
        try {
            const raw = $persistentStore.read(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const now = Date.now();
                    list = parsed.filter((x) => isPlainObject(x) && (now - Number(x.ts || 0)) <= SLOT_TTL_MS);
                }
            }
        } catch (_) {}
        const item = list.length > 0 ? list.shift() : null;
        try {
            if (list.length > 0) {
                $persistentStore.write(JSON.stringify(list), key);
            } else {
                const removed = $persistentStore.write(null, key);
                if (!removed) $persistentStore.write("", key);
            }
        } catch (_) {
            try { $persistentStore.write("", key); } catch (__) {}
        }
        return item;
    }

    // ── HTTP Helpers ($httpClient) ────────────────────────────

    function fetchDirect(url, method, headers, body) {
        return new Promise((resolve, reject) => {
            if (typeof $httpClient !== "object" || !$httpClient) {
                return reject(new Error("no_http_client"));
            }
            const h = Object.assign({}, headers || {});
            for (const k of Object.keys(h)) {
                if (FORWARD_STRIP_RE.test(k)) delete h[k];
            }
            h["X-Ak-Bypass"] = "1";
            const req = {
                url,
                headers: h,
                "auto-redirect": false,
            };
            if (typeof body === "string" && body.length > 0) req.body = body;

            const m = String(method || "GET").toLowerCase();
            const fn = typeof $httpClient[m] === "function"
                ? $httpClient[m].bind($httpClient)
                : (m === "get" ? $httpClient.get.bind($httpClient) : $httpClient.post.bind($httpClient));

            fn(req, (err, resp, data) => {
                if (err) return reject(err);
                const statusCode = Number(
                    resp && (resp.status !== undefined ? resp.status : resp.statusCode)
                );
                const respBody = typeof data === "string"
                    ? data
                    : (resp && typeof resp.body === "string" ? resp.body : "");
                resolve({
                    statusCode,
                    headers: (resp && resp.headers) || {},
                    body: respBody,
                });
            });
        });
    }

    function jsonReply(statusCode, obj) {
        doneOnce({
            response: {
                status: Number(statusCode) || 200,
                headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": "no-store",
                },
                body: JSON.stringify(obj),
            },
        });
    }

    function htmlReply(statusCode, html) {
        doneOnce({
            response: {
                status: Number(statusCode) || 200,
                headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
                body: html,
            },
        });
    }

    function sendEcho(upstream, bodyText) {
        const code = Number(upstream && upstream.statusCode);
        if (!Number.isInteger(code) || code < 100 || code > 599) {
            return jsonReply(502, { error: "forward_failed" });
        }
        const headers = Object.assign({}, upstream.headers || {});
        for (const k of Object.keys(headers)) {
            if (HOP_HEADER_RE.test(k)) delete headers[k];
        }
        doneOnce({
            response: {
                status: code,
                headers,
                body: typeof bodyText === "string" ? bodyText : "",
            },
        });
    }

    function sendRespEcho(upstream, bodyText) {
        const code = Number(upstream && upstream.statusCode);
        if (!Number.isInteger(code) || code < 100 || code > 599) {
            return doneOnce({
                status: 502,
                headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
                body: JSON.stringify({ error: "forward_failed" }),
            });
        }
        const headers = Object.assign({}, upstream.headers || {});
        for (const k of Object.keys(headers)) {
            if (HOP_HEADER_RE.test(k)) delete headers[k];
        }
        doneOnce({
            status: code,
            headers,
            body: typeof bodyText === "string" ? bodyText : "",
        });
    }

    function passThrough() {
        return doneOnce({});
    }

    // ── Bilibili QR Login & Session Refresh ───────────────────

    async function startBiliQr(state) {
        const params = {
            game_id: CFG.bili.gameId,
            timestamp: String(Math.floor(Date.now() / 1000)),
        };
        params.sign = biliSign(params, CFG.bili.appKey);
        const resp = await fetchDirect(CFG.bili.qrGenUrl, "POST", {
            "Content-Type": "application/x-www-form-urlencoded",
        }, encodeForm(params));
        let data = {};
        try { data = JSON.parse(resp.body || "{}"); } catch (_) {}
        if (data.code !== 0 || !data.ticket) {
            return { ok: false, error: "二维码生成失败，请稍后重试" };
        }
        const ticket = String(data.ticket);
        const redirectUrl = String(data.redirect_url || "https://game.bilibili.com/sdk/scanH5/");
        const gameBaseId = data.game_base_id !== undefined && data.game_base_id !== null ? String(data.game_base_id) : "";
        const sep = redirectUrl.indexOf("?") === -1 ? "?" : "&";
        const qrContent = redirectUrl + sep + "ticket=" + quoteStrict(ticket) + "&fromNative=false&id=" + quoteStrict(gameBaseId);
        state.pendingQr = { ticket, createdAt: Date.now() };
        saveState(state);
        return { ok: true, qrText: qrContent };
    }

    async function pollBiliQr(state) {
        const p = state.pendingQr;
        if (!p || !p.ticket) return { status: "expired", msg: "请重新生成二维码" };
        const params = {
            game_id: CFG.bili.gameId,
            is_gov_ver: "1",
            merchant_id: CFG.bili.merchantId,
            ticket: p.ticket,
            timestamp: String(Math.floor(Date.now() / 1000)),
            zone_id: CFG.bili.zoneId,
        };
        params.sign = biliSign(params, CFG.bili.appKey);
        const resp = await fetchDirect(CFG.bili.qrPollUrl, "POST", {
            "Content-Type": "application/x-www-form-urlencoded",
        }, encodeForm(params));
        let data = {};
        try { data = JSON.parse(resp.body || "{}"); } catch (_) {}
        if (data.code === 0 && data.access_key && data.uid) {
            state.cred = {
                uid: String(data.uid),
                accessKey: String(data.access_key),
                nick: String(data.uname || data.uid),
                expires: Number(data.expires || (Math.floor(Date.now() / 1000) + 30 * 86400)),
                updatedAt: Date.now(),
            };
            state.pendingQr = null;
            saveState(state);
            return { status: "ok", nick: state.cred.nick, uid: state.cred.uid };
        }
        return { status: "pending" };
    }

    async function refreshBiliCred(state) {
        if (!state.cred || !state.cred.uid || !state.cred.accessKey) return null;
        const cred = Object.assign({}, state.cred);
        try {
            const params = {
                access_key: cred.accessKey,
                game_id: CFG.bili.gameId,
                is_gov_ver: "1",
            };
            params.sign = biliSign(params, CFG.bili.appKey);
            const resp = await fetchDirect(CFG.bili.autoLoginUrl + "?" + encodeForm(params), "POST", {});
            const data = JSON.parse(resp.body || "{}");
            if (data.code === 0 && data.uid) {
                cred.uid = String(data.uid);
                if (data.access_key) cred.accessKey = String(data.access_key);
                if (data.uname) cred.nick = String(data.uname);
                cred.updatedAt = Date.now();
                state.cred = cred;
                saveState(state);
            }
        } catch (_) {}
        return cred;
    }

    // ── Request Handlers ──────────────────────────────────────

    async function handleRemoteConfig() {
        const state = loadState();
        if (!hasCred(state)) return passThrough();

        const up = await fetchDirect($request.url, $request.method || "GET", $request.headers, $request.body);
        let bodyText = typeof up.body === "string" ? up.body : "";
        try {
            const obj = JSON.parse(bodyText);
            if (isPlainObject(obj)) {
                obj.enableLegacyCertValidate = false;
                bodyText = JSON.stringify(obj);
            }
        } catch (_) {}
        return sendEcho(up, bodyText);
    }

    async function handleNetworkConfig(match) {
        const state = loadState();
        if (!hasCred(state)) return passThrough();

        const url = String($request.url || "");
        const prefix = match[1];
        const qs = match[4] ? "?" + match[4] : "";

        let up = await fetchDirect(prefix + "/bilibili/Android/network_config" + qs, "GET", $request.headers);
        if (Number(up.statusCode) !== 200) {
            up = await fetchDirect(prefix + "/bilibili/iOS/network_config" + qs, "GET", $request.headers);
        }
        let bodyText = typeof up.body === "string" ? up.body : "";

        if (Number(up.statusCode) === 200) {
            try {
                const biliObj = JSON.parse(bodyText);
                if (isPlainObject(biliObj)) {
                    let routeChanged = false;
                    const rawHv = String(biliObj.hv || biliObj.htUdtVerUrl || "");
                    if (rawHv && rawHv !== state.routes.hvTpl) {
                        state.routes.hvTpl = rawHv;
                        routeChanged = true;
                    }

                    try {
                        const offUp = await fetchDirect(url, "GET", $request.headers);
                        if (Number(offUp.statusCode) === 200 && typeof offUp.body === "string") {
                            const offObj = JSON.parse(offUp.body);
                            if (isPlainObject(offObj)) {
                                if (offObj.hu) biliObj.hu = offObj.hu;
                                if (offObj.hv) biliObj.hv = offObj.hv;
                                if (offObj.pkgIOS) biliObj.pkgIOS = offObj.pkgIOS;
                                if (!biliObj.as && offObj.as) biliObj.as = offObj.as;
                                if (offObj.hotUpdateUrl) biliObj.hotUpdateUrl = offObj.hotUpdateUrl;
                                if (offObj.htUdtVerUrl) biliObj.htUdtVerUrl = offObj.htUdtVerUrl;
                                if (offObj.packageDownloadUrlIOS) biliObj.packageDownloadUrlIOS = offObj.packageDownloadUrlIOS;
                                if (!biliObj.sdkServerUrl && offObj.sdkServerUrl) biliObj.sdkServerUrl = offObj.sdkServerUrl;
                            }
                        }
                    } catch (_) {}

                    const u8Url = String(biliObj.u8 || biliObj.u8ServerUrl || "").replace(/\/+$/, "");
                    const gsUrl = String(biliObj.gs || biliObj.gameServerUrl || "").replace(/\/+$/, "");
                    if (u8Url && u8Url !== state.routes.u8Base) {
                        state.routes.u8Base = u8Url;
                        routeChanged = true;
                    }
                    if (gsUrl && gsUrl !== state.routes.gsBase) {
                        state.routes.gsBase = gsUrl;
                        routeChanged = true;
                    }
                    if (routeChanged) saveState(state);

                    if (biliObj.u8 !== undefined) biliObj.u8 = PROXY_U8_BASE;
                    if (biliObj.u8ServerUrl !== undefined) biliObj.u8ServerUrl = PROXY_U8_BASE;
                    if (biliObj.gs !== undefined) biliObj.gs = PROXY_GS_BASE;
                    if (biliObj.gameServerUrl !== undefined) biliObj.gameServerUrl = PROXY_GS_BASE;
                    bodyText = JSON.stringify(biliObj);
                }
            } catch (_) {}
        }

        return sendEcho(up, bodyText);
    }

    function stageProxyRequest() {
        const url = String($request.url || "");
        pushReqSlot(url, {
            ts: Date.now(),
            method: String($request.method || "POST"),
            headers: isPlainObject($request.headers) ? Object.assign({}, $request.headers) : {},
            body: typeof $request.body === "string" ? $request.body : "",
        });
        return doneOnce({
            headers: {
                "Host": "wpg-api.biligame.com",
                "User-Agent": "Arknights",
                "Content-Length": "0",
            },
            body: "",
        });
    }

    async function handleProxyU8Response(subPath, qs) {
        const state = loadState();
        const url = String($request.url || "");
        const slot = popReqSlot(url) || {
            method: String($request.method || "POST"),
            headers: isPlainObject($request.headers) ? $request.headers : {},
            body: typeof $request.body === "string" ? $request.body : "",
        };
        const base = (state.routes.u8Base || CFG.defaultU8Base).replace(/\/+$/, "");
        const cleanSub = "/" + String(subPath || "").replace(/^\/+/, "");
        const targetUrl = base + cleanSub + (qs ? "?" + qs : "");

        if (/^\/user\/v1\/getToken$/i.test(cleanSub) && hasCred(state)) {
            const cred = await refreshBiliCred(state);
            if (cred) {
                let origObj = {};
                try { origObj = JSON.parse(slot.body || "{}"); } catch (_) {}
                const out = isPlainObject(origObj) ? Object.assign({}, origObj) : {};
                delete out.appCode;
                delete out.sign;
                out.appId = CFG.u8AppId;
                out.channelId = CFG.u8Channel;
                out.subChannel = CFG.u8SubChannel;
                out.worldId = CFG.u8World;
                out.platform = 1;
                out.extension = JSON.stringify({
                    uid: String(cred.uid),
                    access_token: String(cred.accessKey),
                    isSuc: true,
                });
                out.sign = signParamsHmac(out, CFG.u8AppKey);

                const headers = Object.assign({}, slot.headers || {});
                for (const k of Object.keys(headers)) {
                    if (/^content-type$/i.test(k)) delete headers[k];
                }
                headers["Content-Type"] = "application/json";
                const up = await fetchDirect(targetUrl, "POST", headers, JSON.stringify(out));
                return sendRespEcho(up, up.body);
            }
        }

        const up = await fetchDirect(targetUrl, slot.method || "POST", slot.headers, slot.body);
        return sendRespEcho(up, up.body);
    }

    async function fetchBiliResVersion(state) {
        const candidates = [];
        const rawTpl = state.routes.hvTpl || CFG.defaultHvTpl;
        if (rawTpl) candidates.push(String(rawTpl).replace("{0}", "Android"));
        const fb1 = "https://ak-conf.hypergryph.com/config/prod/b/Android/version";
        const fb2 = "https://ak-conf.hypergryph.com/config/prod/bilibili/Android/version";
        if (!candidates.includes(fb1)) candidates.push(fb1);
        if (!candidates.includes(fb2)) candidates.push(fb2);
        for (const u of candidates) {
            try {
                const up = await fetchDirect(u, "GET", { "Accept": "application/json" });
                if (Number(up.statusCode) === 200 && typeof up.body === "string") {
                    const j = JSON.parse(up.body);
                    if (isPlainObject(j) && j.resVersion) return String(j.resVersion);
                }
            } catch (_) {}
        }
        return null;
    }

    function updateLoginTimeFromResp(state, cleanSub, respText) {
        if (typeof respText !== "string" || respText.length === 0) return;
        let lt = "";
        if (respText.indexOf('"pushFlags"') !== -1) {
            const m = /"pushFlags"\s*:\s*\{[^}]*"status"\s*:\s*(\d{9,})/.exec(respText);
            if (m) lt = m[1];
        }
        if (!lt && /^\/account\/syncData$/i.test(cleanSub)) {
            const m = /"ts"\s*:\s*(\d{9,})/.exec(respText.slice(0, 128));
            if (m) lt = m[1];
        }
        if (lt && lt !== state.routes.loginTime) {
            state.routes.loginTime = lt;
            saveState(state);
        }
    }

    async function handleProxyGsResponse(subPath, qs) {
        const state = loadState();
        const url = String($request.url || "");
        const slot = popReqSlot(url) || {
            method: String($request.method || "POST"),
            headers: isPlainObject($request.headers) ? $request.headers : {},
            body: typeof $request.body === "string" ? $request.body : "",
        };
        const base = (state.routes.gsBase || CFG.defaultGsBase).replace(/\/+$/, "");
        const cleanSub = "/" + String(subPath || "").replace(/^\/+/, "");
        const targetUrl = base + cleanSub + (qs ? "?" + qs : "");

        let bodyText = slot.body;
        if (hasCred(state) && typeof bodyText === "string" && bodyText.charCodeAt(0) === 123) {
            try {
                const obj = JSON.parse(bodyText);
                if (isPlainObject(obj)) {
                    let changed = false;
                    if (/^\/account\/login$/i.test(cleanSub)) {
                        obj.platform = 1;
                        changed = true;
                        const resVer = await fetchBiliResVersion(state);
                        if (resVer) obj.assetsVersion = resVer;
                    } else if (obj.platform === 0) {
                        obj.platform = 1;
                        changed = true;
                    }
                    if (typeof obj.data === "string" && state.routes.loginTime) {
                        const newHex = rewriteBattleDataHex(obj.data, state.routes.loginTime);
                        if (newHex) {
                            obj.data = newHex;
                            changed = true;
                        }
                    }
                    if (changed) bodyText = JSON.stringify(obj);
                }
            } catch (_) {}
        }

        const up = await fetchDirect(targetUrl, slot.method || "POST", slot.headers, bodyText);
        if (Number(up.statusCode) === 200 && typeof up.body === "string") {
            updateLoginTimeFromResp(state, cleanSub, up.body);
        }
        return sendRespEcho(up, up.body);
    }

    function buildAuthJumpBody(apiPath) {
        const state = loadState();
        if (!hasCred(state)) return null;

        const biliUid = (state.cred && state.cred.uid) ? String(state.cred.uid) : "100000001";
        const biliNick = (state.cred && state.cred.nick) ? String(state.cred.nick) : "B服玩家";
        const mockScanId = "ak_bili_jump_" + biliUid;
        const mockScanCode = "ak_bili_scancode_" + biliUid;
        const mockToken = "ak_bili_mock_token_" + biliUid;
        const mockCode = "ak_bili_mock_code_" + biliUid;
        const mockDeviceToken = "ak_bili_mock_dev_" + biliUid;

        let reqObj = {};
        try { reqObj = JSON.parse(($request && $request.body) || "{}"); } catch (_) {}
        const reqPhone = typeof reqObj.phone === "string" && reqObj.phone.length >= 4
            ? reqObj.phone.slice(0, 3) + "****" + reqObj.phone.slice(-4)
            : "138****0000";
        const reqEmail = typeof reqObj.email === "string" ? reqObj.email : "";

        let data = {};
        if (/^\/general\/v1\/gen_scan\/login$/i.test(apiPath)) {
            data = {
                scanId: mockScanId,
                scanUrl: "hypergryph://scan_login?scanId=" + mockScanId,
            };
        } else if (/^\/general\/v1\/scan_status$/i.test(apiPath)) {
            data = { scanCode: mockScanCode };
        } else if (/^\/user\/auth\/v[12]\/(?:token_by_|one_login)/i.test(apiPath)) {
            data = {
                token: mockToken,
                hgId: biliUid,
                deviceToken: mockDeviceToken,
                rememberLogin: false,
                isTemporary: true,
            };
        } else if (/^\/user\/info\/v1\/(?:basic|additional)$/i.test(apiPath)) {
            data = {
                hgId: biliUid,
                phone: reqPhone,
                email: reqEmail,
                identityNum: "110101********0000",
                identityName: biliNick,
                isMinor: false,
                isLatestUserAgreement: true,
                updatedAgreement: [],
            };
        } else if (/^\/user\/info\/v1\/need_cloud_auth$/i.test(apiPath)) {
            data = { needCloudAuth: false, need: false };
        } else if (/^\/user\/oauth2\/v[12]\/grant$/i.test(apiPath)) {
            data = { uid: biliUid, code: mockCode, token: mockToken };
        } else if (/^\/user\/info\/v1\/app_check$/i.test(apiPath)) {
            data = { ts: Math.floor(Date.now() / 1000) };
        } else if (/^\/user\/info\/v1\/(?:bind_device|switch_device_check)$/i.test(apiPath)) {
            data = { deviceToken: mockDeviceToken, needCheck: false };
        }

        return JSON.stringify({ status: 0, type: "A", msg: "OK", data });
    }

    function handleAuthJumpResponse(apiPath) {
        const body = buildAuthJumpBody(apiPath);
        if (!body) return doneOnce({});
        const origStatus = Number($response && ($response.status !== undefined ? $response.status : $response.statusCode));
        if (origStatus === 200) {
            return doneOnce({ body });
        }
        return doneOnce({
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            body,
        });
    }

    // ── Control Panel ─────────────────────────────────────────

    function renderPanelHtml() {
        return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>明日方舟 iOS B服登录</title>
<style>
:root{--bg:#f4f6fb;--card:#fff;--text:#111827;--muted:#6b7280;--accent:#2563eb;--bili:#fb7299;--danger:#dc2626;--border:#e5e7eb}
*{box-sizing:border-box}body{margin:0;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:var(--bg);color:var(--text)}
.wrap{max-width:480px;margin:0 auto}h1{font-size:20px;margin:0 0 6px}.sub{font-size:12px;color:var(--muted);margin:0 0 14px;line-height:1.6}
.card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:15px;margin-bottom:12px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.card.active{border-color:var(--bili);box-shadow:0 0 0 2px rgba(251,114,153,.18)}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.title{font-size:15px;font-weight:700}
.badge{font-size:12px;padding:2px 8px;border-radius:999px;background:#eef2ff;color:var(--accent);font-weight:600}
.badge.bili{background:#fce7f3;color:#db2777}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
button{appearance:none;border:0;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:600;cursor:pointer}
.primary{background:var(--accent);color:#fff}.ghost{background:#f3f4f6;color:var(--text)}.danger{background:#fee2e2;color:var(--danger)}
.tip{font-size:13px;color:var(--muted);margin:6px 0;line-height:1.6}
ol.steps{margin:6px 0 0;padding-left:18px;font-size:13px;color:var(--muted);line-height:1.7}
.foot{font-size:12px;color:var(--muted);text-align:center;margin:14px 0 4px}.foot a{color:var(--accent);text-decoration:none}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.5);display:none;align-items:center;justify-content:center;padding:16px;z-index:99}
.modal.open{display:flex}.mbox{background:#fff;border-radius:16px;padding:18px;width:100%;max-width:340px;text-align:center}
#qrBox{margin:12px auto;min-height:220px;display:flex;align-items:center;justify-content:center}
#qrBox svg{width:220px;height:220px;border-radius:8px;border:1px solid var(--border);background:#fff}
.status{font-size:13px;font-weight:600;margin:6px 0}
.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:8px 14px;border-radius:999px;font-size:13px;display:none;z-index:120}
</style></head><body>
<div class="wrap">
  <h1>明日方舟 iOS B服登录</h1>
  <p class="sub">个人独立工具，与《明日方舟》/ 鹰角网络及哔哩哔哩官方均无关联。</p>

  <div class="card" id="acctCard">
    <div class="row"><div class="title">B站账号状态</div><span id="statusBadge" class="badge">加载中</span></div>
    <div class="tip" id="acctText">加载中...</div>
    <div class="btns">
      <button class="primary" onclick="openQr()">B站 App 扫码登录</button>
      <button class="danger" onclick="clearCred()">清除凭据</button>
    </div>
  </div>

  <div class="card">
    <div class="title">使用步骤</div>
    <ol class="steps">
      <li>点击「B站 App 扫码登录」，使用哔哩哔哩 App 扫码确认。</li>
      <li>彻底划掉游戏后台并重新打开。</li>
      <li>出现登录弹窗时点击界面上的二维码图标，即可直接进入 B 服。</li>
      <li>如需切回官服，关闭 VPN 后重启游戏即可。</li>
    </ol>
  </div>
  <p class="foot">GitHub：<a href="https://github.com/Naptila/arknights-ios-bilibili" target="_blank" rel="noopener">https://github.com/Naptila/arknights-ios-bilibili</a></p>
</div>

<div class="modal" id="qrModal"><div class="mbox">
  <div class="title">B站扫码登录</div>
  <div id="qrBox">加载中...</div>
  <div class="status" id="qrStatus">初始化中...</div>
  <div class="btns" style="justify-content:center"><button class="ghost" onclick="closeQr()">关闭</button></div>
</div></div>
<div class="toast" id="toast"></div>

<script>
const QR=(()=>{
const EXP=new Uint8Array(512),LOG=new Uint8Array(256);
for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285;}
for(let i=255;i<512;i++)EXP[i]=EXP[i-255];
const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
function rsGen(n){let p=[1];for(let i=0;i<n;i++){const q=new Array(p.length+1).fill(0);for(let j=0;j<p.length;j++){q[j]^=p[j];q[j+1]^=mul(p[j],EXP[i]);}p=q;}return p;}
function rsRem(data,ec){const gen=rsGen(ec),r=new Uint8Array(ec);for(const b of data){const f=b^r[0];r.copyWithin(0,1);r[ec-1]=0;if(f)for(let i=0;i<ec;i++)r[i]^=mul(gen[i+1],f);}return r;}
const VER=[
  [1,26,7,1,19,0,0,[]],[2,44,10,1,34,0,0,[6,18]],[3,70,15,1,55,0,0,[6,22]],
  [4,100,20,1,80,0,0,[6,26]],[5,134,26,1,108,0,0,[6,30]],[6,172,18,2,68,0,0,[6,34]],
  [7,196,20,2,78,0,0,[6,22,38]],[8,242,24,2,97,0,0,[6,24,42]],[9,292,30,2,116,0,0,[6,26,46]],
  [10,346,18,2,68,2,69,[6,28,50]],[11,404,20,4,81,0,0,[6,30,54]],[12,466,24,2,92,2,93,[6,32,58]],
  [13,532,26,4,107,0,0,[6,34,62]],[14,581,30,3,115,1,116,[6,26,46,66]]
];
function bchFmt(d){let r=d<<10;for(let i=14;i>=10;i--)if((r>>i)&1)r^=0x537<<(i-10);return((d<<10)|r)^0x5412;}
function bchVer(v){let r=v<<12;for(let i=17;i>=12;i--)if((r>>i)&1)r^=0x1f25<<(i-12);return(v<<12)|r;}
function toUtf8(s){return Array.from(new TextEncoder().encode(s));}
function renderSvg(text){
  const bytes=toUtf8(text);let cfg=null;
  for(const v of VER){const cap=v[3]*v[4]+v[5]*v[6],hdr=4+(v[0]<10?8:16);if(Math.ceil((hdr+bytes.length*8)/8)<=cap){cfg=v;break;}}
  if(!cfg)throw new Error("QR text too long");
  const [ver,,ec,b1,d1,b2,d2,align]=cfg,size=ver*4+17,cap=b1*d1+b2*d2;
  const bits=[];const push=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>i)&1);};
  push(4,4);push(bytes.length,ver<10?8:16);for(const b of bytes)push(b,8);
  for(let i=0;i<4&&bits.length<cap*8;i++)bits.push(0);
  while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8){let v=0;for(let j=0;j<8;j++)v=(v<<1)|bits[i+j];cw.push(v);}
  for(let p=0;cw.length<cap;p++)cw.push(p&1?0x11:0xec);
  const blocks=[],ecs=[];let idx=0;
  for(let i=0;i<b1;i++){const sl=cw.slice(idx,idx+d1);idx+=d1;blocks.push(sl);ecs.push(rsRem(sl,ec));}
  for(let i=0;i<b2;i++){const sl=cw.slice(idx,idx+d2);idx+=d2;blocks.push(sl);ecs.push(rsRem(sl,ec));}
  const final=[];const maxD=Math.max(d1,d2);
  for(let i=0;i<maxD;i++)for(const b of blocks)if(i<b.length)final.push(b[i]);
  for(let i=0;i<ec;i++)for(const e of ecs)final.push(e[i]);
  const mat=Array.from({length:size},()=>new Int8Array(size));
  const res=Array.from({length:size},()=>new Uint8Array(size));
  const set=(r,c,v)=>{if(r>=0&&c>=0&&r<size&&c<size){mat[r][c]=v?1:0;res[r][c]=1;}};
  const finder=(r0,c0)=>{for(let dr=-1;dr<=7;dr++)for(let dc=-1;dc<=7;dc++){
    const inb=dr>=0&&dr<=6&&dc>=0&&dc<=6;
    const on=inb&&(dr===0||dr===6||dc===0||dc===6||(dr>=2&&dr<=4&&dc>=2&&dc<=4));
    set(r0+dr,c0+dc,on);
  }};
  finder(0,0);finder(0,size-7);finder(size-7,0);
  for(const r of align)for(const c of align){if(res[r][c])continue;for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++)set(r+dr,c+dc,Math.max(Math.abs(dr),Math.abs(dc))!==1);}
  for(let i=8;i<size-8;i++){set(6,i,!(i&1));set(i,6,!(i&1));}
  for(let i=0;i<9;i++){if(!res[8][i])set(8,i,0);if(!res[i][8])set(i,8,0);}
  for(let i=0;i<8;i++){set(8,size-1-i,0);set(size-1-i,8,0);}
  set(size-8,8,1);
  if(ver>=7){const vb=bchVer(ver);for(let i=0;i<18;i++){const bit=(vb>>i)&1,r=Math.floor(i/3),c=size-11+(i%3);set(r,c,bit);set(c,r,bit);}}
  let bi=0,up=true;
  for(let col=size-1;col>=1;col-=2){
    if(col===6)col--;
    for(let step=0;step<size;step++){
      const r=up?size-1-step:step;
      for(let d=0;d<2;d++){
        const c=col-d;if(res[r][c])continue;
        const bit=bi<final.length*8?(final[bi>>3]>>(7-(bi&7)))&1:0;bi++;
        mat[r][c]=bit^(((r+c)&1)===0?1:0);
      }
    }
    up=!up;
  }
  const fmt=bchFmt((1<<3)|0),fbits=(i)=>(fmt>>i)&1;
  for(let i=0;i<=5;i++){mat[8][i]=fbits(14-i);mat[size-1-i][8]=fbits(14-i);}
  mat[8][7]=fbits(8);mat[8][8]=fbits(7);mat[7][8]=fbits(6);
  for(let i=0;i<6;i++)mat[5-i][8]=fbits(5-i);
  for(let i=0;i<7;i++)mat[8][size-1-i]=fbits(i);
  mat[8][size-8]=fbits(7);mat[size-7][8]=fbits(8);
  const pad=4,vb=size+pad*2;let path="";
  for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(mat[r][c])path+="M"+(c+pad)+","+(r+pad)+"h1v1h-1z";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+vb+' '+vb+'"><rect width="'+vb+'" height="'+vb+'" fill="#fff"/><path d="'+path+'" fill="#000"/></svg>';
}
return {renderSvg};
})();

const P="${PANEL_PATH}";
let pollTimer=null,polling=false;
function toast(m){const t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(()=>t.style.display="none",2400);}
async function api(path,opt){const r=await fetch(P+"/api/"+path,opt);return r.json();}
async function refresh(){
  const st=await api("status");
  const ok=Boolean(st.cred);
  document.getElementById("acctCard").className="card"+(ok?" active":"");
  const sb=document.getElementById("statusBadge");
  sb.className="badge "+(ok?"bili":"");
  sb.textContent=ok?"已登录 (生效中)":"未登录";
  document.getElementById("acctText").textContent=ok
    ? "已登录 B站账号："+(st.cred.nick||st.cred.uid)+" (uid="+st.cred.uid+")"
    : "尚未登录 B站账号，请点击下方按钮扫码登录";
}
async function clearCred(){await api("clear");toast("已清除 B站凭据");refresh();}
async function openQr(){
  closeQr();
  document.getElementById("qrBox").innerHTML="正在获取二维码...";
  document.getElementById("qrStatus").textContent="请稍候...";
  document.getElementById("qrModal").classList.add("open");
  try{
    const r=await api("qr/start");
    if(!r.ok){document.getElementById("qrStatus").textContent=r.error||"生成失败";document.getElementById("qrBox").innerHTML="";return;}
    document.getElementById("qrBox").innerHTML=QR.renderSvg(r.qrText);
    document.getElementById("qrStatus").textContent="请使用哔哩哔哩 App 扫码并确认登录";
    pollLoop();
  }catch(e){document.getElementById("qrStatus").textContent="请求异常，请重试";}
}
async function pollLoop(){
  if(!document.getElementById("qrModal").classList.contains("open")||polling)return;
  polling=true;
  try{
    const r=await api("qr/poll");
    if(r.status==="ok"){
      document.getElementById("qrStatus").textContent="登录成功："+(r.nick||r.uid);
      toast("扫码成功，请重启游戏进入 B服");
      setTimeout(()=>{closeQr();refresh();},900);return;
    }
    if(r.status==="expired"||r.status==="error"){document.getElementById("qrStatus").textContent=r.msg||"二维码已过期";return;}
    pollTimer=setTimeout(pollLoop,1800);
  }catch(e){pollTimer=setTimeout(pollLoop,2500);}
  finally{polling=false;}
}
function closeQr(){if(pollTimer){clearTimeout(pollTimer);pollTimer=null;}document.getElementById("qrModal").classList.remove("open");}
refresh();
</script></body></html>`;
    }

    async function handlePanel(subPath) {
        const path = subPath || "";
        const state = loadState();

        if (path === "" || path === "/") {
            return htmlReply(200, renderPanelHtml());
        }
        if (path === "/api/status") {
            return jsonReply(200, {
                cred: state.cred ? { uid: state.cred.uid, nick: state.cred.nick } : null,
            });
        }
        if (path === "/api/clear") {
            state.cred = null;
            state.pendingQr = null;
            state.routes.loginTime = "";
            saveState(state);
            return jsonReply(200, { ok: true });
        }
        if (path === "/api/qr/start") {
            try { return jsonReply(200, await startBiliQr(state)); }
            catch (_) { return jsonReply(200, { ok: false, error: "请求异常，请稍后重试" }); }
        }
        if (path === "/api/qr/poll") {
            try { return jsonReply(200, await pollBiliQr(state)); }
            catch (_) { return jsonReply(200, { status: "error", msg: "轮询异常，请重试" }); }
        }
        return htmlReply(404, "<h3>Not Found</h3>");
    }

    // ── Router ────────────────────────────────────────────────

    async function main() {
        if (typeof $request !== "object" || !$request) return doneOnce({});
        if (hasHeader($request.headers, "X-Ak-Bypass")) return doneOnce({});
        const url = String($request.url || "");

        if (typeof $response === "object" && $response !== null) {
            const proxyU8Match = PROXY_U8_RE.exec(url);
            if (proxyU8Match) return handleProxyU8Response(proxyU8Match[1] || "", proxyU8Match[2] || "");

            const proxyGsMatch = PROXY_GS_RE.exec(url);
            if (proxyGsMatch) return handleProxyGsResponse(proxyGsMatch[1] || "", proxyGsMatch[2] || "");

            const authJumpMatch = AUTH_JUMP_RE.exec(url);
            if (authJumpMatch) return handleAuthJumpResponse(authJumpMatch[1] || "");
            return doneOnce({});
        }

        const panelMatch = PANEL_RE.exec(url);
        if (panelMatch) return handlePanel(panelMatch[1] || "");

        if (PROXY_U8_RE.test(url) || PROXY_GS_RE.test(url)) return stageProxyRequest();

        if (AUTH_JUMP_RE.test(url)) return doneOnce({});

        const netCfgMatch = NET_CFG_RE.exec(url);
        if (netCfgMatch) return handleNetworkConfig(netCfgMatch);

        if (REMOTE_CFG_RE.test(url)) return handleRemoteConfig();

        return doneOnce({});
    }

    main().catch(() => {
        doneOnce({});
    });
})();
