import { useCallback, useMemo, useState } from "react";
import CodeMirror, {
  EditorView,
  type Extension,
  type ViewUpdate,
} from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";

const support: Record<string, Extension> = {
  cpp17: cpp(),
  "cpp17-gcc": cpp(),
  java: java(),
  python: python(),
  rust: rust(),
};

export function Editor({
  source,
  label,
  language,
  readOnly,
  change,
  theme = "dark",
}: {
  source: string;
  label: string;
  language: string;
  readOnly: boolean;
  change?: (source: string) => void;
  theme?: "light" | "dark";
}) {
  const [position, setPosition] = useState("1:1");
  const extensions = useMemo(() => {
    const attributes = EditorView.contentAttributes.of({
      id: "code",
      "aria-label": label,
      tabindex: "0",
    });
    return [attributes, support[language] ?? []];
  }, [label, language]);
  const updatePosition = useCallback((update: ViewUpdate) => {
    if (update.selectionSet || update.docChanged) {
      const cursor = update.state.selection.main.head;
      const line = update.state.doc.lineAt(cursor);
      setPosition(`${line.number}:${cursor - line.from + 1}`);
    }
  }, []);

  return (
    <>
      <CodeMirror
        className="editor"
        height="100%"
        theme={theme}
        value={source}
        extensions={extensions}
        readOnly={readOnly}
        editable={!readOnly}
        onChange={change}
        onUpdate={updatePosition}
      />
      <footer className="editor-foot">
        <span>
          <i />
          {label}
        </span>
        <span>Ln:Col {position}</span>
      </footer>
    </>
  );
}
