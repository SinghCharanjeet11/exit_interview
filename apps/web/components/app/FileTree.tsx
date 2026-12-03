"use client";

import { forwardRef, useEffect, useMemo, useState } from "react";

interface Node {
  name: string;
  path: string;
  dir: boolean;
  children: Node[];
}

function buildTree(files: string[]): Node[] {
  const root: Node = { name: "", path: "", dir: true, children: [] };
  for (const f of files) {
    const parts = f.split("/");
    let cur = root;
    parts.forEach((p, i) => {
      const path = parts.slice(0, i + 1).join("/");
      const isDir = i < parts.length - 1;
      let next = cur.children.find((c) => c.name === p && c.dir === isDir);
      if (!next) {
        next = { name: p, path, dir: isDir, children: [] };
        cur.children.push(next);
      }
      cur = next;
    });
  }
  const sort = (n: Node) => {
    n.children.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
    n.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

const ancestors = (file: string) => file.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"));

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`tree-chev${open ? " is-open" : ""}`} viewBox="0 0 16 16" width="12" height="12" aria-hidden>
      <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  slug: string;
  meta: string;
  files: string[];
  active: string | null;
  atRisk: Set<string>;
  onOpen: (file: string) => void;
}

/** The repository as folders. Files mostly written by inactive contributors carry a small mark. */
const FileTree = forwardRef<HTMLInputElement, Props>(function FileTree({ slug, meta, files, active, atRisk, onOpen }, filterRef) {
  const tree = useMemo(() => buildTree(files), [files]);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState("");

  // Small repositories start fully open; larger ones open the path to the current file.
  useEffect(() => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (files.length <= 40) files.forEach((f) => ancestors(f).forEach((a) => next.add(a)));
      if (active) ancestors(active).forEach((a) => next.add(a));
      return next;
    });
  }, [files, active]);

  const q = filter.trim().toLowerCase();
  const matches = useMemo(() => (q ? files.filter((f) => f.toLowerCase().includes(q)).slice(0, 300) : []), [files, q]);

  const toggle = (p: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });

  const fileButton = (path: string, label: React.ReactNode, depth: number) => (
    <button
      type="button"
      className={`tree-row is-file${path === active ? " is-active" : ""}`}
      style={{ paddingLeft: 12 + depth * 14 }}
      onClick={() => onOpen(path)}
      title={path}
      aria-current={path === active ? "true" : undefined}
    >
      <span className="tree-icon" aria-hidden />
      <span className="tree-name">{label}</span>
      {atRisk.has(path) && (
        <span className="risk-dot" title="Mostly written by inactive contributors">
          <span className="sr-only">(mostly written by inactive contributors)</span>
        </span>
      )}
    </button>
  );

  const render = (nodes: Node[], depth: number): React.ReactNode =>
    nodes.map((n) =>
      n.dir ? (
        <li key={n.path}>
          <button type="button" className="tree-row is-dir" style={{ paddingLeft: 8 + depth * 14 }} onClick={() => toggle(n.path)} aria-expanded={open.has(n.path)}>
            <Chevron open={open.has(n.path)} />
            <span className="tree-name">{n.name}</span>
          </button>
          {open.has(n.path) && <ul>{render(n.children, depth + 1)}</ul>}
        </li>
      ) : (
        <li key={n.path}>{fileButton(n.path, n.name, depth)}</li>
      ),
    );

  return (
    <aside className="files" aria-label="Files">
      <div className="files-head">
        <p className="files-repo">{slug}</p>
        <p className="files-meta">{meta}</p>
        <div className="files-search">
          <label htmlFor="file-filter" className="sr-only">
            Find a file
          </label>
          <input id="file-filter" ref={filterRef} placeholder="Find a file" value={filter} onChange={(e) => setFilter(e.target.value)} spellCheck={false} autoComplete="off" />
          <kbd aria-hidden>/</kbd>
        </div>
      </div>
      <ul className="tree" role="list">
        {q
          ? matches.map((f) => (
              <li key={f}>
                {fileButton(
                  f,
                  <>
                    <span className="tree-dir">{f.includes("/") ? f.slice(0, f.lastIndexOf("/") + 1) : ""}</span>
                    {f.slice(f.lastIndexOf("/") + 1)}
                  </>,
                  0,
                )}
              </li>
            ))
          : render(tree, 0)}
        {q && matches.length === 0 && <li className="tree-empty">No file matches “{filter}”.</li>}
      </ul>
      {atRisk.size > 0 && (
        <p className="files-legend">
          <span className="risk-dot" aria-hidden /> Mostly written by inactive contributors
        </p>
      )}
    </aside>
  );
});

export default FileTree;
