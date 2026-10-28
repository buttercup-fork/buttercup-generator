const {
    generateRandomBatch,
    generateRandomNumbers,
    getRandomWords,
} = require("./random.js");
const { generateDefaultConfig } = require("./config.js");

// Redraws of one character before giving up. Options that can pass are
// refused up front when they can't, so this is only a safety limit
const MAX_RETRY_CALLS = 1000;

// Upper limits for config.randomCharacters.length and
// config.randomWords.length (B-670)
const MAX_CHARACTER_LENGTH = 4096;
const MAX_WORD_LENGTH = 256;

/**
 * Check a requested length: a whole number from 1 to the limit
 * @param {*} length The requested length
 * @param {Number} max The largest length allowed
 * @param {String} unit What is counted ("characters", "words")
 * @throws {Error} With code BAD_LENGTH when the length isn't valid
 * @private
 */
function checkLength(length, max, unit) {
    if (!Number.isInteger(length) || length < 1 || length > max) {
        const error = new Error(
            `Unable to generate password: The length must be a whole number of ${unit} from 1 to ${max}`,
        );
        error.code = "BAD_LENGTH";
        throw error;
    }
}

function tooLimitedError(reason) {
    const error = new Error(
        `Unable to generate password: ${reason}. Character set options may be too limited.`,
    );
    error.code = "MAX_RETRIES";
    return error;
}

function chooseRandomCharacterSets(characterSetConfigurations, count) {
    const totalLength = characterSetConfigurations.reduce(
        (total, next) => next.frequency + total,
        0,
    );
    // A set with frequency f owns f of the numbers 0 ... total - 1
    return generateRandomNumbers(0, totalLength - 1, count).then(
        (randomNumbers) =>
            randomNumbers.map((steps) => {
                return characterSetConfigurations.find((charSet) => {
                    steps -= charSet.frequency;
                    return steps < 0;
                });
            }),
    );
}

// async: every error is a rejection, none is thrown synchronously (B-670)
async function generateCharacterBasedPassword(config) {
    const { randomCharacters: randomCharConfig } = config;
    checkLength(randomCharConfig.length, MAX_CHARACTER_LENGTH, "characters");
    const characterSets = Object.keys(randomCharConfig.characterSets)
        .filter((setName) =>
            randomCharConfig.enabledCharacterSets.includes(setName),
        )
        .map((setName) => randomCharConfig.characterSets[setName]);
    if (characterSets.length === 0) {
        const noCharSetsError = new Error(
            "Unable to generate password: No characters in character set",
        );
        noCharSetsError.code = "NO_CHARSETS";
        return Promise.reject(noCharSetsError);
    }
    const targetLength = randomCharConfig.length;
    const { allowRepeatingCharacters, allowRepeatingSets } = randomCharConfig;
    // Options under which no two neighbours can ever differ as required
    if (targetLength > 1) {
        if (!allowRepeatingSets && characterSets.length === 1) {
            return Promise.reject(
                tooLimitedError(
                    "Only one character set, and the same set may not be used twice in a row",
                ),
            );
        }
        const characters = new Set(
            characterSets.flatMap((charSet) => charSet.set.split("")),
        );
        if (!allowRepeatingCharacters && characters.size === 1) {
            return Promise.reject(
                tooLimitedError(
                    "Only one character, and the same character may not be used twice in a row",
                ),
            );
        }
    }
    // A character may follow the one before it when the repeat rules allow
    const canFollow = (previous, part) =>
        (allowRepeatingSets || part.charSet !== previous.charSet) &&
        (allowRepeatingCharacters || part.character !== previous.character);
    // Draw set and character for every position at once, then go from left
    // to right and draw again only where a part can't follow the one before.
    // Each part is drawn independently, so keeping the first draw that can
    // follow gives the same choice as drawing until one can. (B-666: the
    // whole password used to be drawn again on any clash, which almost never
    // passed for some sets, and never for a one-character set like Space)
    return drawParts(characterSets, targetLength).then(async (parts) => {
        for (let index = 1; index < parts.length; index += 1) {
            for (
                let tries = 1;
                !canFollow(parts[index - 1], parts[index]);
                tries += 1
            ) {
                if (tries > MAX_RETRY_CALLS) {
                    throw tooLimitedError(
                        `Maximum generation tries exceeded (${MAX_RETRY_CALLS})`,
                    );
                }
                [parts[index]] = await drawParts(characterSets, 1);
            }
        }
        return parts.map((part) => part.character).join("");
    });
}

/**
 * Draw character sets (by frequency) and a character from each
 * @param {Array.<Object>} characterSets The enabled sets
 * @param {Number} count How many to draw
 * @returns {Promise.<Array.<{ charSet: Object, character: String }>>}
 * @private
 */
function drawParts(characterSets, count) {
    return chooseRandomCharacterSets(characterSets, count).then((sets) =>
        generateRandomBatch(
            sets.map((charSet) => ({ min: 0, max: charSet.set.length - 1 })),
        ).then((indexes) =>
            sets.map((charSet, position) => ({
                charSet,
                character: charSet.set[indexes[position]],
            })),
        ),
    );
}

// async: BAD_MODE and a bad length are rejections like the other errors,
// not synchronous throws (B-670)
async function generatePassword(config = generateDefaultConfig()) {
    switch (config.mode) {
        case "characters":
            return generateCharacterBasedPassword(config);
        case "words":
            return generateRandomWordPassword(config);
        default: {
            const unknownModeError = new Error(
                `Unknown generation mode: ${config.mode}`,
            );
            unknownModeError.code = "BAD_MODE";
            throw unknownModeError;
        }
    }
}

async function generateRandomWordPassword(config) {
    const { randomWords: randomWordConfig } = config;
    const { length, separator } = randomWordConfig;
    checkLength(length, MAX_WORD_LENGTH, "words");
    return getRandomWords(length).then((words) => words.join(separator));
}

module.exports = {
    generateCharacterBasedPassword,
    generatePassword,
    generateRandomWordPassword,
};
