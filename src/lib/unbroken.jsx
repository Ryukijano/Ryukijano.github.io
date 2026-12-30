/** A title with its hyphenated words kept whole. The faces have no unbreakable hyphen to do it with. */
export const unbroken = (text) =>
  text.split(/(\w+(?:-\w+)+)/).map((part, k) =>
    k % 2 ? (
      <span key={k} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
