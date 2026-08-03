// Splits free text by spaces/commas into single-word "#tag" tokens.
export const parseHashtags = (input: string, maxLength?: number): string[] => {
  return input
    .replace(/,/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .map((w) => (w.startsWith('#') ? w : `#${w}`))
    .map((w) => (maxLength && w.length > maxLength ? w.slice(0, maxLength) : w));
};
