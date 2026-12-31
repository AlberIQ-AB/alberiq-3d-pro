// Exempt only GitHub's relay address in a commit identity header.
// The same literal in a message, filename or tracked blob still needs review.
export function reviewCommit(raw) {
  const end = raw.indexOf('\n\n');
  if (end < 0) return raw;
  const header = raw.slice(0, end)
    .replace(/^(tree|parent) [0-9a-f]{40,64}$/gm, '')
    .replace(/^(author|committer) ([^<>\n]+) <(?:[a-z0-9+._-]+@users\.noreply\.github\.com|noreply@github\.com)> (\d+ [+-]\d{4})$/gim, '$1 $2 <relay> $3');
  return header + raw.slice(end);
}
