"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";

type Variant = "gold" | "outline" | "quiet";

const variantClass: Record<Variant, string> = {
  gold: "btn-gold",
  outline: "btn-outline",
  quiet: "btn-quiet",
};

type CommonProps = {
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  fullWidth?: boolean;
};

function Inner({ loading, children }: { loading?: boolean; children: ReactNode }) {
  return (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      <span className={loading ? "opacity-80" : undefined}>{children}</span>
    </>
  );
}

export function Button({
  variant = "gold",
  loading = false,
  disabled = false,
  className = "",
  children,
  fullWidth = false,
  ...props
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      whileTap={reduce || disabled ? undefined : { scale: 0.972 }}
      className={`btn ${variantClass[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading}
      {...(props as React.ComponentProps<typeof motion.button>)}
    >
      <Inner loading={loading}>{children}</Inner>
    </motion.button>
  );
}

export function LinkButton({
  href,
  variant = "gold",
  className = "",
  children,
  fullWidth = false,
  ...props
}: CommonProps & { href: string } & Omit<React.ComponentProps<typeof Link>, "href" | "className" | "children">) {
  return (
    <Link href={href} className={`btn ${variantClass[variant]} ${fullWidth ? "w-full" : ""} ${className}`} {...props}>
      {children}
    </Link>
  );
}
