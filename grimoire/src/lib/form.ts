export const fieldValue = (event: Event) => (event.target as HTMLInputElement).value
/** A whole number of at least 0; anything else counts as 0. */
export const fieldNumber = (event: Event) => Math.max(0, Math.floor(Number(fieldValue(event)) || 0))
