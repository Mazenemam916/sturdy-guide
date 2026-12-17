import { OrderStatus } from '@prisma/client';

type Actor = 'customer' | 'provider' | 'owner';

interface Transition {
  from: OrderStatus;
  to: OrderStatus;
  allowed: Actor[];
}

const TRANSITIONS: Transition[] = [
  { from: 'requested', to: 'accepted', allowed: ['provider'] },
  { from: 'requested', to: 'cancelled', allowed: ['customer', 'owner'] },
  { from: 'accepted', to: 'awaiting_confirmation', allowed: ['provider'] },
  { from: 'accepted', to: 'cancelled', allowed: ['customer', 'owner'] },
  { from: 'awaiting_confirmation', to: 'confirmed', allowed: ['customer'] },
  { from: 'awaiting_confirmation', to: 'cancelled', allowed: ['customer', 'owner'] },
  { from: 'confirmed', to: 'in_progress', allowed: ['provider'] },
  { from: 'confirmed', to: 'cancelled', allowed: ['customer', 'owner'] },
  { from: 'in_progress', to: 'completed', allowed: ['provider'] },
  { from: 'in_progress', to: 'disputed', allowed: ['customer'] },
  { from: 'completed', to: 'disputed', allowed: ['customer'] },
  { from: 'disputed', to: 'completed', allowed: ['owner'] },
  { from: 'disputed', to: 'cancelled', allowed: ['owner'] },
];

export function canTransition(from: OrderStatus, to: OrderStatus, actor: Actor): boolean {
  return TRANSITIONS.some(t => t.from === from && t.to === to && t.allowed.includes(actor));
}
