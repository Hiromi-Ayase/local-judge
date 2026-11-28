import { Directory, File, type Inode } from "@bjorn3/browser_wasi_shim";

type FileData = string | Uint8Array;
export interface FileTree {
  [name: string]: FileData | FileTree;
}

export function fileTree(files: Record<string, FileData>): FileTree {
  const root: FileTree = Object.create(null);
  for (const [path, data] of Object.entries(files)) {
    const parts = path.split("/");
    const name = parts.pop()!;
    let dir = root;
    for (const part of parts) {
      const child = (dir[part] ??= Object.create(null));
      if (typeof child === "string" || child instanceof Uint8Array)
        throw Error("Conflicting file path: " + path);
      dir = child;
    }
    if (Object.hasOwn(dir, name)) throw Error("Conflicting file path: " + path);
    dir[name] = data;
  }
  return root;
}

export function directory(tree: FileTree, readonly = false): Directory {
  const children = new Map<string, Inode>();
  for (const [name, data] of Object.entries(tree)) {
    if (typeof data === "string" || data instanceof Uint8Array) {
      const bytes =
        typeof data === "string" ? new TextEncoder().encode(data) : data;
      children.set(name, new File(bytes, { readonly }));
    } else {
      children.set(name, directory(data, readonly));
    }
  }
  return new Directory(children);
}
