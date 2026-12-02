/**
 * Everything is allowed here: the mockup shows the screens, not the refusals.
 */
export function useMyPermissions() {
  return {
    can: (_bit: number) => true,
    isLoading: false,
  }
}
