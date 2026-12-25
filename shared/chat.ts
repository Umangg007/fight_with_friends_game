import type { Side } from './game';

export const EMOTES = ['😂', '👏', '😡', '👋', '😎', '🤯'];
export const QUICK_CHAT = ['Nice shot!', 'Oops!', 'GG!', 'Lucky!', 'My turn!', 'Rematch?'];
export const CHAT_LIMIT = 60;
export const CHAT_COOLDOWN = 1500;
export type ChatType = 'emote' | 'quick' | 'text';
export interface ChatMsg { id: number; side: Side; text: string; type: ChatType; sentAt: number }
export type FloatingBubbleTrigger = (sender: Side, content: string, type: ChatType) => void;
export function chatType(content: string): ChatType {
  if (EMOTES.includes(content)) return 'emote';
  return QUICK_CHAT.includes(content) ? 'quick' : 'text';
}
