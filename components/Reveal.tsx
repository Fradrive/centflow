"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { noFlash } from "@/components/motion";

/** Bloco que entra com um deslize suave quando aparece no ecrã ao fazer scroll */
export default function Reveal({ children, className, tour }: { children: ReactNode; className?: string; tour?: string }) {
  return (
    <motion.section
      {...noFlash}
      className={className}
      data-tour={tour}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ type: "spring", stiffness: 360, damping: 34 }}
    >
      {children}
    </motion.section>
  );
}
