import {
  CalendarClock,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  ReceiptText,
  ShoppingBag,
  TrendingDown,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

// Labels from docs/04-DESIGN_SYSTEM.md ("Cài đặt" is added when a settings page exists)
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/calendar", label: "Lịch thanh toán", icon: CalendarDays },
  { href: "/incomes", label: "Thu nhập", icon: Wallet },
  { href: "/fixed-costs", label: "Chi phí cố định", icon: ReceiptText },
  { href: "/installments", label: "Khoản trả góp", icon: CalendarClock },
  { href: "/credit-cards", label: "Thẻ tín dụng", icon: CreditCard },
  { href: "/debt-plan", label: "Kế hoạch trả nợ", icon: TrendingDown },
  { href: "/wishlist", label: "Kế hoạch mua sắm", icon: ShoppingBag },
];
