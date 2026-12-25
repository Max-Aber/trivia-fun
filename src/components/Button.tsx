// Button.tsx
// The app's standard button: a real <button> with one of a few looks.
// type="button" by default so it never submits a form by accident.

import type { ComponentProps } from "react";

// The button looks: filled accent, outlined, text-only, and two red ones for risky actions.
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-outline";

// A button that takes every normal <button> prop plus a look.
export function Button({
  variant = "secondary",
  className,
  type = "button",
  ...buttonProps
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  // Gives the class button-primary, button-secondary or button-ghost (defined in controls.css).
  const baseClasses = `button button-${variant}`;
  const classes = className ? `${baseClasses} ${className}` : baseClasses;
  return <button type={type} className={classes} {...buttonProps} />;
}
