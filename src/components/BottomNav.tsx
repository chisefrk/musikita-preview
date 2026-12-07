import { Icon, type IconName } from './Icon'

interface BottomNavProps {
  active: string
  onChange: (id: string) => void
}

const items: { id: string; label: string; icon: IconName }[] = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'cari', label: 'Cari', icon: 'search' },
  { id: 'pustaka', label: 'Pustaka', icon: 'library' },
  { id: 'profil', label: 'Studio', icon: 'user' },
]

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className="safe-bottom border-t border-outline/30 bg-surface/85 px-2 pb-1 pt-1.5 backdrop-blur-xl">
      <ul className="flex items-stretch justify-around">
        {items.map((it) => {
          const Ic = Icon[it.icon]
          const on = active === it.id
          return (
            <li key={it.id} className="flex-1">
              <button
                onClick={() => onChange(it.id)}
                aria-current={on ? 'page' : undefined}
                className="relative mx-auto flex w-full flex-col items-center gap-1 py-1.5"
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                    on ? 'bg-primary-container text-on-primary-container' : 'text-on-variant'
                  }`}
                >
                  <Ic size={22} strokeWidth={on ? 2.2 : 1.8} />
                </span>
                <span className={`text-[10.5px] font-semibold ${on ? 'text-on' : 'text-on-variant'}`}>
                  {it.label}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
