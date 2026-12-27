import { goalOf } from '@/lib/programs'

export function Goal({ sdg }: { sdg: string }) {
  const g = goalOf(sdg)
  return g && <span className="goal" title={`SDG ${g.n}: ${g.name}`}><b style={{ background: g.color }}>{g.n}</b>{g.name}</span>
}
