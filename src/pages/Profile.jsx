import { LogOut, SlidersHorizontal, ShieldCheck, Mic } from "lucide-react"
import Navbar from "../components/Navbar"
import { abrirPreferenciasCookies } from "../cookieConsent"

export default function Profile({ user, isAdmin, isArtist, onLoad, onLogout }) {
    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="profile" onLoad={onLoad} isAdmin={isAdmin} isArtist={isArtist}></Navbar>

            <main className="mx-auto w-full max-w-[460px] px-6 pt-16">
                <h1 className="mb-8 text-2xl font-semibold tracking-tight">Tu perfil</h1>

                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-neutral-500">Nombre de usuario</span>
                    <p className="font-medium">{user}</p>
                </div>

                <div className="mt-10 flex flex-col gap-1 border-t border-neutral-100 pt-6">
                    {isArtist && (
                        <button onClick={() => onLoad('artistDashboard')} className="cursor-pointer flex h-9 items-center gap-2 self-start rounded-md px-2 font-medium text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"><Mic size={14}></Mic>Panel de artista</button>
                    )}
                    {isAdmin && (
                        <button onClick={() => onLoad('admin')} className="cursor-pointer flex h-9 items-center gap-2 self-start rounded-md px-2 font-medium text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"><ShieldCheck size={14}></ShieldCheck>Administración</button>
                    )}
                    <button onClick={abrirPreferenciasCookies} className="cursor-pointer flex h-9 items-center gap-2 self-start rounded-md px-2 font-medium text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"><SlidersHorizontal size={14}></SlidersHorizontal>Preferencias</button>
                    <button onClick={onLogout} className="cursor-pointer flex h-9 items-center gap-2 self-start rounded-md px-2 font-medium text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"><LogOut size={14}></LogOut>Cerrar sesión</button>
                </div>
            </main>
        </div>
    )
}
