const small = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']

function belowHundred(value: number): string {
  if (value < 20) return small[value]
  if (value < 70) {
    const tens = Math.floor(value / 10) * 10
    const unit = value % 10
    const words: Record<number, string> = { 20: 'vingt', 30: 'trente', 40: 'quarante', 50: 'cinquante', 60: 'soixante' }
    return unit === 0 ? words[tens] : unit === 1 ? `${words[tens]} et un` : `${words[tens]}-${small[unit]}`
  }
  if (value < 80) return value === 71 ? 'soixante et onze' : `soixante-${belowHundred(value - 60)}`
  if (value < 100) return value === 80 ? 'quatre-vingts' : `quatre-vingt-${belowHundred(value - 80)}`
  return ''
}

function belowThousand(value: number): string {
  if (value < 100) return belowHundred(value)
  const hundreds = Math.floor(value / 100)
  const remainder = value % 100
  const prefix = hundreds === 1 ? 'cent' : `${small[hundreds]} cent`
  return remainder === 0 ? `${prefix}${hundreds > 1 ? 's' : ''}` : `${prefix} ${belowHundred(remainder)}`
}

function integerWords(value: number): string {
  if (value < 1000) return belowThousand(value)
  if (value < 1_000_000) {
    const thousands = Math.floor(value / 1000)
    const remainder = value % 1000
    return `${thousands === 1 ? 'mille' : `${belowThousand(thousands)} mille`}${remainder ? ` ${belowThousand(remainder)}` : ''}`
  }
  const millions = Math.floor(value / 1_000_000)
  const remainder = value % 1_000_000
  return `${millions === 1 ? 'un million' : `${integerWords(millions)} millions`}${remainder ? ` ${integerWords(remainder)}` : ''}`
}

export function amountInFrenchWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return 'montant invalide'
  const rounded = Math.round(amount)
  if (rounded > 999_999_999) return `${rounded.toLocaleString('fr-DZ')} dinars algériens`
  return `${integerWords(rounded)} ${rounded === 1 ? 'dinar algérien' : 'dinars algériens'}`
}
