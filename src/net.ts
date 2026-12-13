import { lookup as dnsLookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import zlib from 'node:zlib';

export const USER_AGENT = 'groundseo/0.1 (+SEO audit tool)';
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 25_000;
const MAX_HOPS = 10;

const blocked = new BlockList();
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, bits, 'ipv4');
for (const [net, bits] of [['::', 128], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) {
  blocked.addSubnet(net, bits, 'ipv6');
}

const loopback = new BlockList();
loopback.addSubnet('127.0.0.0', 8, 'ipv4');
loopback.addAddress('::1', 'ipv6');

export function addressAllowed(address: string, allowLoopback: boolean): boolean {
  const family = isIP(address) === 6 ? 'ipv6' : 'ipv4';
  if (loopback.check(address, family)) return allowLoopback;
  return !blocked.check(address, family);
}

const isLoopbackName = (host: string): boolean =>
  host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '[::1]';

/** Checks the address at connect time, so a hostname cannot resolve differently after the check. */
const guardedLookup = (allowLoopback: boolean): LookupFunction => (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '', 4);
    const bad = addresses.find((a) => !addressAllowed(a.address, allowLoopback));
    if (bad) return callback(new Error(`Refused non-public address ${bad.address} for ${hostname}`), '', 4);
    if ((options as { all?: boolean }).all) return (callback as (e: null, a: typeof addresses) => void)(null, addresses);
    callback(null, addresses[0]!.address, addresses[0]!.family);
  });
};

export interface Hop {
  url: string;
  status: number;
}

export interface Fetched {
  requestedUrl: string;
  url: string;
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
  bytes: number;
  truncated: boolean;
  hops: Hop[];
}

export function parseUrl(input: string): URL {
  const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Only http and https URLs are supported.');
  url.hash = '';
  return url;
}

function once(url: URL, allowLoopback: boolean, extra: http.OutgoingHttpHeaders, timeoutMs: number): Promise<Omit<Fetched, 'requestedUrl' | 'url' | 'hops'>> {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host) && !addressAllowed(host, allowLoopback)) {
    return Promise.reject(new Error(`Refused non-public address ${host}`));
  }
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const request = client.get(
      url,
      {
        headers: { 'user-agent': USER_AGENT, accept: '*/*', 'accept-encoding': 'gzip, deflate, br', ...extra },
        lookup: guardedLookup(allowLoopback),
        signal: AbortSignal.timeout(timeoutMs),
      },
      (response) => {
        const encoding = response.headers['content-encoding'];
        const stream =
          encoding === 'gzip' ? response.pipe(zlib.createGunzip())
          : encoding === 'br' ? response.pipe(zlib.createBrotliDecompress())
          : encoding === 'deflate' ? response.pipe(zlib.createInflate())
          : response;
        const chunks: Buffer[] = [];
        let bytes = 0;
        let truncated = false;
        const done = () =>
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString('utf8'),
            bytes,
            truncated,
          });
        stream.on('data', (chunk: Buffer) => {
          if (truncated) return;
          bytes += chunk.length;
          chunks.push(chunk);
          if (bytes > MAX_BYTES) {
            truncated = true;
            done();
            response.destroy();
          }
        });
        stream.on('end', done);
        stream.on('error', reject);
        response.on('error', reject);
      },
    );
    request.on('error', reject);
  });
}

/** GET with redirects followed by hand, so every hop is recorded and checked. */
export interface FetchOptions {
  headers?: http.OutgoingHttpHeaders;
  timeoutMs?: number;
}

export async function fetchUrl(input: string, { headers = {}, timeoutMs = TIMEOUT_MS }: FetchOptions = {}): Promise<Fetched> {
  const first = parseUrl(input);
  const allowLoopback = isLoopbackName(first.hostname);
  const hops: Hop[] = [];
  let current = first;
  for (let i = 0; i <= MAX_HOPS; i++) {
    const response = await once(current, allowLoopback, headers, timeoutMs);
    const location = response.headers.location;
    if (response.status >= 300 && response.status < 400 && location) {
      hops.push({ url: current.href, status: response.status });
      current = parseUrl(new URL(location, current).href);
      continue;
    }
    return { ...response, requestedUrl: first.href, url: current.href, hops };
  }
  throw new Error(`More than ${MAX_HOPS} redirects from ${first.href}`);
}
