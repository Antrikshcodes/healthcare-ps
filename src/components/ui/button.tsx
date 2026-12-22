import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const styles = cva(
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold tracking-[-.015em] transition-colors [&_svg]:size-[18px]",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-[#00564e]",
        outline: "border border-[#cddbd9] bg-white text-ink hover:bg-cloud",
        ghost: "text-muted hover:bg-cloud hover:text-brand",
        soft: "bg-mint text-brand hover:bg-[#cbece2]",
      },
      size: {
        normal: "",
        large: "rounded-full min-h-[52px] px-6 text-[15px]",
        icon: "size-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "normal" },
  },
);
export function Button({
  asChild,
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof styles> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      className={cn(styles({ variant, size }), className)}
      {...props}
    />
  );
}
