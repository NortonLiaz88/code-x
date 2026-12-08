/** The first letter of a username, upper case; empty while loading. */
export const initialOf = (username?: string) =>
  (username ?? '').trim().charAt(0).toLocaleUpperCase('pt-BR');
