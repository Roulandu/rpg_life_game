import { Link } from 'react-router-dom'

export function ActionLinks({ items }: { items: Record<string, string> }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {Object.entries(items).map(([name, to]) => (
        <Link key={to} to={to} className="btn-secondary min-h-11 grow px-3 text-xs">
          {name}
        </Link>
      ))}
    </div>
  )
}
