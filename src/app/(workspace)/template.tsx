"use client";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
export default function Template({ children }: { children: React.ReactNode }) {
  const selection = useSearchParams().get("show");
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={selection}
      initial={reduce ? false : { opacity: 0.85, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
    >
      {children}
    </motion.div>
  );
}
