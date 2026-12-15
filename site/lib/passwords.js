/* Cryptographic generation only: no Math.random, storage, or network. */
export const PASSWORD_GROUPS = Object.freeze({
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}:;,.?',
});

export function secureRandomIndex(upperBound, cryptoSource = globalThis.crypto) {
  if (!Number.isSafeInteger(upperBound) || upperBound < 1 || upperBound > 65536) throw new Error('Invalid random selection range.');
  if (!cryptoSource || typeof cryptoSource.getRandomValues !== 'function') throw new Error('Secure randomness is unavailable in this browser. Please use an updated browser over HTTPS.');
  const range = 0x100000000;
  const ceiling = Math.floor(range / upperBound) * upperBound;
  const buffer = new Uint32Array(1);
  for (let attempt = 0; attempt < 1000; attempt++) {
    cryptoSource.getRandomValues(buffer);
    if (buffer[0] < ceiling) return buffer[0] % upperBound;
  }
  throw new Error('Secure generation failed. Please try again in another browser.');
}

export function generatePassword({ length = 20, groups = ['lower', 'upper', 'numbers', 'symbols'], readable = false } = {}, cryptoSource = globalThis.crypto) {
  if (!Number.isSafeInteger(length) || length < 12 || length > 64) throw new Error('Choose a length between 12 and 64 characters.');
  if (!Array.isArray(groups) || groups.length < 1) throw new Error('Keep at least one character type selected.');
  const keys = [...new Set(groups)];
  if (keys.some(key => !Object.hasOwn(PASSWORD_GROUPS, key))) throw new Error('Unknown character type.');
  const alphabets = keys.map(key => readable ? PASSWORD_GROUPS[key].replace(/[Il1O0o|]/g, '') : PASSWORD_GROUPS[key]);
  const alphabet = alphabets.join('');
  // Rejection sampling avoids modulo bias. Reject full passwords missing a selected
  // character group, preserving a uniform distribution over valid passwords.
  for (let attempt = 0; attempt < 1000; attempt++) {
    let password = '';
    for (let i = 0; i < length; i++) password += alphabet[secureRandomIndex(alphabet.length, cryptoSource)];
    if (alphabets.every(group => [...password].some(character => group.includes(character)))) return password;
  }
  throw new Error('Could not meet the selected character rules. Please try again.');
}


// A local 128-word list keeps passphrase generation offline. Eight uniformly
// selected words provide 56 bits of choice before considering separators.
export const PASSPHRASE_WORDS = Object.freeze(["amber","anchor","apple","apron","artist","autumn","badge","bamboo","basket","beacon","berry","bicycle","biscuit","blossom","blue","book","breeze","brick","bridge","brook","button","cabin","cactus","camera","candle","canyon","carpet","castle","cedar","cello","cherry","circle","cloud","coffee","comet","coral","cotton","cricket","crown","crystal","cupcake","daisy","dancer","dawn","desert","dinner","dolphin","dragon","dream","drift","eagle","earth","echo","ember","engine","evening","fabric","falcon","family","feather","field","firefish","flame","flower","forest","fossil","fountain","frame","garden","garlic","gentle","glacier","glass","globe","golden","grape","guitar","harbor","harvest","hazel","helmet","honey","horizon","island","ivory","jacket","jasmine","journey","jungle","kettle","kitten","ladder","lantern","lemon","library","lightning","linen","lizard","maple","marble","meadow","melody","memory","mirror","mitten","moon","morning","mountain","museum","music","napkin","nature","nectar","noodle","notebook","ocean","olive","orange","orchid","origin","owl","oxygen","palace","paper","pebble","pepper","picnic","pillow"]);
export function generatePassphrase({ words = 8, separator = '-' } = {}, cryptoSource = globalThis.crypto) {
  if (!Number.isSafeInteger(words) || words < 6 || words > 12) throw new Error('Choose between 6 and 12 words.');
  if (!['-', ' '].includes(separator)) throw new Error('Choose a supported word separator.');
  const selected = [];
  for (let index = 0; index < words; index++) {
    selected.push(PASSPHRASE_WORDS[secureRandomIndex(PASSPHRASE_WORDS.length, cryptoSource)]);
  }
  return selected.join(separator);
}
