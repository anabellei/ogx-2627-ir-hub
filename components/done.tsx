export function Done({ done }: { done?: string }) {
  const text = { saved: 'Changes saved. They’re live on the public site.', added: 'Program added. It’s live on the public site.', deleted: 'Deleted.' }[done ?? '']
  return text ? <p className="msg ok" role="status">{text}</p> : null
}
