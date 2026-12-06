/**
 * Extractor de JiruPlus (Latanime).
 *
 * Portado de `JiruHub/extensions/jiruplus.js` v0.1.7. Conserva el mismo orden
 * de servidores, los mismos endpoints de Byse/VOE y el mismo parseo. No se ha
 * añadido ningún dominio que no estuviera en la extensión.
 */

import { createDecipheriv } from "node:crypto";
import {
  cleanText,
  decodeEntities,
  type ExtractedStream,
  type Extractor,
  fetchText,
  fixUrl,
  HTML_ACCEPT,
  locateScript,
  originOf,
  randomString,
  requestJson,
  unpack,
  DESKTOP_UA,
} from "./common.js";

const SITE = "https://latanime.org";
const UA = DESKTOP_UA;

const BYSE_RE = /(byse[a-z0-9]*\.|filemoon\.|filemooon|moonplayer|398fitus)/i;
const VOE_RE =
  /(voe\.sx|v-?o-?e\.|voe-video|johnfullwonder|charlestoughrace|derricknationtop|timmaybealready|richardquestionbuilding|nicolehappyoutside|rebeccapracticeloss|jenniferperformer|reitshof|ashleyhardat)/i;
const VOE_MIRRORS = [
  "ashleyhardat.com",
  "derricknationtop.com",
  "johnfullwonder.com",
  "charlestoughrace.com",
  "timmaybealready.com",
  "richardquestionbuilding.com",
  "nicolehappyoutside.com",
  "rebeccapracticeloss.com",
];

interface Server {
  name: string;
  url: string;
}

interface BysePlayback {
  algorithm?: string;
  iv?: string;
  payload?: string;
  key_parts?: string[];
  version?: number;
  expires_at?: string;
}

interface BysePayload {
  sources?: { url?: string; file?: string; mime_type?: string }[];
  source?: string;
  expires_at?: string;
}

const serverCache = new Map<string, { servers: Server[]; savedAt: number }>();

function reqHeaders(referer: string): Record<string, string> {
  return {
    Referer: referer,
    Accept: HTML_ACCEPT,
    "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
    "User-Agent": UA,
  };
}

function rankHost(url: string): number {
  const host = (String(url || "").match(/^https?:\/\/([^/]+)/i) || ["", ""])[1].toLowerCase();
  if (host.includes("byse") || host.includes("filemoon")) return 0;
  if (
    host.includes("voe") ||
    host.includes("derricknationtop") ||
    host.includes("ashleyhardat")
  ) {
    return 1;
  }
  if (host.includes("mixdrop") || host.includes("mxdrop")) return 2;
  if (host.includes("mp4upload")) return 3;
  if (host.includes("dood") || host.includes("playmogo") || host.includes("ds2")) return 4;
  return 9;
}

function parseServers(html: string): Server[] {
  const out: Server[] = [];
  let re = /<a\b[^>]*\bdata-player=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const url = fixUrl(base64ToText(match[1]));
    if (!url) continue;
    const name = cleanText(match[2]);
    out.push({ name: name || `Servidor ${out.length + 1}`, url });
  }
  if (!out.length) {
    re = /<a\b[^>]*\bdata-video=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    while ((match = re.exec(html))) {
      const url = fixUrl(base64ToText(match[1]));
      if (url) out.push({ name: "Servidor", url });
    }
  }
  return out;
}

