/**
 * Pull a short plain-text teaser from raw MD/MDX body for ambient UI
 * (homepage gray-strip copy). Keeps the first few real paragraphs.
 */

/** Enough to fill the LG gray strip as vertical columns under the accordion. */
const MAX_CHARS = 960;
const MAX_PARAS = 6;
const MIN_PARA_CHARS = 8;

const stripMarkdownNoise = (body: string) =>
  body
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[\[([^[\]\n]+?)\]\]/g, '\n')
    .replace(/\[\[([^[\]|]+?)(?:\|([^[\]]+))?\]\]/g, '$2$1')
    .replace(/!\[[^\]]*]\([^)]+\)/g, '\n')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\*\*|__/g, '')
    .replace(/\*|_/g, '');

const isNavOrJunk = (para: string) => {
  if (para.length < MIN_PARA_CHARS) return true;
  if (/^上级[：:]/.test(para)) return true;
  if (/^(see also|toc|目录)/i.test(para)) return true;
  return false;
};

/**
 * First few body paragraphs as one plain string for decorative vertical type.
 */
export const excerptLeadingParagraphs = (body: string | undefined | null): string => {
  if (!body) return '';

  const cleaned = stripMarkdownNoise(body);
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map(part => part.replace(/\s+/g, ' ').trim())
    .filter(para => !isNavOrJunk(para));

  if (paragraphs.length === 0) {
    const fallback = cleaned.replace(/\s+/g, ' ').trim();
    return fallback.slice(0, MAX_CHARS);
  }

  const taken: string[] = [];
  for (const para of paragraphs) {
    if (taken.length >= MAX_PARAS) break;
    const joinedSoFar = taken.length === 0 ? '' : `${taken.join('　')}　`;
    if (joinedSoFar.length >= MAX_CHARS) break;

    const room = MAX_CHARS - joinedSoFar.length;
    if (para.length <= room) {
      taken.push(para);
      continue;
    }

    // Last partial paragraph so the strip still fills instead of stopping early.
    if (room > MIN_PARA_CHARS) {
      taken.push(`${para.slice(0, room - 1)}…`);
    }
    break;
  }

  return taken.join('　');
};
