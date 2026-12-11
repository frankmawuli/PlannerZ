"use client"

import * as React from "react"

const INITIAL = [
  { id: 1, date: "Nov 02", text: "Rent the table decorations", done: true },
  { id: 2, date: "Nov 07", text: "Confirm snacks & drinks delivery", done: false },
  { id: 3, date: "Nov 21", text: "Pay the balloon supplier", done: false },
  { id: 4, date: "Dec 01", text: "Send the final guest reminder", done: false },
]

export function Checklist() {
  const [items, setItems] = React.useState(INITIAL)
  const left = items.filter((i) => !i.done).length

  return (
    <div>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              onClick={() =>
                setItems((all) =>
                  all.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i))
                )
              }
              className="group flex w-full items-center gap-3 rounded-2xl border-2 border-plum bg-white px-3 py-2.5 text-left transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
            >
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 border-plum transition-colors duration-150 ${
                  item.done ? "bg-mint" : "bg-cream"
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  className="size-4"
                  fill="none"
                  stroke="#29243B"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    strokeDasharray: 18,
                    strokeDashoffset: item.done ? 0 : 18,
                    transition: "stroke-dashoffset 220ms cubic-bezier(0.23,1,0.32,1)",
                  }}
                >
                  <path d="M3 8.5l3.2 3.2L13 4.5" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm font-medium transition-opacity duration-150 ${
                    item.done ? "line-through opacity-50" : ""
                  }`}
                >
                  {item.text}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-sun px-2 py-0.5 text-[11px] font-semibold">
                {item.date}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm font-medium text-plum/70">
        {left === 0 ? "All done. Party time! 🎉" : `${left} to go. Tap to tick them off.`}
      </p>
    </div>
  )
}
