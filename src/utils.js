let url = import.meta.env.VITE_API_URL
if (!url) {
    url = 'http://localhost:3000'
}
export const API_URL = url

export function toList(data) {
    if (Array.isArray(data)) {
        return data
    }
    return []
}

export function songCount(playlist) {
    if (playlist.songs) {
        return playlist.songs.length
    }
    return 0
}

export function songCountText(playlist) {
    const count = songCount(playlist)
    if (count === 1) {
        return '1 canción'
    }
    return count + ' canciones'
}

export function authHeaders(){
    return{
        'Content-Type': 'application/json',
        'Authorization': 'Bearer '+localStorage.getItem('token')
    }
}
