"use client";

import { Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { noFlash } from "@/components/motion";

type Props = {
  label: string;
  placeholder: string;
  active: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSubmit: (name: string) => void;
};

const fade = {
  ...noFlash,
  initial: { opacity: 0, scale: 0.97 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.97 },
  transition: { duration: 0.15 },
} as const;

/** Campo de nome; monta de novo cada vez que abre, por isso começa vazio */
function NameField({
  placeholder,
  onSubmit,
  onClose,
}: Pick<Props, "placeholder" | "onSubmit" | "onClose">) {
  const [value, setValue] = useState("");
  const done = useRef(false);

  function finish(save: boolean) {
    if (done.current) return;
    done.current = true;
    const name = value.trim();
    if (save && name) onSubmit(name);
    onClose();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        finish(true);
      }}
      className="flex min-h-[64px] w-full items-center rounded-[20px] bg-s1 px-4 ring-2 ring-accent"
    >
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") finish(false);
        }}
        placeholder={placeholder}
        enterKeyHint="done"
        className="w-full bg-transparent text-[16px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
      />
    </form>
  );
}

/** Botão "+" que se transforma, com transição, num campo para escrever o nome */
export default function AddTile({ label, active, onOpen, ...field }: Props) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {active ? (
        <motion.div key="field" {...fade}>
          <NameField {...field} />
        </motion.div>
      ) : (
        <motion.button
          key="button"
          {...fade}
          onClick={onOpen}
          className="press flex min-h-[64px] w-full items-center gap-2 rounded-[20px] border border-s2 px-4 text-start text-[15px] font-medium text-accent active:bg-s1"
        >
          <Plus size={18} weight="bold" />
          {label}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
