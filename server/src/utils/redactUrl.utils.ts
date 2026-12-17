export function redactUrl(url: string): string {
  if (!URL.canParse(url)) {
    return '<invalid url>';
  }
  const parsed = new URL(url);
  if (!parsed.username && !parsed.password) {
    return url;
  }

  return `${parsed.protocol}//***@${parsed.host}${parsed.pathname}${parsed.search}`;
}
