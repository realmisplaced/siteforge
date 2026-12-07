import type { Industry, IndustryInput } from '../types';
import { CREATIVE } from './creative';
import { FOOD } from './food';
import { LOCAL } from './local';
import { MORE } from './more';

function complete(input: IndustryInput): Industry {
  return {
    schemaType: 'LocalBusiness',
    secondary: { labels: ['Learn more'], href: '/#about' },
    pages: [],
    lines: {},
    lists: {},
    ...input,
  };
}

/** Every site type the brain knows. To teach it a new one, add an entry to one of the files here. */
export const INDUSTRIES: Industry[] = [...FOOD, ...LOCAL, ...MORE, ...CREATIVE].map(complete);

const BY_ID = new Map(INDUSTRIES.map((i) => [i.id, i]));

export function getIndustry(id: string | undefined): Industry {
  return BY_ID.get(id ?? '') ?? BY_ID.get('business')!;
}
