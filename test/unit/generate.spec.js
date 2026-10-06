const {
    generateCharacterBasedPassword,
    generateRandomWordPassword,
} = require("../../source/generate.js");
const { generateDefaultConfig } = require("../../source/config.js");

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

        it("rejects when too many tries for generating a password", function () {
            this.genericConfig.randomCharacters.enabledCharacterSets = [
                "SPACE",
            ];
            const work = generateCharacterBasedPassword(this.genericConfig);
            return expect(work).to.eventually.be.rejectedWith(
                /Maximum.+exceeded/i,
            );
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
