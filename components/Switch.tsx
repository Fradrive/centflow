import HapticTap from "@/components/HapticTap";
import { vibrate } from "@/lib/feedback";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
};

/** Interruptor com as medidas do iOS (51 × 31) */
export default function Switch({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        vibrate();
        onChange(!checked);
      }}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-300 ${
        checked ? "bg-accent" : "bg-s3"
      }`}
    >
      <span
        className={`absolute start-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15),0_3px_1px_rgba(0,0,0,0.06)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          checked ? "translate-x-5 rtl:-translate-x-5" : ""
        }`}
      />
      <HapticTap />
    </button>
  );
}
