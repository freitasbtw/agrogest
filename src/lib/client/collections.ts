type Identified = {
  id: string
}

export function replaceById<T extends Identified>(items: T[], item: T): T[] {
  return items.map((current) => (current.id === item.id ? item : current))
}

export function removeById<T extends Identified>(items: T[], id: string): T[] {
  return items.filter((current) => current.id !== id)
}

export function prependItem<T>(items: T[], item: T): T[] {
  return [item, ...items]
}
