"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { createEventAction, updateEventAction } from "@/app/actions";
import { CATEGORIES, type Slots } from "@/lib/menu";
import { LIMITS } from "@/lib/limits";
import { useFormAction } from "./useFormAction";

type Initial = { slug?: string; title?: string; starts_at?: string; location?: string; note?: string; slots?: Slots };

const DEFAULT_SLOTS: Slots = { appetizer: 1, main: 2, side: 3, dessert: 2, drink: 2 };

export default function EventForm({ initial }: { initial?: Initial }) {
  const editing = !!initial?.slug;
  const [state, onSubmit, pending] = useFormAction(editing ? updateEventAction : createEventAction);
  const [slots, setSlots] = useState<Slots>(initial?.slots ?? DEFAULT_SLOTS);
  const total = Object.values(slots).reduce((a, b) => a + (b ?? 0), 0);
  const bump = (id: keyof Slots, d: number) =>
    setSlots((s) => ({ ...s, [id]: Math.max(0, Math.min(LIMITS.slotMax, (s[id] ?? 0) + d)) }));

  return (
    <form onSubmit={onSubmit} className="form">
      {editing && <input type="hidden" name="slug" value={initial!.slug} />}
      <label className="field">
        <span className="label">What&apos;s the occasion?</span>
        <input
          className="input"
          name="title"
          required
          maxLength={LIMITS.title}
          defaultValue={initial?.title}
          placeholder="Friendsgiving at the Lims'"
        />
      </label>
      <div className="two">
        <label className="field">
          <span className="label">Date and time</span>
          <input className="input" type="datetime-local" name="starts_at" required defaultValue={initial?.starts_at} />
        </label>
        <label className="field">
          <span className="label">Where</span>
          <input
            className="input"
            name="location"
            maxLength={LIMITS.location}
            defaultValue={initial?.location}
            placeholder="Block 123, #04-56"
          />
        </label>
      </div>
      <label className="field">
        <span className="label">A note for your guests</span>
        <textarea
          className="input"
          name="note"
          maxLength={LIMITS.note}
          defaultValue={initial?.note}
          placeholder="Parking tips, dress code, what time the games start…"
        />
      </label>

      <fieldset>
        <legend className="legend">The menu</legend>
        <p className="hint" style={{ margin: "4px 0 12px" }}>
          How many of each course do you need? Guests can always bring extras.
        </p>
        <div className="slots">
          {CATEGORIES.map((c) => (
            <div className="slot-row" key={c.id}>
              <span className="course-name">{c.plural}</span>
              <span className="stepper">
                <button type="button" onClick={() => bump(c.id, -1)} aria-label={`Fewer ${c.plural}`}>
                  <Minus size={16} />
                </button>
                <output className="num" aria-live="polite" aria-label={`${c.plural} needed`}>
                  {slots[c.id] ?? 0}
                </output>
                <button type="button" onClick={() => bump(c.id, 1)} aria-label={`More ${c.plural}`}>
                  <Plus size={16} />
                </button>
              </span>
              <input type="hidden" name={`slot_${c.id}`} value={slots[c.id] ?? 0} />
            </div>
          ))}
        </div>
        <div className="slots-total">
          <span>Total dishes</span>
          <b className="num">{total}</b>
        </div>
      </fieldset>

      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn block" disabled={pending}>
        {pending ? "Saving…" : editing ? "Save changes" : "Create the potluck"}
      </button>
    </form>
  );
}
