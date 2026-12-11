import { Check } from "lucide-react"

export const STEPS = ["Template", "Details", "Items", "Compare", "Review"] as const

export function Stepper({ step, reached, onGo }: { step: number; reached: number; onGo: (i: number) => void }) {
  return (
    <nav aria-label="Planner progress">
      <ol className="flex items-center">
        {STEPS.map((label, i) => {
          const done = i < step
          const current = i === step
          const canGo = i <= reached && !current
          return (
            <li key={label} className="flex flex-1 items-center last:flex-none">
              <button
                type="button"
                disabled={!canGo}
                onClick={() => onGo(i)}
                aria-current={current ? "step" : undefined}
                className="group flex items-center gap-2 rounded-full disabled:cursor-default"
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-full border-[2.5px] border-plum font-display text-base font-bold transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-enabled:active:scale-90 ${
                    current ? "scale-110 bg-coral shadow-[0_3px_0_#29243B]" : done ? "bg-mint" : "bg-white"
                  }`}
                >
                  {done ? <Check className="size-5" strokeWidth={3.2} aria-hidden /> : i + 1}
                </span>
                <span className={`hidden text-sm font-semibold md:block ${current ? "" : "text-plum/65"}`}>{label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <span className="mx-2 h-[3px] flex-1 overflow-hidden rounded-full bg-plum/15 md:mx-3" aria-hidden>
                  <span className="meter-fill block h-full w-full bg-plum" style={{ transform: `scaleX(${done ? 1 : 0})` }} />
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-sm font-semibold text-plum/70 md:hidden">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>
    </nav>
  )
}
