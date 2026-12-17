export function parseIsoDuration(value: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  if (!match) {
    return 0;
  }
  const [, hours = '0', minutes = '0', seconds = '0'] = match;

  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}
