/**
 * Backwards-compatible shim — admin pages import shared primitives from
 * here; the real implementations live in `@/components/ui`.
 */
export {
  PageHeader, Card, Table, TH, TD, EmptyState, Panel, StatCard, StatusBadge, QuickAction, Pagination,
} from "@/components/ui";
export { LegacyBadge as Badge } from "@/components/ui";
export type { Tone } from "@/components/ui";
