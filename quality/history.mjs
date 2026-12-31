// Exempt only GitHub's relay address in a commit identity header.
// The same literal in a message, filename or tracked blob still needs review.
export function reviewCommit(raw) {
  const end = raw.indexOf('\n\n');
  if (end < 0) return raw;
  const header = raw.slice(0, end)
    .replace(/^(tree|parent) [0-9a-f]{40,64}$/gm, '')
    .replace(/^(author|committer) ([^<>\n]+) <(?:[a-z0-9+._-]+@users\.noreply\.github\.com|noreply@github\.com)> (\d+ [+-]\d{4})$/gim, '$1 $2 <relay> $3');
  // The official bot uses a public support alias in its final Git trailer.
  // Leave identical text elsewhere (including other authors' commits) intact.
  let message = raw.slice(end);
  if (/^author dependabot\[bot\] <49699333\+dependabot\[bot\]@users\.noreply\.github\.com> \d+ [+-]\d{4}$/m.test(raw.slice(0,end))) {
    message = message.replace(/\nSigned-off-by: dependabot\[bot\] <support@github\.com>(\n?)$/, '\nSigned-off-by: dependabot[bot] <relay>$1');
  }
  return header + message;
}
