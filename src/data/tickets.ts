import type { TicketColor, TicketDef } from '../game/types';

export const TICKET_COLORS: TicketColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'black',
];

export const TICKETS: Record<TicketColor, TicketDef> = {
  red: { color: 'red', label: '红', value: 1, hex: '#E23B2F', ink: '#FFF8F0' },
  blue: { color: 'blue', label: '蓝', value: 2, hex: '#1F6FE0', ink: '#F4F8FF' },
  green: { color: 'green', label: '绿', value: 2, hex: '#1F9A4A', ink: '#F3FFF6' },
  yellow: { color: 'yellow', label: '黄', value: 3, hex: '#E0B000', ink: '#2A2208' },
  purple: { color: 'purple', label: '紫', value: 4, hex: '#7B3FE4', ink: '#F8F3FF' },
  black: { color: 'black', label: '黑', value: 5, hex: '#1A1A1A', ink: '#F7F1E4' },
};

export function ticketValue(color: TicketColor): number {
  return TICKETS[color].value;
}

export function handScore(hand: TicketColor[]): number {
  return hand.reduce((sum, color) => sum + ticketValue(color), 0);
}
