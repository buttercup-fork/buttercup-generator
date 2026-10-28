const {
    generateCharacterBasedPassword,
    generatePassword,
    generateRandomWordPassword,
} = require("../../source/generate.js");
const { generateDefaultConfig } = require("../../source/config.js");
const { setRNG } = require("../../source/random.js");

describe("generate", function () {
    describe("generateCharacterBasedPassword", function () {
        beforeEach(function () {
            this.genericConfig = generateDefaultConfig();
            this.genericConfig.mode = "characters";
        });

        it("generates a password string", function () {
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.be.a("string");
                },
            );
        });

        it("generates only uppercase letters when specified", function () {
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "UPPERCASE",
            ];
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.match(/^[A-Z]+$/);
                },
            );
        });

        it("generates only lowercase letters when specified", function () {
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "LOWERCASE",
            ];
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.match(/^[a-z]+$/);
                },
            );
        });

        it("generates only digits when specified", function () {
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "DIGITS",
            ];
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.match(/^[0-9]+$/);
                },
            );
        });

        it("uses each set as often as its frequency says, and every character", function () {
            const config = this.genericConfig.randomCharacters;
            config.allowRepeatingCharacters = true;
            const work = [];
            for (let i = 0; i < 1000; i += 1) {
                work.push(generateCharacterBasedPassword(this.genericConfig));
            }
            return Promise.all(work).then((passwords) => {
                const characters = passwords.join("");
                const sets = config.enabledCharacterSets.map(
                    (name) => config.characterSets[name],
                );
                const total = sets.reduce((sum, set) => sum + set.frequency, 0);
                sets.forEach(({ frequency, set }) => {
                    const count = characters
                        .split("")
                        .filter((char) => set.includes(char)).length;
                    // 20,000 characters: 1.5 percentage points is over 8
                    // standard deviations for every default set
                    expect(count / characters.length).to.be.closeTo(
                        frequency / total,
                        0.015,
                    );
                    set.split("").forEach((char) => {
                        expect(characters).to.include(char);
                    });
                });
            });
        });

        it("generates long passwords", function () {
            const config = this.genericConfig.randomCharacters;
            config.allowRepeatingCharacters = true;
            config.length = 2000;
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.have.lengthOf(2000);
                },
            );
        });

        it("never puts two characters of the same set side by side when asked", function () {
            const config = this.genericConfig.randomCharacters;
            config.allowRepeatingCharacters = true;
            config.allowRepeatingSets = false;
            config.enabledCharacterSets = ["UPPERCASE", "DIGITS"];
            const work = [];
            for (let i = 0; i < 200; i += 1) {
                work.push(generateCharacterBasedPassword(this.genericConfig));
            }
            return Promise.all(work).then((passwords) => {
                passwords.forEach((password) => {
                    expect(password).to.have.lengthOf(20);
                    expect(password).to.not.match(/[A-Z]{2}|[0-9]{2}/);
                });
            });
        });

        it("refuses a single character when characters may not repeat (B-666)", function () {
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "SPACE",
            ];
            return generateCharacterBasedPassword(this.genericConfig).then(
                () => {
                    throw new Error("Should have failed");
                },
                (err) => {
                    expect(err.code).to.equal("MAX_RETRIES");
                    expect(err.message).to.match(/Only one character/);
                },
            );
        });

        it("refuses a single set when sets may not repeat (B-666)", function () {
            const config = this.genericConfig.randomCharacters;
            config.allowRepeatingSets = false;
            config.enabledCharacterSets = ["DIGITS"];
            return generateCharacterBasedPassword(this.genericConfig).then(
                () => {
                    throw new Error("Should have failed");
                },
                (err) => {
                    expect(err.code).to.equal("MAX_RETRIES");
                    expect(err.message).to.match(/Only one character set/);
                },
            );
        });

        it("allows a one-character password from a single character (B-666)", function () {
            const config = this.genericConfig.randomCharacters;
            config.enabledCharacterSets = ["SPACE"];
            config.length = 1;
            return generateCharacterBasedPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.equal(" ");
                },
            );
        });

        it("generates without neighbours that repeat for every set desktop offers (B-666)", function () {
            // The review measured these failing up to 100 % of the time
            const choices = [
                ["UNDERSCORE_DASH"],
                ["SPACE", "DIGITS"],
                [
                    "UPPERCASE",
                    "LOWERCASE",
                    "DIGITS",
                    "UNDERSCORE_DASH",
                    "SPACE",
                ],
                ["SPACE", "UNDERSCORE_DASH", "QUOTES"],
            ];
            const config = this.genericConfig.randomCharacters;
            config.length = 50;
            const work = [];
            choices.forEach((sets) => {
                for (let i = 0; i < 100; i += 1) {
                    work.push(
                        generateCharacterBasedPassword({
                            ...this.genericConfig,
                            randomCharacters: {
                                ...config,
                                enabledCharacterSets: sets,
                            },
                        }),
                    );
                }
            });
            return Promise.all(work).then((passwords) => {
                expect(passwords).to.have.lengthOf(400);
                passwords.forEach((password) => {
                    expect(password).to.have.lengthOf(50);
                    expect(password).to.not.match(/(.)\1/);
                });
            });
        });

        it("gives up after the maximum number of redraws", function () {
            // An RNG that always draws the first value: every character is
            // "0", so no redraw can differ from the one before
            setRNG((items) => Promise.resolve(items.map((item) => item.min)));
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "DIGITS",
            ];
            return generateCharacterBasedPassword(this.genericConfig)
                .then(
                    () => {
                        throw new Error("Should have failed");
                    },
                    (err) => {
                        expect(err.code).to.equal("MAX_RETRIES");
                        expect(err.message).to.match(/Maximum.+exceeded/i);
                    },
                )
                .finally(() => setRNG(null));
        });
    });

    describe("generatePassword (B-670)", function () {
        // Calls generatePassword, checks it didn't throw synchronously, and
        // resolves with the rejection's error
        function rejection(config) {
            let result;
            expect(() => {
                result = generatePassword(config);
            }).to.not.throw();
            expect(result).to.be.an.instanceOf(Promise);
            return result.then(
                () => {
                    throw new Error("Should have failed");
                },
                (err) => err,
            );
        }

        it("rejects bad character lengths with BAD_LENGTH", function () {
            const lengths = [0, -5, NaN, undefined, "abc", "20", 2.5, 4097];
            return Promise.all(
                lengths.map((length) => {
                    const config = generateDefaultConfig();
                    config.randomCharacters.length = length;
                    return rejection(config);
                }),
            ).then((errors) => {
                errors.forEach((err) => {
                    expect(err.code).to.equal("BAD_LENGTH");
                    expect(err.message).to.match(/from 1 to 4096/);
                });
            });
        });

        it("rejects bad word counts with BAD_LENGTH", function () {
            const lengths = [0, -1, NaN, undefined, "3", 2.5, 257];
            return Promise.all(
                lengths.map((length) => {
                    const config = generateDefaultConfig();
                    config.mode = "words";
                    config.randomWords.length = length;
                    return rejection(config);
                }),
            ).then((errors) => {
                errors.forEach((err) => {
                    expect(err.code).to.equal("BAD_LENGTH");
                    expect(err.message).to.match(/words from 1 to 256/);
                });
            });
        });

        it("rejects an unknown mode with BAD_MODE instead of throwing", function () {
            const config = generateDefaultConfig();
            config.mode = "emoji";
            return rejection(config).then((err) => {
                expect(err.code).to.equal("BAD_MODE");
            });
        });

        it("accepts the longest lengths", function () {
            const characters = generateDefaultConfig();
            characters.randomCharacters.length = 4096;
            const words = generateDefaultConfig();
            words.mode = "words";
            words.randomWords.length = 256;
            return Promise.all([
                generatePassword(characters),
                generatePassword(words),
                generatePassword(),
            ]).then(([longPassword, wordPassword, defaultPassword]) => {
                expect(longPassword).to.have.lengthOf(4096);
                expect(wordPassword.split("-")).to.have.lengthOf(256);
                expect(defaultPassword).to.have.lengthOf(20);
            });
        });
    });

    describe("generateRandomWordPassword", function () {
        beforeEach(function () {
            this.genericConfig = generateDefaultConfig();
            this.genericConfig.mode = "words";
        });

        it("generates a password", function () {
            return generateRandomWordPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.be.a("string");
                    expect(password).to.have.length.above(0);
                },
            );
        });

        it("generates a string of words", function () {
            return generateRandomWordPassword(this.genericConfig).then(
                (password) => {
                    expect(password).to.match(/[a-z]+(-[a-z]+)*/);
                },
            );
        });

        it("supports changing the amount of words", function () {
            this.genericConfig.randomWords.length = 19;
            return generateRandomWordPassword(this.genericConfig).then(
                (password) => {
                    const words = password.split("-");
                    expect(words).to.have.lengthOf(19);
                },
            );
        });
    });
});
