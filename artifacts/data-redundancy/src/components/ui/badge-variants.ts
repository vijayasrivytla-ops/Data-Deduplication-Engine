import { cva, type VariantProps } from "class-variance-authority";

export const badgeVariants = cva(
  "inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 font-mono uppercase tracking-wider",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground",
        outline: "text-foreground",
        unique: "border-transparent bg-primary/10 text-primary border border-primary/20",
        redundant: "border-transparent bg-destructive/10 text-destructive border border-destructive/20",
        false_positive: "border-transparent bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);
