import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.99]",
        secondary:
          "bg-slate-100 text-slate-900 hover:bg-slate-200/80 active:scale-[0.99]",
        outline:
          "border border-slate-200/90 bg-white text-slate-800 shadow-xs hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99]",
        ghost:
          "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950",
        destructive:
          "bg-red-600 text-white shadow-sm hover:bg-red-700",
        whatsapp:
          "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:-translate-y-[1px]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { Button, buttonVariants };