function base64ToText(value: string): string {
  const normalized = String(value ?? "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/[^A-Za-z0-9+/]/g, "");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function createStream(
  streamUrl: string,
  referer: string,
  headers: Record<string, string>,
  expiresAt?: string,
): ExtractedStream {
  return {
    streamUrl: fixUrl(streamUrl),
    referer,
    headers: {
      Referer: referer,
      Origin: originOf(referer),
      "User-Agent": UA,
      ...headers,
    },
    expiresAt:
      expiresAt && !Number.isNaN(Date.parse(expiresAt))
        ? new Date(expiresAt).toISOString()
        : new Date(Date.now() + 10 * 60_000).toISOString(),
  };
}

async function getServers(pageUrl: string): Promise<Server[]> {
  const hit = serverCache.get(pageUrl);
  if (hit && Date.now() - hit.savedAt < 60_000) return hit.servers;
  const page = await fetchText(pageUrl, { headers: reqHeaders(pageUrl) });
  if (page.status >= 400) {
    throw new Error(`Latanime respondió HTTP ${page.status}`);
  }
  const servers = parseServers(page.text);
  serverCache.set(pageUrl, { servers, savedAt: Date.now() });
  if (serverCache.size > 100) {
    const oldest = [...serverCache.entries()].sort(
      (a, b) => a[1].savedAt - b[1].savedAt,
    )[0];
    if (oldest) serverCache.delete(oldest[0]);
  }
  return servers;
}

async function resolveEmbed(embed: string, referer: string): Promise<ExtractedStream | null> {
  const src = fixUrl(embed);
  if (!src) return null;
  if (/\.m3u8(?:\?|#|$)/i.test(src) || /\.mp4(?:\?|#|$)/i.test(src)) {
    return createStream(src, referer, {});
  }

  if (BYSE_RE.test(src)) {
    const byse = await resolveByse(src);
    if (byse) return byse;
  }
  if (VOE_RE.test(src)) {
    const voe = await resolveVoe(src);
    if (voe) return voe;
  }

  let html = "";
  try {
    const response = await fetchText(src, {
      headers: { Referer: referer, "User-Agent": UA },
    });
    if (response.status < 400) html = response.text;
  } catch {
    html = "";
  }
  if (!html) return null;

  if (html.includes("/pass_md5/")) {
    const dood = await resolveDood(src, html);
    if (dood) return dood;
  }
  if (html.includes("MDCore")) {
    const mixdrop = resolveMixdrop(html);
    if (mixdrop) return mixdrop;
  }
  if (html.includes("eval(function(p,a,c,k,e")) {
    const filemoon = resolveFilemoon(html, src);
    if (filemoon) return filemoon;
  }
  return findStream(html, src);
}

/* -------------------------------------------------------------------------- */
/* Byse / Filemoon                                                            */
/* -------------------------------------------------------------------------- */

async function resolveByse(embed: string): Promise<ExtractedStream | null> {
  const src = fixUrl(embed);
  const origin = originOf(src);
  const idMatch = src.match(/\/(?:e|v|embed)\/([A-Za-z0-9]+)/);
  if (!origin || !idMatch) return null;
  const id = idMatch[1];
  const parent = `${origin}/e/${id}`;

  const base: Record<string, string> = {
    "User-Agent": UA,
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
    "X-Requested-With": "XMLHttpRequest",
    Origin: origin,
    Referer: parent,
  };

  const details = await requestJson<{ embed_frame_url?: string }>(
    `${origin}/api/videos/${id}/embed/details`,
    { headers: base, timeoutMs: 15_000 },
  );
  const iframe = details.data?.embed_frame_url;
  if (!iframe) return null;
  const io = originOf(iframe) || origin;
  const frame: Record<string, string> = {
    ...base,
    Origin: io,
    Referer: iframe,
    "x-embed-parent": parent,
  };

  await requestJson(`${io}/api/videos/${id}/embed/settings`, {
    headers: frame,
    timeoutMs: 15_000,
  }).catch(() => undefined);

  const viewer = randomString(16) + randomString(16);
  const device = randomString(16) + randomString(16);
  const auth: Record<string, string> = {
    ...frame,
    Cookie: `byse_viewer_id=${viewer}; byse_device_id=${device}`,
  };

  const captcha = await requestJson<{ pow_token?: string }>(
    `${io}/api/videos/${id}/embed/captcha`,
    {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: "{}",
      timeoutMs: 15_000,
    },
  );
  const token = captcha.data?.pow_token;
  if (!token) return null;

  const playback = await requestJson<{ playback?: BysePlayback }>(
    `${io}/api/videos/${id}/embed/playback`,
    {
      method: "POST",
      headers: {
        ...auth,
        "Content-Type": "application/json",
        "X-Captcha-Token": token,
      },
      body: JSON.stringify({
        fingerprint: { token, viewer_id: viewer, device_id: device },
      }),
      timeoutMs: 20_000,
    },
  );
  const encrypted = playback.data?.playback;
  if (!encrypted) return null;

  const decrypted = decryptByse(encrypted);
  if (!decrypted) return null;

  const list = decrypted.sources ?? [];
  let pick = "";
  let mime = "";
  for (const source of list) {
    const url = source?.url || source?.file;
    if (!url) continue;
    const mimeType = String(source.mime_type || "");
    if (!pick || /mpegurl/i.test(mimeType)) {
      pick = url;
      mime = mimeType;
    }
    if (/mpegurl/i.test(mime)) break;
  }
  if (!pick) return null;

  const streamUrl = fixUrl(pick, io);
  const isHls = /\.m3u8/i.test(streamUrl) || /mpegurl/i.test(mime);
  if (!isHls && !/\.mp4/i.test(streamUrl)) return null;

  return createStream(
    streamUrl,
    `${origin}/`,
    { Referer: `${origin}/`, "User-Agent": UA },
    decrypted.expires_at ?? encrypted.expires_at,
  );
}

function decryptByse(value: BysePlayback): BysePayload | null {
  try {
    if (!value.iv || !value.payload || !Array.isArray(value.key_parts)) return null;
    const parts = value.key_parts;
    let selected = parts;
    const version = Number(value.version);
    if (version >= 1 && version <= 20) {
      const first = version;
      const second = 31 - version;
      if (first <= parts.length && second <= parts.length) {
        selected = [parts[first - 1], parts[second - 1]];
      }
    }

    const key = Buffer.concat(selected.map(base64UrlBuffer));
    const payload = base64UrlBuffer(value.payload);
    if (payload.length <= 16) return null;
    const ciphertext = payload.subarray(0, payload.length - 16);
    const iv = Buffer.concat([base64UrlBuffer(value.iv), Buffer.from([0, 0, 0, 2])]);
    const decipher = createDecipheriv("aes-256-ctr", key, iv);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(plain.toString("utf8")) as BysePayload;
  } catch {
    return null;
  }
}

function base64UrlBuffer(value: string): Buffer {
  let normalized = String(value ?? "").replace(/-/g, "+").replace(/_/g, "/");
  while (normalized.length % 4) normalized += "=";
  return Buffer.from(normalized, "base64");
}

/* -------------------------------------------------------------------------- */
/* VOE                                                                        */
/* -------------------------------------------------------------------------- */

async function resolveVoe(embed: string): Promise<ExtractedStream | null> {
  const src = fixUrl(embed);
  const id = (src.split("?")[0].split("/").filter(Boolean).pop() || "").trim();
  if (!id) return null;
  const search = (src.match(/\?[^#]*/) || [""])[0];
  const host = (originOf(src) || "").replace(/^https?:\/\//i, "");
  if (!host) return null;

  const hosts = [host, ...VOE_MIRRORS];
  const seen = new Set<string>();
  let html = "";
  let origin = originOf(src);

  for (const candidate of hosts) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    const page = `https://${candidate}/e/${id}${search}`;
    let response;
    try {
      response = await fetchText(page, {
        headers: {
          Referer: "https://google.com/",
          "User-Agent": UA,
          Accept: HTML_ACCEPT,
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
        },
        timeoutMs: 15_000,
      });
    } catch {
      continue;
    }
    if (response.status >= 400 || !response.text) continue;
    let text = response.text;

    const redirect = text.match(/window\.location\.href\s*=\s*['"](https?:\/\/[^'"]+)['"]/i);
    if (redirect && !text.includes("application/json")) {
      try {
        const followed = await fetchText(redirect[1], {
          headers: { Referer: page, "User-Agent": UA },
          timeoutMs: 15_000,
        });
        if (followed.status < 400 && followed.text) {
          text = followed.text;
          origin = originOf(redirect[1]) || origin;
        }
      } catch {
        // Se conserva la respuesta del espejo actual.
      }
    }

    if (
      text.includes('<script type="application/json">["') ||
      /\.m3u8/i.test(text)
    ) {
      html = text;
      break;
    }
  }
  if (!html) return null;

  let url = "";
  const jsonMatch = html.match(
    /<script type="application\/json">\["([^"]+)"\]<\/script>/,
  );
  if (jsonMatch) {
    const config = decodeVoe(jsonMatch[1]);
    if (config) url = config.source || config.file || "";
  }

  if (!url) {
    const decodeMatch = html.match(/decodeURI\(['"]([^'"]+)['"]\)/i);
    if (decodeMatch) {
      try {
        const decoded = decodeURIComponent(decodeMatch[1]);
        let offset = "";
        for (let index = 0; index < decoded.length; index += 1) {
          offset += String.fromCharCode(decoded.charCodeAt(index) - 3);
        }
        const reversed = offset.split("").reverse().join("");
        const base64 = reversed.match(/[A-Za-z0-9+/=]{50,}/);
        if (base64) {
          const config = JSON.parse(
            Buffer.from(base64[0], "base64").toString("utf8"),
          ) as { file?: string; source?: string; url?: string };
          url = config.file || config.source || config.url || "";
        }
      } catch {
        // Variante no presente.
      }
    }
  }

  if (!url) {
    const direct = html.match(/['"](https?:\/\/[^'"]+\.m3u8[^'"]*)['"]/i);
    if (direct) url = direct[1];
  }
  if (!url) return null;

  url = fixUrl(url, origin);
  if (search && !url.includes("t=")) {
    url += (url.includes("?") ? "&" : "?") + search.substring(1);
  }

  return createStream(
    url,
    `${origin}/`,
    { Referer: `${origin}/`, "User-Agent": UA },
  );
}

function decodeVoe(encoded: string): { source?: string; file?: string } | null {
  try {
    const rot = String(encoded || "").replace(/[a-zA-Z]/g, (char) => {
      const code = char.charCodeAt(0);
      return String.fromCharCode(
        (char <= "Z" ? 90 : 122) >= code + 13 ? code + 13 : code - 13,
      );
    });
    let text = rot;
    for (const tag of ["@$", "^^", "~@", "%?", "*~", "!!", "#&"]) {
      text = text.split(tag).join("");
    }
    const first = base64UrlBuffer(text).toString("latin1");
    let offset = "";
    for (let index = 0; index < first.length; index += 1) {
      offset += String.fromCharCode(first.charCodeAt(index) - 3);
    }
    const reversed = offset.split("").reverse().join("");
    return JSON.parse(base64UrlBuffer(reversed).toString("utf8")) as {
      source?: string;
      file?: string;
    };
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* DoodStream                                                                 */
/* -------------------------------------------------------------------------- */

async function resolveDood(
  embed: string,
  html: string,
): Promise<ExtractedStream | null> {
  const host = (embed.match(/^https?:\/\/[^/]+/) || [""])[0];
  const after = html.split("/pass_md5/")[1];
  if (!host || !after) return null;
  const md5 = after.split(/['")\s]/)[0];
  if (!md5) return null;
  const token = md5.split("/").pop() || "";

  const response = await fetchText(`${host}/pass_md5/${md5}`, {
    headers: { Referer: embed, "User-Agent": UA },
    timeoutMs: 15_000,
  });
  const base = response.text;
  if (response.status >= 400 || !base || base.includes("RELOAD")) return null;

  const url =
    base.replace(/\s+$/, "") +
    randomString(10) +
    `?token=${token}&expiry=${Date.now()}`;
  return createStream(url, `${host}/`, {
    Referer: `${host}/`,
    "User-Agent": UA,
  });
}

/* -------------------------------------------------------------------------- */
/* MixDrop / Filemoon / genérico                                              */
/* -------------------------------------------------------------------------- */

function resolveMixdrop(html: string): ExtractedStream | null {
  const region = locateScript(html, "MDCore");
  const unpacked = unpack(region);
  if (!unpacked) return null;
  let url =
    (unpacked.match(/Core\.wurl\s*=\s*["']([^"']+)["']/) || [])[1] ||
    (unpacked.match(/wurl\s*=\s*["']([^"']+)["']/) || [])[1] ||
    "";
  if (!url) return null;
  url = fixUrl(url);
  if (!url) return null;
  return createStream(url, "https://mixdrop.co/", {
    Referer: "https://mixdrop.co/",
    "User-Agent": UA,
  });
}

function resolveFilemoon(html: string, referer: string): ExtractedStream | null {
  const region = locateScript(html, "m3u8");
  const unpacked = unpack(region);
  if (!unpacked) return null;
  const file = unpacked.match(/file\s*:\s*["']([^"']+)["']/);
  if (!file) return null;
  return createStream(file[1], referer, {
    Referer: referer,
    "User-Agent": UA,
  });
}

function findStream(text: string, referer: string): ExtractedStream | null {
  if (!text) return null;

  let match =
    text.match(/src\s*:\s*["'](https?:[^"']+\.mp4[^"']*)["']/i) ||
    text.match(/["'](https?:\\?\/\\?\/[^"'<>\s]+?\.mp4[^"'<>\s]*)["']/i);
  if (match) {
    return createStream(match[1], referer, { Referer: referer, "User-Agent": UA });
  }

  match =
    text.match(/["'](https?:\\?\/\\?\/[^"'<>\s]+?\.m3u8[^"'<>\s]*)["']/i) ||
    text.match(/(https?:\\?\/\\?\/[^"'<>\s]+?\.m3u8[^"'<>\s]*)/i);
  if (match) {
    return createStream(match[1], referer, { Referer: referer, "User-Agent": UA });
  }

  if (text.includes("eval(function(p,a,c,k,e")) {
    const unpacked = unpack(text);
    if (unpacked) {
      const file = unpacked.match(/file\s*:\s*["']([^"']+)["']/);
      if (file) {
        return createStream(file[1], referer, {
          Referer: referer,
          "User-Agent": UA,
        });
      }
    }
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Extractor                                                                  */
/* -------------------------------------------------------------------------- */

export const jiruplus: Extractor = {
  id: "jiruplus",

  acceptsUrl(pageUrl: string): boolean {
    try {
      const host = new URL(pageUrl).hostname.toLowerCase();
      return host === "latanime.org" || host.endsWith(".latanime.org");
    } catch {
      return false;
    }
  },

  async direct(pageUrl: string): Promise<ExtractedStream | null> {
    const servers = await getServers(pageUrl);
    if (!servers.length) {
      const page = await fetchText(pageUrl, { headers: reqHeaders(pageUrl) });
      const inline = findStream(page.text, pageUrl);
      if (inline) return inline;
      throw new Error("La página del episodio no tiene servidores ni stream inline");
    }

    const ordered = [...servers].sort((a, b) => rankHost(a.url) - rankHost(b.url));
    const errors: string[] = [];
    for (const server of ordered) {
      try {
        const resolved = await resolveEmbed(server.url, pageUrl);
        if (resolved) return resolved;
        errors.push(`${server.name}: sin stream`);
      } catch (error) {
        errors.push(
          `${server.name}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    throw new Error(`Ningún servidor resolvió (${errors.join("; ")})`);
  },

  async playwrightTarget(pageUrl: string): Promise<string | null> {
    try {
      const servers = await getServers(pageUrl);
      const ordered = [...servers].sort((a, b) => rankHost(a.url) - rankHost(b.url));
      return ordered.find((server) => rankHost(server.url) < 9)?.url ?? ordered[0]?.url ?? null;
    } catch {
      return null;
    }
  },

  refererFor(_streamUrl: string, target: string): string {
    return `${originOf(target)}/`;
  },
};
