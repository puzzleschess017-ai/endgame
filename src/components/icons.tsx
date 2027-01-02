// The small icons of the site, in buttons and lines of text: Phosphor Icons, in the colour of the text around them. Full shapes for things
// (a lock, a crown, a flame), thick lines for arrows and signs. The coloured tiles of the menu and the cards are in RailIcons.tsx.
import type { ComponentType, SVGProps } from 'react';
import { SMALL_SHAPES } from './iconPaths';

export type IconType = ComponentType<SVGProps<SVGSVGElement>>;

function icon(name: keyof typeof SMALL_SHAPES): IconType {
  return function Icon({ className, ...props }) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 256 256" fill="currentColor" {...props} className={className ? `icon ${className}` : 'icon'}>
        <path d={SMALL_SHAPES[name]} />
      </svg>
    );
  };
}

export const AlertCircle = /*#__PURE__*/ icon('AlertCircle');
export const ArrowLeft = /*#__PURE__*/ icon('ArrowLeft');
export const ArrowRight = /*#__PURE__*/ icon('ArrowRight');
export const Award = /*#__PURE__*/ icon('Award');
export const BookOpen = /*#__PURE__*/ icon('BookOpen');
export const Bookmark = /*#__PURE__*/ icon('Bookmark');
export const Bot = /*#__PURE__*/ icon('Bot');
export const Brain = /*#__PURE__*/ icon('Brain');
export const CalendarCheck = /*#__PURE__*/ icon('CalendarCheck');
export const CalendarClock = /*#__PURE__*/ icon('CalendarClock');
export const CalendarDays = /*#__PURE__*/ icon('CalendarDays');
export const Camera = /*#__PURE__*/ icon('Camera');
export const ChartColumn = /*#__PURE__*/ icon('ChartColumn');
export const Check = /*#__PURE__*/ icon('Check');
export const CheckCircle2 = /*#__PURE__*/ icon('CheckCircle2');
export const ChevronDown = /*#__PURE__*/ icon('ChevronDown');
export const ChevronFirst = /*#__PURE__*/ icon('ChevronFirst');
export const ChevronLast = /*#__PURE__*/ icon('ChevronLast');
export const ChevronLeft = /*#__PURE__*/ icon('ChevronLeft');
export const ChevronRight = /*#__PURE__*/ icon('ChevronRight');
export const ChevronsLeft = /*#__PURE__*/ icon('ChevronsLeft');
export const ChevronsRight = /*#__PURE__*/ icon('ChevronsRight');
export const Clock = /*#__PURE__*/ icon('Clock');
export const Copy = /*#__PURE__*/ icon('Copy');
export const Cpu = /*#__PURE__*/ icon('Cpu');
export const Crown = /*#__PURE__*/ icon('Crown');
export const Download = /*#__PURE__*/ icon('Download');
export const Eraser = /*#__PURE__*/ icon('Eraser');
export const ExternalLink = /*#__PURE__*/ icon('ExternalLink');
export const Eye = /*#__PURE__*/ icon('Eye');
export const EyeOff = /*#__PURE__*/ icon('EyeOff');
export const Flag = /*#__PURE__*/ icon('Flag');
export const Flame = /*#__PURE__*/ icon('Flame');
export const FlipVertical2 = /*#__PURE__*/ icon('FlipVertical2');
export const Globe = /*#__PURE__*/ icon('Globe');
export const Hand = /*#__PURE__*/ icon('Hand');
export const Heart = /*#__PURE__*/ icon('Heart');
export const HeartEmpty = /*#__PURE__*/ icon('HeartEmpty');
export const HelpCircle = /*#__PURE__*/ icon('HelpCircle');
export const History = /*#__PURE__*/ icon('History');
export const Lightbulb = /*#__PURE__*/ icon('Lightbulb');
export const Lock = /*#__PURE__*/ icon('Lock');
export const LogIn = /*#__PURE__*/ icon('LogIn');
export const LogOut = /*#__PURE__*/ icon('LogOut');
export const Mail = /*#__PURE__*/ icon('Mail');
export const Microscope = /*#__PURE__*/ icon('Microscope');
export const Minus = /*#__PURE__*/ icon('Minus');
export const Pause = /*#__PURE__*/ icon('Pause');
export const Pencil = /*#__PURE__*/ icon('Pencil');
export const PencilLine = /*#__PURE__*/ icon('PencilLine');
export const Play = /*#__PURE__*/ icon('Play');
export const Plus = /*#__PURE__*/ icon('Plus');
export const Puzzle = /*#__PURE__*/ icon('Puzzle');
export const Repeat = /*#__PURE__*/ icon('Repeat');
export const RotateCcw = /*#__PURE__*/ icon('RotateCcw');
export const Search = /*#__PURE__*/ icon('Search');
export const Settings = /*#__PURE__*/ icon('Settings');
export const Share2 = /*#__PURE__*/ icon('Share2');
export const Sparkles = /*#__PURE__*/ icon('Sparkles');
export const Target = /*#__PURE__*/ icon('Target');
export const Trash2 = /*#__PURE__*/ icon('Trash2');
export const TrendingDown = /*#__PURE__*/ icon('TrendingDown');
export const TrendingUp = /*#__PURE__*/ icon('TrendingUp');
export const Trophy = /*#__PURE__*/ icon('Trophy');
export const Undo2 = /*#__PURE__*/ icon('Undo2');
export const UserPlus = /*#__PURE__*/ icon('UserPlus');
export const UserRound = /*#__PURE__*/ icon('UserRound');
export const Volume1 = /*#__PURE__*/ icon('Volume1');
export const Volume2 = /*#__PURE__*/ icon('Volume2');
export const VolumeX = /*#__PURE__*/ icon('VolumeX');
export const X = /*#__PURE__*/ icon('X');
export const XCircle = /*#__PURE__*/ icon('XCircle');
export const Zap = /*#__PURE__*/ icon('Zap');
