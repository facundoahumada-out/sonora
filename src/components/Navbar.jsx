import Logo from "./Logo"

const links = [
    { id: 'home', name: 'Inicio' },
    { id: 'collection', name: 'Biblioteca' },
]

export default function Navbar({ user, active, onLoad, isAdmin, isArtist }) {
    const initial = user.charAt(0).toUpperCase()

    let adminClass = 'cursor-pointer text-neutral-500 hover:text-neutral-900'
    if (active === 'admin') {
        adminClass = 'cursor-pointer font-medium'
    }

    let artistClass = 'cursor-pointer text-neutral-500 hover:text-neutral-900'
    if (active === 'artistDashboard') {
        artistClass = 'cursor-pointer font-medium'
    }

    return (
        <nav className="flex h-16 items-center px-6">
            <Logo onClick={() => onLoad('home')}></Logo>
            <div className="ml-auto flex items-center gap-5">
                {links.map((tmp) => {
                    let linkClass = 'cursor-pointer text-neutral-500 hover:text-neutral-900'
                    if (tmp.id === active) {
                        linkClass = 'cursor-pointer font-medium'
                    }
                    return (
                        <button key={tmp.id} onClick={() => onLoad(tmp.id)} className={linkClass}>{tmp.name}</button>
                    )
                })}
                {isArtist && (
                    <button onClick={() => onLoad('artistDashboard')} className={artistClass}>Mi música</button>
                )}
                {isAdmin && (
                    <button onClick={() => onLoad('admin')} className={adminClass}>Administración</button>
                )}
                {active === 'profile' && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">{initial}</span>
                )}
                {active !== 'profile' && (
                    <button onClick={() => onLoad('profile')} className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold">{initial}</button>
                )}
            </div>
        </nav>
    )
}
