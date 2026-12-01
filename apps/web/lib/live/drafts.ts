// Unsent drafts survive a live update that takes the page away (live updates
// FR-16): the composer keeps its text in session storage, and the deleted or
// no-access states show it so it can be copied. Storage can be unavailable
// (private windows, blocked site data), so every call is guarded.
const PREFIX = "commons-draft:";

export function draftKey(discussionId: string, parentCommentId?: string) {
  return `${PREFIX}${discussionId}${parentCommentId ? `:${parentCommentId}` : ""}`;
}

export function readDraft(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeDraft(key: string, text: string) {
  try {
    if (text.trim()) sessionStorage.setItem(key, text);
    else sessionStorage.removeItem(key);
  } catch {
    // Without storage the draft lives only in the form.
  }
}

export function clearDraft(key: string) {
  writeDraft(key, "");
}
