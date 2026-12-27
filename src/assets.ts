// The offline build supplies only the assets that are already bundled with this game.
declare global {
  interface Window {
    __walkFiles?: Record<string, string>
  }
}
const docs = new Map<string, string>()
export function asset(name: string) {
  const file = typeof window !== 'undefined' ? window.__walkFiles?.[name] : undefined
  if (!file) return './' + name
  if (file.startsWith('data:')) return file
  if (!docs.has(name))
    docs.set(name, URL.createObjectURL(new Blob([file], { type: 'text/plain;charset=UTF-8' })))
  return docs.get(name)!
}
