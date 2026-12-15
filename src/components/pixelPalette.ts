import type { HairTone, OutfitStyle, SkinTone } from '../types/wedding';

export const HAIR_COLORS: Record<
  HairTone,
  { base: string; shade: string; highlight: string; outline: string }
> = {
  ebony: { base: '#342B3A', shade: '#211A27', highlight: '#5A4D66', outline: '#18121E' },
  espresso: { base: '#5E3B2D', shade: '#3F241B', highlight: '#895C49', outline: '#2C1811' },
  chestnut: { base: '#A66942', shade: '#7A492B', highlight: '#D4986C', outline: '#522E1A' },
  auburn: { base: '#A84734', shade: '#782D1F', highlight: '#DA7458', outline: '#4E1B12' },
  honey: { base: '#DFB364', shade: '#B5873B', highlight: '#F9DC96', outline: '#7A5923' },
  platinum: { base: '#F0EBE2', shade: '#C9C0B4', highlight: '#FFFDF9', outline: '#8E8478' },
  silver: { base: '#C7C1CE', shade: '#968FA0', highlight: '#ECE8F2', outline: '#635D6D' },
  'rose-gold': { base: '#E298A3', shade: '#B56B77', highlight: '#FBC7CF', outline: '#7D424C' },
  midnight: { base: '#2D3F68', shade: '#1D2947', highlight: '#536D9E', outline: '#131C33' },
};

export const SKIN_COLORS: Record<
  SkinTone,
  { base: string; shade: string; highlight: string; blush: string; outline: string }
> = {
  fair: {
    base: '#FBE3CF',
    shade: '#E6C2A8',
    highlight: '#FFF2E6',
    blush: '#F2A0A6',
    outline: '#9C7360',
  },
  warm: {
    base: '#F4CCA9',
    shade: '#DBA986',
    highlight: '#FDE0C6',
    blush: '#EB9791',
    outline: '#8E624C',
  },
  golden: {
    base: '#E2AB82',
    shade: '#C48A62',
    highlight: '#F2C5A1',
    blush: '#DC837A',
    outline: '#7B4E37',
  },
  tan: {
    base: '#C18761',
    shade: '#9F6845',
    highlight: '#D7A07B',
    blush: '#C87268',
    outline: '#633C26',
  },
  deep: {
    base: '#8E5D3F',
    shade: '#6D432B',
    highlight: '#A97555',
    blush: '#A85B55',
    outline: '#472818',
  },
};

export const OUTFIT_COLORS: Record<
  OutfitStyle,
  {
    kind: 'suit' | 'gown';
    primary: string;
    secondary: string;
    highlight: string;
    accent: string;
    shoes: string;
    outline: string;
  }
> = {
  'slate-suit': {
    kind: 'suit',
    primary: '#525B6E',
    secondary: '#3B4252',
    highlight: '#6E788E',
    accent: '#F7F2EC',
    shoes: '#282A33',
    outline: '#272C38',
  },
  'navy-suit': {
    kind: 'suit',
    primary: '#2F4066',
    secondary: '#1F2B47',
    highlight: '#475C8B',
    accent: '#FBF6EF',
    shoes: '#201D24',
    outline: '#172038',
  },
  'ivory-tux': {
    kind: 'suit',
    primary: '#F1EAE0',
    secondary: '#D6CBB9',
    highlight: '#FFFBF5',
    accent: '#492E3B',
    shoes: '#423535',
    outline: '#8F8272',
  },
  'emerald-suit': {
    kind: 'suit',
    primary: '#2A5747',
    secondary: '#1D3E32',
    highlight: '#407562',
    accent: '#F7EACB',
    shoes: '#1E201E',
    outline: '#142E25',
  },
  'burgundy-suit': {
    kind: 'suit',
    primary: '#66243A',
    secondary: '#471728',
    highlight: '#873A53',
    accent: '#FBF2EC',
    shoes: '#29171E',
    outline: '#36101D',
  },
  'java-beskap': {
    kind: 'suit',
    primary: '#352A33',
    secondary: '#855532',
    highlight: '#52424F',
    accent: '#EBC873',
    shoes: '#271D1A',
    outline: '#1F171E',
  },
  'pearl-gown': {
    kind: 'gown',
    primary: '#FDFBF7',
    secondary: '#E8DFD5',
    highlight: '#FFFFFF',
    accent: '#F5E2D8',
    shoes: '#CBBDB1',
    outline: '#9E9084',
  },
  'blush-gown': {
    kind: 'gown',
    primary: '#F8DFE5',
    secondary: '#DFBCC6',
    highlight: '#FFF2F5',
    accent: '#FFF6F8',
    shoes: '#C79CA8',
    outline: '#9C717E',
  },
  'champagne-gown': {
    kind: 'gown',
    primary: '#F5E8CC',
    secondary: '#DBC8A2',
    highlight: '#FFF6E4',
    accent: '#FFF9EE',
    shoes: '#BEA984',
    outline: '#94805C',
  },
  'sage-gown': {
    kind: 'gown',
    primary: '#D6E6D3',
    secondary: '#B2C9AF',
    highlight: '#ECF5EA',
    accent: '#F4FAF2',
    shoes: '#94AC91',
    outline: '#6F886D',
  },
  'lavender-gown': {
    kind: 'gown',
    primary: '#E5DCF5',
    secondary: '#C5B6DF',
    highlight: '#F5F0FF',
    accent: '#F9F6FF',
    shoes: '#A696C3',
    outline: '#7B6B97',
  },
  'ivory-kebaya': {
    kind: 'gown',
    primary: '#F9F1E5',
    secondary: '#92603A',
    highlight: '#FFFBF3',
    accent: '#EDCD80',
    shoes: '#734B2D',
    outline: '#6E4B32',
  },
};
