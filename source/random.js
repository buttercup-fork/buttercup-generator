const { webcrypto } = require("crypto");
const words = require("../resources/words.json");

const UINT32_RANGE = 0x100000000;

const __builtInRNG = (items) => {
    return Promise.resolve(
        items.map((item) => getRandomInteger(item.min, item.max)),
    );
};

let __rng;

function generateRandomBatch(items) {
    return getRNG()(items);
}

function generateRandomNumbers(lowerBound, upperBound, count = 1) {
    if (count < 1) {
        throw new Error(
            `Must generate at least 1 random number: ${count} requested`,
        );
    }
    const work = [];
    const generateRandomNumberBatch = getRNG();
    for (let i = 0; i < count; i += 1) {
        work.push({ min: lowerBound, max: upperBound });
    }
    return generateRandomNumberBatch(work);
}

// A uniform integer in [min, max], both included. Draws that fall in the
// incomplete last block of 2^32 are thrown away and drawn again, so every
// value is equally likely (rejection sampling).
function getRandomInteger(min, max) {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
        throw new Error(
            `Invalid boundaries for random number: ${min} - ${max}`,
        );
    }
    const range = max - min + 1;
    if (range === 1) {
        return min;
    } else if (range > UINT32_RANGE) {
        throw new Error(`Random number range too large: ${min} - ${max}`);
    }
    const limit = UINT32_RANGE - (UINT32_RANGE % range);
    const value = new Uint32Array(1);
    do {
        webcrypto.getRandomValues(value);
    } while (value[0] >= limit);
    return min + (value[0] % range);
}

function getRandomWords(count) {
    if (count < 1) {
        throw new Error(
            `Must generate at least 1 random word: ${count} requested`,
        );
    }
    const wordCount = words.length;
    const work = [];
    const generateRandomNumberBatch = getRNG();
    for (let i = 0; i < count; i += 1) {
        work.push({ min: 0, max: wordCount - 1 });
    }
    return generateRandomNumberBatch(work).then((indexes) =>
        indexes.map((index) => words[index]),
    );
}

function getRNG() {
    return __rng || __builtInRNG;
}

function setRNG(rng) {
    __rng = rng;
}

module.exports = {
    generateRandomBatch,
    generateRandomNumbers,
    getRandomWords,
    getRNG,
    setRNG,
};
