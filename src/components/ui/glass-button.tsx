import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const glassButtonVariants = cva(
  "glass-button relative isolate select-none font-semibold transition-all inline-flex items-center justify-center tracking-normal",
  {
    variants: {
      size: {
        default: "h-11 px-6 text-sm",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
);

const variantClassMap: Record<string, { wrap: string; btn: string }> = {
  default: { wrap: "variant-default", btn: "btn-default" },
  glass: { wrap: "variant-glass", btn: "btn-glass" },
  primary: { wrap: "variant-primary", btn: "btn-primary" },
  secondary: { wrap: "variant-secondary", btn: "btn-secondary" },
  destructive: { wrap: "variant-destructive", btn: "btn-destructive" },
  success: { wrap: "variant-success", btn: "btn-success" },
  outline: { wrap: "variant-outline", btn: "btn-outline" },
  ghost: { wrap: "variant-ghost", btn: "btn-ghost" },
  purple: { wrap: "variant-purple", btn: "btn-purple" },
};

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  variant?:
    | "default"
    | "glass"
    | "primary"
    | "secondary"
    | "destructive"
    | "success"
    | "outline"
    | "ghost"
    | "purple";
  contentClassName?: string;
  buttonClassName?: string;
}

const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      children,
      size = "default",
      variant = "default",
      contentClassName,
      buttonClassName,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isFullWidth = className?.includes("w-full");
    const vConfig = variantClassMap[variant || "default"] || variantClassMap.default;

    return (
      <div
        className={cn(
          "glass-button-wrap rounded-full",
          vConfig.wrap,
          isFullWidth ? "w-full flex" : "inline-flex",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          className
        )}
      >
        <button
          ref={ref}
          type={type}
          disabled={disabled}
          className={cn(
            glassButtonVariants({ size }),
            vConfig.btn,
            isFullWidth && "w-full",
            buttonClassName
          )}
          {...props}
        >
          <span
            className={cn(
              "glass-button-text relative z-10 flex items-center justify-center gap-2 w-full",
              contentClassName
            )}
          >
            {children}
          </span>
        </button>
      </div>
    );
  }
);
GlassButton.displayName = "GlassButton";

export { GlassButton, glassButtonVariants };
export default GlassButton;
