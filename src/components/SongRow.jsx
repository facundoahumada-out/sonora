import SongCover from "./SongCover";

export default function SongRow({ song, subtitle, detail, active, onPlay, onArtistClick, children }) {
    let shownSubtitle = song.artist_name
    if (subtitle) {
        shownSubtitle = subtitle
    }

    function playWithKeyboard(e) {
        if (e.target === e.currentTarget && e.key === 'Enter') {
            e.preventDefault();
            onPlay();
        }
    }

    return (
        <div role="button" tabIndex={0} aria-label={'Reproducir ' + song.title + ' de ' + song.artist_name} onClick={onPlay} onKeyDown={playWithKeyboard} className="group flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-neutral-50 focus-visible:bg-neutral-50">
            <SongCover song={song} playable active={active}></SongCover>
            <div className="min-w-0 flex-1">
                <p className="wrap-break-word font-medium">{song.title}</p>
                {onArtistClick && (
                    <p className="wrap-break-word text-xs text-neutral-400">
                        <button onClick={(e) => { e.stopPropagation(); onArtistClick(song.artist_name) }} aria-label={'Ver perfil de ' + song.artist_name} className="cursor-pointer text-neutral-500 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900 hover:decoration-neutral-900">{song.artist_name}</button>
                        {detail && <span> · {detail}</span>}
                    </p>
                )}
                {!onArtistClick && (
                    <p className="wrap-break-word text-xs text-neutral-400">{shownSubtitle}</p>
                )}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1 text-neutral-400">
                {children}
            </div>
        </div>
    )
}
