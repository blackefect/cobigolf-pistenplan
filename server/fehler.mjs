/** Fehler, dessen Text der Benutzer sehen darf. */
export class Abgelehnt extends Error {
  constructor(code, text, mehr = {}) {
    super(text);
    this.code = code;
    this.mehr = mehr;
  }
}
