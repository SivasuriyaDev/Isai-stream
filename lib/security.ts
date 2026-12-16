import net from 'node:net';

const PRIVATE_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^metadata\.google\.internal$/i,
];

export function isPrivateOrLoopbackIp(ip: string): boolean {
  const normalized = ip.replace(/^\[|\]$/g, '').toLowerCase();

  if (normalized === '::1' || normalized === '::' || normalized === '0.0.0.0') {
    return true;
  }

  // IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) {
      return isPrivateOrLoopbackIp(v4);
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }

  if (net.isIPv6(normalized)) {
    // Link-local fe80::/10, Unique local fc00::/7
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd')
    ) {
      return true;
    }
  }

  return false;
}

export function validateExternalHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!host) return null;

    if (PRIVATE_HOSTNAME_PATTERNS.some((re) => re.test(host))) {
      return null;
    }

    if (net.isIP(host) && isPrivateOrLoopbackIp(host)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

const TRUSTED_AUDIO_CDN_HOSTS = [
  'saavncdn.com',
  'saavn.cdn.jio.com',
  'saavn.sumit.co',
  'saavn.dev',
  'itunes.apple.com',
  'audio-ssl.itunes.apple.com',
];

export function isAllowedAudioCdnHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return TRUSTED_AUDIO_CDN_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

export function isAllowedIsaiminiUrl(rawUrl: string, configuredBaseUrl: string): boolean {
  if (
    rawUrl.startsWith('isaimini-catalog://') ||
    rawUrl.startsWith('saavn://') ||
    rawUrl.startsWith('itunes://')
  ) {
    return true;
  }
  const target = validateExternalHttpUrl(rawUrl);
  if (!target) return false;

  const targetHost = target.hostname.toLowerCase();
  if (isAllowedAudioCdnHost(targetHost)) {
    return true;
  }

  const base = validateExternalHttpUrl(configuredBaseUrl);
  if (!base) return false;
  const baseHost = base.hostname.toLowerCase();

  if (targetHost === baseHost || targetHost.endsWith(`.${baseHost}`)) {
    return true;
  }

  // Allow common known isaimini download CDN subdomains / mirrors
  if (targetHost.includes('isaimini')) {
    return true;
  }

  return false;
}

export function normalizeMirrorBaseUrl(rawUrl: string): string | null {
  const parsed = validateExternalHttpUrl(rawUrl);
  if (!parsed) return null;
  return `${parsed.protocol}//${parsed.host}`;
}

export function sanitizeSearchQuery(q: string): string {
  return q.replace(/[<>]/g, '').trim().slice(0, 120);
}
