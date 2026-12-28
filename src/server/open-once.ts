export function openOnce<Value>(
  open: (index: number) => Promise<Value>,
): (index: number) => Promise<Value> {
  const opened = new Map<number, Promise<Value>>();
  return (index) => {
    const known = opened.get(index);
    if (known) return known;
    const opening = open(index).catch((error: unknown) => {
      opened.delete(index);
      throw error;
    });
    opened.set(index, opening);
    return opening;
  };
}
