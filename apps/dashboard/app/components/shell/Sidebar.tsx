import Link from 'next/link';

const navItems = [
  { href: '/', label: 'Overview', icon: '◎' },
  { href: '/sessions', label: 'Sessions', icon: '◈' },
];

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 border-r border-border bg-surface flex flex-col py-6">
      <div className="px-5 mb-8">
        <span className="text-accent font-mono font-medium text-sm tracking-widest uppercase">
          BehaveBio
        </span>
        <p className="text-text-muted text-xs mt-0.5">Behavioral Biometrics</p>
      </div>

      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-text-muted
                       hover:text-text hover:bg-surface-2 transition-colors duration-100"
          >
            <span className="text-accent font-mono">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      {/* <div className="px-5 mt-auto">
        <p className="text-text-muted text-xs">POC — not production</p>
      </div> */}
    </aside>
  );
}
