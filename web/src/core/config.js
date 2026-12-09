// Datos públicos de Supabase. La clave "publishable" está hecha para ir en la app:
// la seguridad la dan las políticas RLS (cada usuario solo ve sus propias filas).
// Spotify usa solo el client ID público (flujo PKCE): el secret nunca va aquí.
const ESTUDIO_CONFIG = {
  supabaseUrl: "https://whzqwozmgsrcoqfleprd.supabase.co",
  supabaseKey: "sb_publishable_lTSLC1Mc0wbCqAc7AUZ7ig_YIEqlkhj",
  spotifyClientId: ""
};

export { ESTUDIO_CONFIG };
