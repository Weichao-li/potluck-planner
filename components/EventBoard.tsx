"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { removeDish, saveDish } from "@/app/actions";
import {
  CATEGORIES,
  INSPIRATION,
  TAGS,
  categoryLabel,
  tagLabel,
  withArticle,
  type Category,
  type Slots,
} from "@/lib/menu";
import { DEMO_PHOTOS } from "@/lib/photos";
import { useFormAction } from "./useFormAction";

export type BoardDish = {
  id: number;
  name: string;
  category: Category;
  tags: string[];
  notes: string;
  photo: string;
  user_id: number;
  user_name: string;
  canEdit: boolean;
};

type SheetState = { key: number; dish?: BoardDish; category: Category } | null;

export default function EventBoard({
  slug,
  slots,
  dishes,
  meId,
}: {
  slug: string;
  slots: Slots;
  dishes: BoardDish[];
  meId: number;
}) {
  const [course, setCourse] = useState<Category | "all">("all");
  const [diet, setDiet] = useState<string[]>([]);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [slip, setSlip] = useState<{ text: string; key: number } | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const opened = useRef(0);

  const courses = CATEGORIES.filter((c) => (slots[c.id] ?? 0) > 0 || dishes.some((d) => d.category === c.id));
  const countIn = (id: Category) => dishes.filter((d) => d.category === id).length;
  const firstOpen = courses.find((c) => countIn(c.id) < (slots[c.id] ?? 0))?.id ?? courses[0]?.id ?? "main";

  const open = (category: Category, dish?: BoardDish) => {
    opened.current += 1;
    setSheet({ key: opened.current, category, dish });
  };

  // The "Bring a dish" button in the page header lives outside this component.
  useEffect(() => {
    const onBring = () => {
      opened.current += 1;
      setSheet({ key: opened.current, category: firstOpen });
    };
    window.addEventListener("potluck:bring", onBring);
    return () => window.removeEventListener("potluck:bring", onBring);
  }, [firstOpen]);

  useEffect(() => {
    if (!slip) return;
    const t = setTimeout(() => setSlip(null), 4200);
    return () => clearTimeout(t);
  }, [slip]);

  const matches = (d: BoardDish) => diet.every((t) => d.tags.includes(t));
  const filtering = diet.length > 0;
  const shown = courses.filter((c) => course === "all" || course === c.id);
  const anyMatch = shown.some((c) => dishes.some((d) => d.category === c.id && matches(d)));

  return (
    <div>
      <div className="filters">
        <div className="tabs" role="group" aria-label="Show course">
          <button className="tab" aria-pressed={course === "all"} onClick={() => setCourse("all")}>
            Whole menu
          </button>
          {courses.map((c) => (
            <button
              key={c.id}
              className="tab"
              aria-pressed={course === c.id}
              onClick={() => setCourse(course === c.id ? "all" : c.id)}
            >
              {c.plural}
            </button>
          ))}
        </div>
        <div className="diet-filter" role="group" aria-label="Only show dishes that are">
          <span className="sc">Only</span>
          {TAGS.map((t) => (
            <button
              key={t.id}
              className="toggle sage"
              aria-pressed={diet.includes(t.id)}
              onClick={() => setDiet((f) => (f.includes(t.id) ? f.filter((x) => x !== t.id) : [...f, t.id]))}
            >
              <Check size={14} className="tick" aria-hidden />
              {t.label}
            </button>
          ))}
          {filtering && (
            <button className="link-btn" style={{ flex: "none", fontSize: 13 }} onClick={() => setDiet([])}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="menu">
        {filtering && !anyMatch && (
          <div className="no-match course">
            <h2>Nothing {diet.map(tagLabel).join(" and ").toLowerCase()} yet</h2>
            <p>No dish on the menu is tagged that way so far. You could be the one to bring it.</p>
          </div>
        )}

        {shown.map((c) => {
          const all = dishes.filter((d) => d.category === c.id);
          const list = all.filter(matches);
          const target = slots[c.id] ?? 0;
          const openCount = Math.max(0, target - all.length);
          if (filtering && list.length === 0) return null;
          const state = target === 0 ? "" : openCount > 0 ? "need" : "full";
          return (
            <section key={c.id} id={`course-${c.id}`} className="course" aria-labelledby={`h-${c.id}`}>
              <div className="course-head">
                <h2 id={`h-${c.id}`}>{c.plural}</h2>
                {target > 0 && (
                  <span className={`tally ${state}`}>
                    <span className="ticks small" aria-hidden>
                      {Array.from({ length: target }, (_, i) => (
                        <i key={i} className={i < all.length ? "on" : ""} />
                      ))}
                    </span>
                    <span className="sc num">
                      {Math.min(all.length, target)} of {target}
                    </span>
                  </span>
                )}
              </div>

              {list.map((d) => (
                <DishLine
                  key={d.id}
                  dish={d}
                  slug={slug}
                  mine={d.user_id === meId}
                  fresh={d.id === fresh}
                  onEdit={() => open(d.category, d)}
                />
              ))}

              {!filtering &&
                Array.from({ length: openCount }, (_, i) => (
                  <button key={`open-${i}`} className="open-line" onClick={() => open(c.id)}>
                    <span className="name">Open {c.label.toLowerCase()}</span>
                    <span className="leader" aria-hidden />
                    <span className="claim">
                      <Plus size={16} aria-hidden /> Claim
                    </span>
                  </button>
                ))}
              {!filtering && openCount === 0 && (
                <button className="extra" onClick={() => open(c.id)}>
                  <Plus size={15} aria-hidden /> Bring {withArticle(`extra ${c.label.toLowerCase()}`)}
                </button>
              )}
            </section>
          );
        })}
      </div>

      <div className="dock">
        <button className="btn block" onClick={() => open(firstOpen)}>
          <Plus size={18} aria-hidden /> Bring a dish
        </button>
      </div>

      {sheet && (
        <DishSheet
          key={sheet.key}
          slug={slug}
          dish={sheet.dish}
          initialCategory={sheet.category}
          onClose={() => setSheet(null)}
          onSaved={(text, id, isNew) => {
            setSheet(null);
            setSlip({ text, key: Date.now() });
            if (isNew && id) {
              setFresh(id);
              setCourse("all");
              setDiet([]);
            }
          }}
        />
      )}

      {slip && (
        <div className="slip" role="status" key={slip.key}>
          <Check size={18} aria-hidden /> {slip.text}
        </div>
      )}
    </div>
  );
}

function DishLine({
  dish,
  slug,
  mine,
  fresh,
  onEdit,
}: {
  dish: BoardDish;
  slug: string;
  mine: boolean;
  fresh: boolean;
  onEdit: () => void;
}) {
  return (
    <article
      className={`dish${fresh ? " fresh" : ""}${dish.photo ? " has-photo" : ""}`}
      aria-label={`${dish.name}, brought by ${dish.user_name}`}
    >
      {dish.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="thumb" src={dish.photo} alt="" loading="lazy" referrerPolicy="no-referrer" />
      )}
      <h3 className="name">{dish.name}</h3>
      <span className="leader" aria-hidden />
      <span className="by">{mine ? <span className="you">You</span> : dish.user_name.split(" ")[0]}</span>
      {(dish.tags.length > 0 || dish.notes || dish.canEdit) && (
        <div className="details">
          {dish.tags.map((t) => (
            <span key={t} className={`diet${t === "spicy" ? " spicy" : ""}`}>
              {tagLabel(t)}
            </span>
          ))}
          {dish.notes && <span>{dish.notes}</span>}
          {dish.canEdit && (
            <span className="tools">
              <button className="icon-btn" onClick={onEdit} title="Edit" aria-label={`Edit ${dish.name}`}>
                <Pencil size={16} />
              </button>
              <form
                action={removeDish}
                onSubmit={(e) => {
                  if (!confirm(`Take ${dish.name} off the menu? Its line opens up again.`)) e.preventDefault();
                }}
              >
                <input type="hidden" name="id" value={dish.id} />
                <input type="hidden" name="slug" value={slug} />
                <button className="icon-btn" title="Remove" aria-label={`Remove ${dish.name}`}>
                  <Trash2 size={16} />
                </button>
              </form>
            </span>
          )}
        </div>
      )}
    </article>
  );
}

function DishSheet({
  slug,
  dish,
  initialCategory,
  onClose,
  onSaved,
}: {
  slug: string;
  dish?: BoardDish;
  initialCategory: Category;
  onClose: () => void;
  onSaved: (message: string, id: number | undefined, isNew: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Category>(dish?.category ?? initialCategory);
  const [photo, setPhoto] = useState(dish?.photo ?? "");
  const [state, onSubmit, pending] = useFormAction(saveDish);

  useEffect(() => {
    ref.current?.showModal();
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    if (state.ok && state.message) onSaved(state.message, state.id, !dish);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.nonce]);

  const ideas = INSPIRATION[category];

  return (
    <dialog
      ref={ref}
      className="sheet-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="sheet-title"
    >
      <div className="sheet-head">
        <h2 id="sheet-title">
          {dish ? "Edit your dish" : `Bring ${withArticle(categoryLabel(category).toLowerCase())}`}
        </h2>
        <button
          type="button"
          className="icon-btn"
          style={{ color: "inherit" }}
          onClick={() => ref.current?.close()}
          aria-label="Close"
        >
          <X size={22} />
        </button>
      </div>
      <form onSubmit={onSubmit} className="sheet-body">
        <input type="hidden" name="slug" value={slug} />
        {dish && <input type="hidden" name="id" value={dish.id} />}

        <div className="field">
          <label className="label" htmlFor="dish-name">
            What are you bringing?
          </label>
          <input
            id="dish-name"
            ref={nameRef}
            className="input"
            name="name"
            required
            maxLength={80}
            defaultValue={dish?.name}
            placeholder={ideas[0]}
            autoComplete="off"
          />
          {!dish && (
            <div className="ideas">
              <span>Need an idea?</span>
              {ideas.map((idea) => (
                <button
                  type="button"
                  key={idea}
                  onClick={() => {
                    if (nameRef.current) {
                      nameRef.current.value = idea;
                      nameRef.current.focus();
                    }
                    if (DEMO_PHOTOS[idea]) setPhoto(DEMO_PHOTOS[idea]);
                  }}
                >
                  {idea}
                </button>
              ))}
            </div>
          )}
        </div>

        <fieldset className="field">
          <legend className="legend" style={{ marginBottom: 8 }}>
            Course
          </legend>
          <div className="toggles">
            {CATEGORIES.map((c) => (
              <label key={c.id} className="toggle">
                <input
                  type="radio"
                  name="category"
                  value={c.id}
                  checked={category === c.id}
                  onChange={() => setCategory(c.id)}
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend className="legend" style={{ marginBottom: 8 }}>
            Dietary notes <span className="hint">· tick everything that applies</span>
          </legend>
          <div className="toggles">
            {TAGS.map((t) => (
              <label key={t.id} className="toggle sage">
                <input type="checkbox" name="tags" value={t.id} defaultChecked={dish?.tags.includes(t.id)} />
                <Check size={14} className="tick" aria-hidden />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span className="label">Serving size or notes</span>
          <input
            className="input"
            name="notes"
            maxLength={200}
            defaultValue={dish?.notes}
            placeholder="Feeds 8, bringing a serving spoon"
          />
        </label>

        <div className="field">
          <label className="label" htmlFor="dish-photo">
            Photo link <span className="hint">· optional</span>
          </label>
          <div className="photo-field">
            {/^https:\/\//.test(photo) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="thumb" src={photo} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="thumb empty-thumb" aria-hidden />
            )}
            <input
              id="dish-photo"
              className="input"
              name="photo"
              type="url"
              inputMode="url"
              maxLength={500}
              value={photo}
              onChange={(e) => setPhoto(e.target.value)}
              placeholder="https://… a picture of your dish"
            />
          </div>
        </div>

        {state.error && (
          <p className="error" role="alert">
            {state.error}
          </p>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn line" onClick={() => ref.current?.close()}>
            Cancel
          </button>
          <button className="btn ox" disabled={pending}>
            {pending ? "Saving…" : dish ? "Save changes" : "Put it on the menu"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
