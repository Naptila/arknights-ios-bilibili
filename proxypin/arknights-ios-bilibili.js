/**
 * arknights-ios-bilibili (ProxyPin)
 *
 * Copyright (C) 2026
 * Licensed under the GNU General Public License v3.0 (GPL-3.0).
 * See LICENSE for the full license text.
 *
 * Disclaimer: This project is an independent personal tool and is NOT
 * affiliated with Arknights / Hypergryph or Bilibili in any way.
 */
var _AK_BILI = (function () {
    "use strict";

    const STATE_FILE_NAME = "arknights_ios_bilibili_v1.json";
    const SESSION_KEY = "ak_bili_state_v1";
    const U8_BODY_KEY = "ak_bili_u8_body";
    const PANEL_PATH = "/ak-bili-panel";
    const PROXY_U8_BASE = "https://wpg-api.biligame.com/__akbili_u8";

    const CFG = {
        defaultU8Base: "https://as.hypergryph.com/u8",
        u8AppId: "1",
        u8Channel: "2",
        u8SubChannel: "2",
        u8World: "2",
        u8AppKey: "ea3e65c0259e6ae1a6eabca899fcb6b0",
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
    const PROXY_U8_RE = /^https:\/\/wpg-api\.biligame\.com\/__akbili_u8(\/[^?#]*)?(?:\?([^#]*))?$/i;
    const U8_TOKEN_RE = /^https:\/\/as\.hypergryph\.com\/u8\/user\/v1\/getToken(?:\?([^#]*))?$/i;
    const AUTH_JUMP_RE = /^https:\/\/as\.hypergryph\.com(\/(?:general\/v1\/(?:gen_scan\/login|scan_status)|user\/(?:auth\/v[12]\/token_by_scan_code|info\/v1\/(?:basic|logout)|oauth2\/v[12]\/grant|online\/v1\/loginout)))(?:\?([^#]*))?$/i;
    const NET_CFG_RE = /^(https:\/\/game-config\.hypergryph\.com\/api\/remote_config\/[^/]+\/[^/]+)\/([^/]+)\/([^/]+)\/network_config(?:\?([^#]*))?$/;
    const REMOTE_CFG_RE = /^https:\/\/game-config\.hypergryph\.com\/api\/remote_config\/[^/]+\/[^/]+\/[^/]+\/[^/]+\/remote_config(?:\?([^#]*))?$/;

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

    function isPlainObject(v) {
        return v !== null && typeof v === "object" && !Array.isArray(v);
    }

    function hex2(b) {
        const v = b & 0xff;
        return (v < 16 ? "0" : "") + v.toString(16);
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

    function getReqUrl(req) {
        if (!req) return "";
        if (typeof req.url === "string" && /^https?:\/\//i.test(req.url)) return req.url;
        if (req.host) return "https://" + String(req.host) + String(req.path || "");
        return String(req.url || "");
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

    // ── State Storage (File + Session) ────────────────────────

    function makeDefaultState() {
        return {
            cred: null,
            pendingQr: null,
            routes: { u8Base: CFG.defaultU8Base },
        };
    }

    function hasCred(state) {
        return Boolean(state && state.cred && state.cred.uid && state.cred.accessKey);
    }

    function parseState(raw) {
        const def = makeDefaultState();
        if (!raw || typeof raw !== "string") return def;
        try {
            const p = JSON.parse(raw);
            if (!isPlainObject(p)) return def;
            const r = isPlainObject(p.routes) ? p.routes : {};
            return {
                cred: isPlainObject(p.cred) && p.cred.uid && p.cred.accessKey ? {
                    uid: String(p.cred.uid),
                    accessKey: String(p.cred.accessKey),
                    nick: String(p.cred.nick || p.cred.uid),
                } : null,
                pendingQr: isPlainObject(p.pendingQr) && p.pendingQr.ticket ? {
                    ticket: String(p.pendingQr.ticket),
                } : null,
                routes: {
                    u8Base: typeof r.u8Base === "string" && r.u8Base ? r.u8Base : CFG.defaultU8Base,
                },
            };
        } catch (_) {
            return def;
        }
    }

    async function getStateFilePath() {
        if (typeof getApplicationSupportDirectory !== "function" || typeof File !== "function") return null;
        try {
            const dir = await getApplicationSupportDirectory();
            if (typeof dir === "string" && dir.length > 0) {
                return dir.replace(/[\\/]+$/, "") + "/" + STATE_FILE_NAME;
            }
        } catch (_) {}
        return null;
    }

    async function loadState(context) {
        const sess = context && isPlainObject(context.session) ? context.session : null;
        if (sess && typeof sess[SESSION_KEY] === "string" && sess[SESSION_KEY].length > 0) {
            return parseState(sess[SESSION_KEY]);
        }
        const path = await getStateFilePath();
        if (path) {
            try {
                const f = File(path);
                const exists = typeof f.existsSync === "function"
                    ? await f.existsSync()
                    : await f.exists();
                if (exists) {
                    const raw = typeof f.readAsStringSync === "function"
                        ? await f.readAsStringSync()
                        : await f.readAsString();
                    if (typeof raw === "string" && raw.length > 0) {
                        if (sess) sess[SESSION_KEY] = raw;
                        return parseState(raw);
                    }
                }
            } catch (_) {}
        }
        return makeDefaultState();
    }

    async function saveState(context, state) {
        const raw = JSON.stringify(state);
        if (context && isPlainObject(context.session)) {
            context.session[SESSION_KEY] = raw;
        }
        const path = await getStateFilePath();
        if (path) {
            try {
                const f = File(path);
                const exists = typeof f.existsSync === "function"
                    ? await f.existsSync()
                    : await f.exists();
                if (!exists) {
                    if (typeof f.createSync === "function") await f.createSync(true, false);
                    else await f.create(true, false);
                }
                if (typeof f.writeAsStringSync === "function") {
                    await f.writeAsStringSync(raw, false);
                } else {
                    await f.writeAsString(raw, false);
                }
            } catch (_) {}
        }
    }

    // ── HTTP Helpers ──────────────────────────────────────────

    async function fetchText(url, method, headers, body) {
        const opts = { method: method || "GET" };
        if (isPlainObject(headers) && Object.keys(headers).length > 0) {
            opts.headers = Object.assign({}, headers);
        }
        if (typeof body === "string" && body.length > 0) {
            opts.body = body;
        }
        const resp = await fetch(url, opts);
        return resp ? await resp.text() : "";
    }

    function setJsonResponse(response, statusCode, obj) {
        const body = JSON.stringify(obj);
        response.statusCode = Number(statusCode) || 200;
        response.headers = {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Length": String(utf8ToBytes(body).length),
            "Cache-Control": "no-store",
        };
        response.body = body;
        return response;
    }

    function setHtmlResponse(response, statusCode, html) {
        const body = String(html);
        response.statusCode = Number(statusCode) || 200;
        response.headers = {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Length": String(utf8ToBytes(body).length),
            "Cache-Control": "no-store",
        };
        response.body = body;
        return response;
    }

    function setJsonRequestBody(request, bodyStr) {
        if (!isPlainObject(request.headers)) request.headers = {};
        for (const k of Object.keys(request.headers)) {
            if (/^(?:content-type|content-length|transfer-encoding)$/i.test(k)) {
                delete request.headers[k];
            }
        }
        request.headers["Content-Type"] = "application/json; charset=utf-8";
        request.headers["Content-Length"] = String(utf8ToBytes(bodyStr).length);
        request.body = bodyStr;
        return request;
    }

    // ── Bilibili QR Login & Session Refresh ───────────────────

    async function startBiliQr(context, state) {
        const params = {
            game_id: CFG.bili.gameId,
            timestamp: String(Math.floor(Date.now() / 1000)),
        };
        params.sign = biliSign(params, CFG.bili.appKey);
        const text = await fetchText(CFG.bili.qrGenUrl, "POST", {
            "Content-Type": "application/x-www-form-urlencoded",
        }, encodeForm(params));
        let data = {};
        try { data = JSON.parse(text || "{}"); } catch (_) {}
        if (data.code !== 0 || !data.ticket) {
            return { ok: false, error: "二维码生成失败，请稍后重试" };
        }
        const ticket = String(data.ticket);
        const redirectUrl = String(data.redirect_url || "https://game.bilibili.com/sdk/scanH5/");
        const gameBaseId = data.game_base_id !== undefined && data.game_base_id !== null ? String(data.game_base_id) : "";
        const sep = redirectUrl.indexOf("?") === -1 ? "?" : "&";
        const qrContent = redirectUrl + sep + "ticket=" + quoteStrict(ticket) + "&fromNative=false&id=" + quoteStrict(gameBaseId);
        state.pendingQr = { ticket };
        await saveState(context, state);
        return { ok: true, qrText: qrContent };
    }

    async function pollBiliQr(context, state) {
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
        const text = await fetchText(CFG.bili.qrPollUrl, "POST", {
            "Content-Type": "application/x-www-form-urlencoded",
        }, encodeForm(params));
        let data = {};
        try { data = JSON.parse(text || "{}"); } catch (_) {}
        if (data.code === 0 && data.access_key && data.uid) {
            state.cred = {
                uid: String(data.uid),
                accessKey: String(data.access_key),
                nick: String(data.uname || data.uid),
            };
            state.pendingQr = null;
            await saveState(context, state);
            return { status: "ok", nick: state.cred.nick, uid: state.cred.uid };
        }
        return { status: "pending" };
    }

    async function refreshBiliCred(context, state) {
        if (!state.cred || !state.cred.uid || !state.cred.accessKey) return null;
        const cred = Object.assign({}, state.cred);
        try {
            const params = {
                access_key: cred.accessKey,
                game_id: CFG.bili.gameId,
                is_gov_ver: "1",
            };
            params.sign = biliSign(params, CFG.bili.appKey);
            const text = await fetchText(CFG.bili.autoLoginUrl + "?" + encodeForm(params), "POST", {});
            const data = JSON.parse(text || "{}");
            if (data.code === 0 && data.uid) {
                cred.uid = String(data.uid);
                if (data.access_key) cred.accessKey = String(data.access_key);
                if (data.uname) cred.nick = String(data.uname);
                state.cred = cred;
                await saveState(context, state);
            }
        } catch (_) {}
        return cred;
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
      <li>彻底划掉游戏后台并重新打开；若已有官服账号先点切换账号。</li>
      <li>在账号登录弹窗中点击二维码图标（非扫一扫），即可直接进入 B 服。</li>
      <li>进入游戏大厅后可直接关闭代理正常游玩；切回官服请关闭代理后重启游戏。</li>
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

    async function handlePanel(context, subPath, response) {
        const path = subPath || "";
        const state = await loadState(context);

        if (path === "" || path === "/") {
            return setHtmlResponse(response, 200, renderPanelHtml());
        }
        if (path === "/api/status") {
            return setJsonResponse(response, 200, {
                cred: state.cred ? { uid: state.cred.uid, nick: state.cred.nick } : null,
            });
        }
        if (path === "/api/clear") {
            state.cred = null;
            state.pendingQr = null;
            await saveState(context, state);
            return setJsonResponse(response, 200, { ok: true });
        }
        if (path === "/api/qr/start") {
            try { return setJsonResponse(response, 200, await startBiliQr(context, state)); }
            catch (_) { return setJsonResponse(response, 200, { ok: false, error: "请求异常，请稍后重试" }); }
        }
        if (path === "/api/qr/poll") {
            try { return setJsonResponse(response, 200, await pollBiliQr(context, state)); }
            catch (_) { return setJsonResponse(response, 200, { status: "error", msg: "轮询异常，请重试" }); }
        }
        return setHtmlResponse(response, 404, "<h3>Not Found</h3>");
    }

    // ── Handlers ──────────────────────────────────────────────

    function buildU8GetTokenBody(origBodyStr, cred) {
        let origObj = {};
        try { origObj = JSON.parse(origBodyStr || "{}"); } catch (_) {}
        const out = isPlainObject(origObj) ? Object.assign({}, origObj) : {};
        delete out.appCode;
        delete out.sign;
        out.appId = CFG.u8AppId;
        out.channelId = CFG.u8Channel;
        out.subChannel = CFG.u8SubChannel;
        out.worldId = CFG.u8World;
        out.platform = 0;
        out.extension = JSON.stringify({
            uid: String(cred.uid),
            access_token: String(cred.accessKey),
            isSuc: true,
        });
        out.sign = signParamsHmac(out, CFG.u8AppKey);
        return JSON.stringify(out);
    }

    async function handleOnRequest(context, request) {
        const url = getReqUrl(request);

        if (PROXY_U8_RE.test(url)) {
            if (context && isPlainObject(context.session)) {
                const slotKey = U8_BODY_KEY + ":" + String(request.path || "");
                context.session[slotKey] = typeof request.body === "string" ? request.body : "";
            }
            if (String(request.method || "").toUpperCase() === "POST") {
                return setJsonRequestBody(request, "{}");
            }
            return request;
        }

        if (U8_TOKEN_RE.test(url)) {
            const state = await loadState(context);
            if (!hasCred(state)) return request;
            const cred = await refreshBiliCred(context, state);
            if (!cred) return request;
            return setJsonRequestBody(request, buildU8GetTokenBody(request.body, cred));
        }

        if (AUTH_JUMP_RE.test(url)) {
            const state = await loadState(context);
            if (hasCred(state) && String(request.method || "").toUpperCase() === "POST") {
                return setJsonRequestBody(request, "{}");
            }
            return request;
        }

        return request;
    }

    async function handleOnResponse(context, request, response) {
        const url = getReqUrl(request);

        const panelMatch = PANEL_RE.exec(url);
        if (panelMatch) {
            return handlePanel(context, panelMatch[1] || "", response);
        }

        const proxyU8Match = PROXY_U8_RE.exec(url);
        if (proxyU8Match) {
            const state = await loadState(context);
            const base = (state.routes && state.routes.u8Base ? state.routes.u8Base : CFG.defaultU8Base).replace(/\/+$/, "");
            const cleanSub = "/" + String(proxyU8Match[1] || "").replace(/^\/+/, "");
            const qs = proxyU8Match[2] ? "?" + proxyU8Match[2] : "";
            const targetUrl = base + cleanSub + qs;

            let origBody = typeof request.body === "string" ? request.body : "";
            const slotKey = U8_BODY_KEY + ":" + String(request.path || "");
            if (context && isPlainObject(context.session) && typeof context.session[slotKey] === "string") {
                origBody = context.session[slotKey];
                delete context.session[slotKey];
            }

            let sendBody = origBody;
            if (/^\/user\/v1\/getToken$/i.test(cleanSub) && hasCred(state)) {
                const cred = await refreshBiliCred(context, state);
                if (cred) {
                    sendBody = buildU8GetTokenBody(origBody, cred);
                }
            }

            try {
                const method = String(request.method || "POST").toUpperCase();
                const text = await fetchText(targetUrl, method, {
                    "Content-Type": "application/json",
                }, method === "GET" || method === "HEAD" ? "" : sendBody);
                response.statusCode = 200;
                response.headers = {
                    "Content-Type": "application/json; charset=utf-8",
                    "Content-Length": String(utf8ToBytes(text || "{}").length),
                    "Cache-Control": "no-store",
                };
                response.body = text || "{}";
                return response;
            } catch (_) {
                return setJsonResponse(response, 502, { result: 1, error: "u8 proxy error" });
            }
        }

        const state = await loadState(context);
        if (!hasCred(state)) return response;

        const authJumpMatch = AUTH_JUMP_RE.exec(url);
        if (authJumpMatch) {
            const apiPath = authJumpMatch[1] || "";
            const biliUid = String(state.cred.uid);
            const biliNick = String(state.cred.nick || biliUid);
            const mockScanId = "ak_bili_jump_" + biliUid;
            const mockScanCode = "ak_bili_scancode_" + biliUid;
            const mockToken = "ak_bili_mock_token_" + biliUid;
            const mockCode = "ak_bili_mock_code_" + biliUid;
            const mockDeviceToken = "ak_bili_mock_dev_" + biliUid;

            let data = {};
            if (/^\/general\/v1\/gen_scan\/login$/i.test(apiPath)) {
                data = {
                    scanId: mockScanId,
                    scanUrl: "hypergryph://scan_login?scanId=" + mockScanId,
                };
            } else if (/^\/general\/v1\/scan_status$/i.test(apiPath)) {
                data = { scanCode: mockScanCode };
            } else if (/^\/user\/auth\/v[12]\/token_by_scan_code$/i.test(apiPath)) {
                data = {
                    token: mockToken,
                    hgId: biliUid,
                    deviceToken: mockDeviceToken,
                    rememberLogin: false,
                    isTemporary: true,
                };
            } else if (/^\/user\/info\/v1\/basic$/i.test(apiPath)) {
                data = {
                    hgId: biliUid,
                    phone: "138****0000",
                    email: "",
                    identityNum: "110101********0000",
                    identityName: biliNick,
                    isMinor: false,
                    isLatestUserAgreement: true,
                    updatedAgreement: [],
                };
            } else if (/^\/user\/oauth2\/v[12]\/grant$/i.test(apiPath)) {
                data = { uid: biliUid, code: mockCode, token: mockToken };
            }

            return setJsonResponse(response, 200, { status: 0, type: "A", msg: "OK", data });
        }

        const netCfgMatch = NET_CFG_RE.exec(url);
        if (netCfgMatch) {
            try {
                const prefix = netCfgMatch[1];
                const qs = netCfgMatch[4] ? "?" + netCfgMatch[4] : "";
                const biliText = await fetchText(prefix + "/bilibili/Android/network_config" + qs, "GET", {});
                const biliObj = JSON.parse(biliText || "{}");
                if (isPlainObject(biliObj) && biliObj.gs) {
                    try {
                        const offObj = JSON.parse(typeof response.body === "string" ? response.body : "{}");
                        if (isPlainObject(offObj)) {
                            if (offObj.hu) biliObj.hu = offObj.hu;
                            if (offObj.hv) biliObj.hv = offObj.hv;
                            if (offObj.pkgIOS) biliObj.pkgIOS = offObj.pkgIOS;
                            if (!biliObj.as && offObj.as) biliObj.as = offObj.as;
                        }
                    } catch (_) {}

                    const u8Url = String(biliObj.u8 || "").replace(/\/+$/, "");
                    if (u8Url && (!state.routes || u8Url !== state.routes.u8Base)) {
                        state.routes = { u8Base: u8Url };
                        await saveState(context, state);
                    }
                    if (biliObj.u8 !== undefined) biliObj.u8 = PROXY_U8_BASE;

                    return setJsonResponse(response, 200, biliObj);
                }
            } catch (_) {}
            return response;
        }

        if (REMOTE_CFG_RE.test(url)) {
            try {
                const obj = JSON.parse(typeof response.body === "string" ? response.body : "{}");
                if (isPlainObject(obj)) {
                    obj.enableLegacyCertValidate = false;
                    return setJsonResponse(response, 200, obj);
                }
            } catch (_) {}
            return response;
        }

        return response;
    }

    return { handleOnRequest, handleOnResponse };
})();

async function onRequest(context, request) {
    return _AK_BILI.handleOnRequest(context, request);
}

async function onResponse(context, request, response) {
    return _AK_BILI.handleOnResponse(context, request, response);
}
