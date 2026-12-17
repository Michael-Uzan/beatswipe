// Regex, not `URL`: multi-host mongo urls (h1:27017,h2:27017) aren't valid WHATWG URLs.
export function redactUrl(url: string): string {
  const match = /^([a-z][a-z0-9+.-]*:\/\/)([^/?#]*)(.*)$/i.exec(url);
  if (!match) {
    return '<invalid url>';
  }
  const [, scheme = '', authority = '', rest = ''] = match;
  const atIndex = authority.lastIndexOf('@');
  if (atIndex === -1) {
    return url;
  }
  const hosts = authority.slice(atIndex + 1);

  return `${scheme}***@${hosts}${rest}`;
}
