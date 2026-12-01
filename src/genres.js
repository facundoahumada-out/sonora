// Copia de backend/genres.js: relaciona cada género de Sonora con las etiquetas de Jamendo.
// Si se cambia allá, hay que cambiarlo aquí también.
export const GENRE_TAGS = {
  'Rock': ['rock', 'indierock', 'poprock', 'alternativerock', 'rocknroll', 'punk', 'surfrock', 'electrorock', 'progressiverock', 'postrock', 'britpop', 'spacerock', 'postgrunge', 'bluesrock', 'countryrock', 'artrock', 'classicrock', 'poppunk', 'shoegaze', 'garage', 'newwave'],
  'Pop': ['pop', 'electropop', 'synthpop', 'indiepop', 'dreampop', 'adultcontemporary', 'alternativepop', 'dancepop'],
  'Indie': ['indie', 'indierock', 'indiepop', 'dreampop', 'shoegaze'],
  'Electrónica': ['electronic', 'electronica', 'dance', 'house', 'deephouse', 'progressivehouse', 'electrohouse', 'techno', 'trance', 'psytrance', 'drumnbass', 'dubstep', 'breakbeat', 'futurebass', 'synthwave', 'eurodance', 'electrofunk', '8bit', 'triphop'],
  'Jazz': ['jazz', 'nujazz', 'smoothjazz', 'jazzfusion', 'latinjazz', 'swing', 'bossanova'],
  'Hip-hop': ['hiphop', 'rap', 'trap', 'rnb', 'alternativernb'],
  'Lo-fi': ['lofi', 'chillhop', 'downtempo', 'chillout'],
  'Clásica': ['classical', 'neoclassical', 'contemporarypiano', 'filmscore'],
  'Folk': ['folk', 'singersongwriter', 'country', 'americana', 'countryrock'],
  'Ambient': ['ambient', 'ambientdub', 'newage', 'easylistening'],
};

export const GENRES = Object.keys(GENRE_TAGS);
