/**
 * securely extracts the client IP address from the request headers.
 *
 * Vulnerability Context:
 * The `X-Forwarded-For` header can be spoofed by clients. A malicious client can send
 * `X-Forwarded-For: fake-ip`. If the Load Balancer appends the real IP, the header becomes
 * `fake-ip, real-ip`.
 *
 * Insecure approach: `header.split(',')[0]` returns `fake-ip`.
 * Secure approach: Take the *last* IP in the list, as it was appended by the trusted Load Balancer.
 *
 * @param headersList - The headers object (compatible with standard Headers or Next.js ReadonlyHeaders)
 * @returns The client IP address or 'unknown'
 */
export function getClientIp(headersList: { get(name: string): string | null }): string {
  const xForwardedFor = headersList.get('x-forwarded-for');

  if (!xForwardedFor) {
    return 'unknown';
  }

  // Split by comma and trim whitespace
  const ips = xForwardedFor.split(',').map(ip => ip.trim());

  // Return the last IP in the list
  // This assumes the application is behind a trusted proxy/LB that appends the IP.
  return ips[ips.length - 1] || 'unknown';
}
