/** What every course has, to say it once, and what is left for each of them. */
export function split<T>(lists: T[][], id: (item: T) => string) {
  const inAll = (item: T) => lists.every((list) => list.some((other) => id(other) === id(item)));
  return {
    shared: lists[0].filter(inAll),
    own: lists.map((list) => list.filter((item) => !inAll(item))),
  };
}

/** The courses that share an answer, under that answer. */
export function groupBy<T>(items: T[], answer: (item: T) => string) {
  const groups: { answer: string; items: T[] }[] = [];
  for (const item of items) {
    const group = groups.find((one) => one.answer === answer(item));
    if (group) group.items.push(item);
    else groups.push({ answer: answer(item), items: [item] });
  }
  return groups;
}
