import { Gift, Coffee, ShoppingBag, Bike, Ticket, Leaf, type LucideIcon } from "lucide-react";

/** The icon for each reward (rewards.icon in the database). Shared by the store and My rewards. */
export const REWARD_ICONS: Record<string, LucideIcon> = { coffee: Coffee, "shopping-bag": ShoppingBag, bike: Bike, ticket: Ticket, leaf: Leaf, gift: Gift };
export const rewardIcon = (name: string): LucideIcon => REWARD_ICONS[name] ?? Gift;
