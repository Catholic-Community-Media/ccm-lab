/** Editor-only note explaining why a module shows nothing (or less than expected) on the live page. */
export function Warning({ text }: { text: string }) {
  return <p className="blk-warning" role="note">{text}</p>
}
