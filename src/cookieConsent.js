// Configuración basada en el demo oficial "demo_basic" de orestbida/cookieconsent (v3)
// https://github.com/orestbida/cookieconsent/tree/master/demo/demo_basic
import 'vanilla-cookieconsent/dist/cookieconsent.css';
import * as CookieConsent from 'vanilla-cookieconsent';

export const COOKIE_VOLUMEN = 'sonora_volumen';

CookieConsent.run({
    cookie: {
        name: 'cc_cookie', // cookie donde la librería guarda la decisión del usuario
    },

    guiOptions: {
        consentModal: { layout: 'box inline', position: 'bottom right', flipButtons: false },
        preferencesModal: { layout: 'box', position: 'left', flipButtons: false },
    },

    categories: {
        necessary: { readOnly: true, enabled: true },
        preferences: {
            // Si el usuario rechaza esta categoría, la librería borra esta cookie sola
            autoClear: { cookies: [{ name: COOKIE_VOLUMEN }] },
        },
    },

    language: {
        default: 'es',
        translations: {
            es: {
                consentModal: {
                    title: 'Usamos cookies',
                    description: 'Sonora guarda tu sesión en el navegador para mantenerte conectado y, solo si aceptas, usa una cookie para recordar el volumen del reproductor. <a href="#" data-cc="show-preferencesModal" class="cc__link">Configurar</a>',
                    acceptAllBtn: 'Aceptar todo',
                    acceptNecessaryBtn: 'Rechazar todo',
                },
                preferencesModal: {
                    title: 'Preferencias de cookies',
                    acceptAllBtn: 'Aceptar todo',
                    acceptNecessaryBtn: 'Rechazar todo',
                    savePreferencesBtn: 'Guardar selección',
                    closeIconLabel: 'Cerrar',
                    sections: [
                        {
                            title: 'Necesarias',
                            description: 'Tu sesión, guardada en el navegador, y la cookie que recuerda tu elección. Sin esto el sitio no funciona.',
                            linkedCategory: 'necessary',
                        },
                        {
                            title: 'Preferencias',
                            description: 'Recuerda el volumen del reproductor entre visitas.',
                            linkedCategory: 'preferences',
                            cookieTable: {
                                headers: { name: 'Nombre', description: 'Descripción', expiration: 'Duración' },
                                body: [{ name: COOKIE_VOLUMEN, description: 'Último volumen usado', expiration: '180 días' }],
                            },
                        },
                    ],
                },
            },
        },
    },
});

// Funciones para usar la cookie de volumen desde el reproductor
export function leerVolumen(porDefecto = 70) {
    if (!CookieConsent.acceptedCategory('preferences')) return porDefecto;

    // Busca la cookie "sonora_volumen=..." entre todas las cookies
    const cookie = document.cookie.split('; ').find(c => c.startsWith(COOKIE_VOLUMEN + '='));
    if (!cookie) {
        return porDefecto;
    }

    // "sonora_volumen=70" -> 70
    const valor = Number(cookie.split('=')[1]);
    if (Number.isFinite(valor) && valor >= 0 && valor <= 100) {
        return valor;
    }
    return porDefecto;
}

export function guardarVolumen(volumen) {
    if (!CookieConsent.acceptedCategory('preferences')) return; // sin permiso, no se guarda nada
    document.cookie = `${COOKIE_VOLUMEN}=${volumen}; max-age=${60 * 60 * 24 * 180}; path=/; SameSite=Lax`;
}

// Abre el panel de preferencias
export function abrirPreferenciasCookies() {
    CookieConsent.showPreferences();
}