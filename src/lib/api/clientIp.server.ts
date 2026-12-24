// The visitor's address as the published host reports it.
//
// Checked on the live site (2026-12-24): the host sets `cf-connecting-ip` and
// `x-real-ip` to the real peer address and replaces any value a caller sends.
// `x-forwarded-for` is NOT set by the host and arrives exactly as the caller
// wrote it, so it must never be used to identify or locate a visitor.
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^[0-9a-fA-F:]{2,39}$/;

export const isPublicIp = (ip: string): boolean =>
  (IPV4.test(ip) && !/^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) ||
  (IPV6.test(ip) && ip.includes(":") && !/^(::1?$|fe80:|fc|fd)/i.test(ip));

/** A well-formed public address from a host-set header, or null. */
export function clientIp(req: Request): string | null {
  for (const name of ["cf-connecting-ip", "x-real-ip"]) {
    const ip = req.headers.get(name)?.trim();
    if (ip && isPublicIp(ip)) return ip;
  }
  return null;
}
