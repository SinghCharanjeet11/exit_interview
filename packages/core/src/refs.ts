import { createHash } from "node:crypto";
import { runGit } from "./git";

/**
 * A branch, tag or commit name from a user. Refuses anything git could read as an option, any
 * ".." (range syntax), and characters git itself forbids in ref names.
 */
export function isSafeRef(ref: string): boolean {
  return (
    typeof ref === "string" &&
    ref.length > 0 &&
    ref.length <= 200 &&
    /^[A-Za-z0-9._/@+-]+$/.test(ref) &&
    !ref.startsWith("-") &&
    !ref.startsWith("/") &&
    !ref.endsWith("/") &&
    !ref.endsWith(".lock") &&
    !ref.includes("..") &&
    !ref.includes("//") &&
    !ref.includes("@{")
  );
}

async function commitOf(repoDir: string, ref: string): Promise<string | null> {
  for (const candidate of [ref, `origin/${ref}`]) {
    try {
      const sha = (await runGit(repoDir, ["rev-parse", "--verify", "--quiet", "--end-of-options", `${candidate}^{commit}`])).trim();
      if (/^[0-9a-f]{40}$/.test(sha)) return sha;
    } catch {
      /* not this one */
    }
  }
  return null;
}

async function existsAt(repoDir: string, rev: string, file: string): Promise<boolean> {
  try {
    await runGit(repoDir, ["cat-file", "-e", `${rev}:${file}`]);
    return true;
  } catch {
    return false;
  }
}

export interface ResolvedBlob {
  /** Path inside the repository. */
  file: string;
  /** The revision the link named. */
  ref: string;
  /** The named revision is in this clone. */
  refFound: boolean;
  /** The named revision is the commit the app shows (the default branch's head). */
  atHead: boolean;
  /** The file exists on the default branch. */
  existsAtHead: boolean;
}

/**
 * Split "{ref}/{path}" from a github.com/…/blob/ link (github-deep-link spec, Req 3.1). Branch
 * names can contain "/", so every split is tried against the clone, shortest ref first.
 */
export async function resolveBlob(repoDir: string, rest: string): Promise<ResolvedBlob> {
  const segments = rest.split("/").filter(Boolean);
  if (segments.length < 2 || segments.some((s) => s === "..")) throw new Error("That link doesn't name a file.");
  const head = (await runGit(repoDir, ["rev-parse", "HEAD"])).trim();
  for (let i = 1; i < segments.length; i++) {
    const ref = segments.slice(0, i).join("/");
    if (!isSafeRef(ref)) continue;
    const sha = await commitOf(repoDir, ref);
    if (!sha) continue;
    const file = segments.slice(i).join("/");
    return { file, ref, refFound: true, atHead: sha === head, existsAtHead: await existsAt(repoDir, "HEAD", file) };
  }
  // The revision isn't in this single-branch clone: take the split whose path exists on the
  // default branch, or else the common "{ref}/{path}" shape.
  for (let i = 1; i < segments.length; i++) {
    const file = segments.slice(i).join("/");
    if (await existsAt(repoDir, "HEAD", file)) return { file, ref: segments.slice(0, i).join("/"), refFound: false, atHead: false, existsAtHead: true };
  }
  const ref = segments[0]!;
  const file = segments.slice(1).join("/");
  return { file, ref, refFound: false, atHead: false, existsAtHead: await existsAt(repoDir, "HEAD", file) };
}

export interface ResolvedCompare {
  /** Merge base of the two refs: the comparison starts here. */
  base: string;
  head: string;
  baseRef: string;
  headRef: string;
}

/**
 * Range-and-compare spec, Req 2: fetch both sides of a compare link into a private namespace and
 * compare the head with their explicit merge base. Branches in this repository and commit SHAs work;
 * cross-fork compares ("owner:branch") do not.
 */
export async function resolveCompare(repoDir: string, baseRef: string, headRef: string): Promise<ResolvedCompare> {
  for (const r of [baseRef, headRef]) {
    if (r.includes(":")) throw new Error(`"${r}" is on another fork. Compare links between forks aren't supported yet.`);
    if (!isSafeRef(r)) throw new Error(`"${r}" isn't a branch, tag or commit name this can use.`);
  }
  const fetchOne = async (ref: string) => {
    const local = await commitOf(repoDir, ref);
    if (local) return local;
    const key = createHash("sha1").update(ref).digest("hex").slice(0, 12);
    const target = `refs/exit-interview/cmp-${key}`;
    try {
      await runGit(repoDir, ["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", `+${ref}:${target}`], { timeoutMs: 3 * 60_000 });
    } catch {
      throw new Error(`"${ref}" could not be fetched. Check that the branch or commit exists in this repository.`);
    }
    const sha = await commitOf(repoDir, target);
    if (!sha) throw new Error(`"${ref}" could not be fetched.`);
    return sha;
  };
  const base = await fetchOne(baseRef);
  const head = await fetchOne(headRef);
  let mergeBase: string;
  try {
    mergeBase = (await runGit(repoDir, ["merge-base", base, head])).trim();
  } catch {
    throw new Error(`"${baseRef}" and "${headRef}" share no history.`);
  }
  return { base: mergeBase, head, baseRef, headRef };
}

/** "a...b" or "a..b" → the two refs. */
export function parseCompareSpec(spec: string): { base: string; head: string } | null {
  const m = /^\s*([^\s.][^\s]*?)\.\.\.?([^\s.][^\s]*)\s*$/.exec(spec);
  if (!m || !m[1] || !m[2]) return null;
  return { base: m[1], head: m[2] };
}
