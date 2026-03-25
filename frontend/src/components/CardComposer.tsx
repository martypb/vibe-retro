import { useEffect, useRef, useState } from "react";
import type { BoardColumn } from "@retro-board/shared";
import type { KeyboardEvent } from "react";

interface Props {
  columnName: BoardColumn;
  isOpen: boolean;
  isFocused: boolean;
  text: string;
  onActivate: (columnName: BoardColumn) => void;
  onChange: (columnName: BoardColumn, text: string) => void;
  onCreate: (columnName: BoardColumn, text: string) => Promise<void>;
  onCancel: (columnName: BoardColumn) => void;
  registerButton: (columnName: BoardColumn, element: HTMLButtonElement | null) => void;
  onCycleFocus: (step: -1 | 1) => void;
  onMoveFocus: (columnName: BoardColumn, direction: "left" | "right" | "up" | "down") => void;
  onToggleShortcutHelp: () => void;
  onFocusButton: (columnName: BoardColumn) => void;
}

export function CardComposer({
  columnName,
  isOpen,
  isFocused,
  text,
  onActivate,
  onChange,
  onCreate,
  onCancel,
  registerButton,
  onCycleFocus,
  onMoveFocus,
  onToggleShortcutHelp,
  onFocusButton,
}: Props): JSX.Element {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
  }, [isOpen]);

  const submit = async () => {
    if (!text.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreate(columnName, text);
      requestAnimationFrame(() => {
        buttonRef.current?.focus();
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onEditorKeyDown = async (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onCancel(columnName);
      requestAnimationFrame(() => {
        buttonRef.current?.focus();
      });
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      await submit();
    }
  };

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      onCycleFocus(event.shiftKey ? -1 : 1);
      return;
    }

    if (event.key === "?") {
      event.preventDefault();
      onToggleShortcutHelp();
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "h") {
      event.preventDefault();
      onMoveFocus(columnName, "left");
    } else if (key === "j") {
      event.preventDefault();
      onMoveFocus(columnName, "down");
    } else if (key === "k") {
      event.preventDefault();
      onMoveFocus(columnName, "up");
    } else if (key === "l") {
      event.preventDefault();
      onMoveFocus(columnName, "right");
    }
  };

  return (
    <div className="column-composer">
      {isOpen ? (
        <article className="card card-draft">
          <textarea
            ref={textareaRef}
            value={text}
            maxLength={500}
            placeholder="Add a card"
            onChange={(event) => onChange(columnName, event.target.value)}
            onKeyDown={(event) => void onEditorKeyDown(event)}
          />
          <div className="row-end">
            <span className="muted">{text.length}/500</span>
            <button type="button" className="button-secondary" onClick={() => onCancel(columnName)}>
              Cancel
            </button>
            <button type="button" onClick={() => void submit()} disabled={isSubmitting || !text.trim()}>
              {isSubmitting ? "Saving..." : "Save"}
            </button>
          </div>
        </article>
      ) : null}
      <button
        ref={(element) => {
          buttonRef.current = element;
          registerButton(columnName, element);
        }}
        type="button"
        className={`add-card-button${isFocused ? " add-card-button-focused" : ""}`}
        onClick={() => onActivate(columnName)}
        onFocus={() => onFocusButton(columnName)}
        onKeyDown={onButtonKeyDown}
      >
        Add card
      </button>
    </div>
  );
}
