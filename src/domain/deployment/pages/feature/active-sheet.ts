let activeKey: string | null = null

export const activeSheetKey = () => activeKey

export const setActiveSheetKey = (key: string | null) => {
  activeKey = key
}
