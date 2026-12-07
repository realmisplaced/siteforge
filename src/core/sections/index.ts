import { about, cards, features, richtext, services, stats, steps } from './content';
import { blog, products } from './extra';
import { hero } from './hero';
import { contact, cta, faq, gallery, logos, menu, pricing, team, testimonials } from './more';
import type { SectionDef } from './types';

export const SECTIONS: SectionDef[] = [
  hero, features, about, services, steps, stats, testimonials, logos, team,
  pricing, menu, products, gallery, blog, faq, cta, contact, cards, richtext,
];

const BY_TYPE = new Map(SECTIONS.map((s) => [s.type, s]));

export function getSection(type: string): SectionDef | undefined {
  return BY_TYPE.get(type);
}

export function getVariant(def: SectionDef, id: string) {
  return def.variants.find((v) => v.id === id) ?? def.variants[0]!;
}

export type { Field, RenderCtx, SampleCtx, SectionDef, VariantDef } from './types';
