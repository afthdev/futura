import type { HairTone, OutfitStyle, SkinTone } from '../types/wedding';

export const HAIR_COLORS: Record<HairTone, { base: string; shade: string }> = {
  ebony: { base: '#241C24', shade: '#161117' },
  espresso: { base: '#4C3026', shade: '#331E18' },
  chestnut: { base: '#965F3E', shade: '#6E4228' },
  auburn: { base: '#8F3A2B', shade: '#64241A' },
  honey: { base: '#D4A55B', shade: '#AC7E3B' },
  platinum: { base: '#EFEAE0', shade: '#C7C0B3' },
  silver: { base: '#C5C0C9', shade: '#95909B' },
  'rose-gold': { base: '#D9939B', shade: '#AD6A73' },
  midnight: { base: '#1F2942', shade: '#131A2D' },
};

export const SKIN_COLORS: Record<SkinTone, { base: string; shade: string; blush: string }> = {
  fair: { base: '#F9DEC9', shade: '#E2BEA4', blush: '#EA9EA2' },
  warm: { base: '#F2C7A6', shade: '#D9A785', blush: '#E2988E' },
  golden: { base: '#DFA77E', shade: '#C1865F', blush: '#D68278' },
  tan: { base: '#BE845E', shade: '#9B6542', blush: '#C27167' },
  deep: { base: '#8B5A3C', shade: '#694028', blush: '#A35852' },
};

export const OUTFIT_COLORS: Record<
  OutfitStyle,
  { kind: 'suit' | 'gown'; primary: string; secondary: string; accent: string; shoes: string }
> = {
  'slate-suit': {
    kind: 'suit',
    primary: '#4E5668',
    secondary: '#373E4D',
    accent: '#F5EFE9',
    shoes: '#25262E',
  },
  'navy-suit': {
    kind: 'suit',
    primary: '#2A395B',
    secondary: '#1B253E',
    accent: '#FAF5EE',
    shoes: '#1F1B1E',
  },
  'ivory-tux': {
    kind: 'suit',
    primary: '#EFE8DC',
    secondary: '#D2C6B5',
    accent: '#3F2733',
    shoes: '#3B2F2F',
  },
  'emerald-suit': {
    kind: 'suit',
    primary: '#264E40',
    secondary: '#19372C',
    accent: '#F6E8C8',
    shoes: '#1E1D1B',
  },
  'burgundy-suit': {
    kind: 'suit',
    primary: '#5E2034',
    secondary: '#3E1422',
    accent: '#FAF1EB',
    shoes: '#24151B',
  },
  'java-beskap': {
    kind: 'suit',
    primary: '#2B2229',
    secondary: '#7B4E2D',
    accent: '#E8C56E',
    shoes: '#231917',
  },
  'pearl-gown': {
    kind: 'gown',
    primary: '#FCF9F5',
    secondary: '#E7DDD3',
    accent: '#F4DFD5',
    shoes: '#D2C4B8',
  },
  'blush-gown': {
    kind: 'gown',
    primary: '#F6DCE2',
    secondary: '#DEBAC4',
    accent: '#FFF4F6',
    shoes: '#C89EA9',
  },
  'champagne-gown': {
    kind: 'gown',
    primary: '#F3E5C8',
    secondary: '#D9C59F',
    accent: '#FFF8EB',
    shoes: '#C2AE88',
  },
  'sage-gown': {
    kind: 'gown',
    primary: '#D2E2CF',
    secondary: '#AEC5AB',
    accent: '#F2F8F0',
    shoes: '#99B096',
  },
  'lavender-gown': {
    kind: 'gown',
    primary: '#E2D8F2',
    secondary: '#C2B3DC',
    accent: '#F8F4FF',
    shoes: '#AA9AC6',
  },
  'ivory-kebaya': {
    kind: 'gown',
    primary: '#F7EFE2',
    secondary: '#8C5B36',
    accent: '#E9C97B',
    shoes: '#6F482B',
  },
};
