/**
 * An important announcement is put in front of the reader when the console
 * loads, and only then. The unread count is asked for again while the tab
 * stays open; what those later answers carry waits for the next load, and the
 * dot on "What's new" says so meanwhile.
 */
export function createImportantGate() {
  let answered = false

  return {
    first<T>(important: T | null | undefined): T | null {
      if (answered) return null
      answered = true
      return important ?? null
    },
  }
}
