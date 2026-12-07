// Button.tsx
// The app's standard button: a real <button> with one of three looks.
// type="button" by default so it never submits a form by accident.

import type { ComponentProps } from "react";

// The three button looks: filled accent, outlined, or text-only.
type ButtonVariant = "primary" | "secondary" | "ghost";

// A button that takes every normal <button> prop plus a look.
export function Button({
  variant = "secondary",
  className,
  type = "button",
  ...buttonProps
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  // Gives the class button-primary, button-secondary or button-ghost (defined in base.css).
  const baseClasses = `button button-${variant}`;
  const classes = className ? `${baseClasses} ${className}` : baseClasses;
  return <button type={type} className={classes} {...buttonProps} />;
}
