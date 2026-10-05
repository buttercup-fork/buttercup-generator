const {
    generateRandomBatch,
    generateRandomNumbers,
    getRandomWords
} = require("../../source/random.js");

describe("random", function() {
    describe("generateRandomBatch", function() {
        it("generates valid random numbers", function() {
            return generateRandomBatch([
                { min: 10, max: 20 },
                { min: 30, max: 199 }
            ]).then(results => {
                const [result1, result2] = results;
                expect(result1)
                    .to.be.above(9)
                    .and.below(21);
                expect(result2)
                    .to.be.above(29)
                    .and.below(200);
            });
        });
    });

    describe("generateRandomNumbers", function() {
        it("generates a number", function() {
            return generateRandomNumbers(0, 100, 1).then(nums => {
                const [aNumber] = nums;
                expect(aNumber).to.be.a("number");
                expect(aNumber)
                    .to.be.above(-1)
                    .and.below(101);
            });
        });

        it("includes both bounds, each value about equally often", function() {
            return generateRandomNumbers(0, 9, 20000).then(nums => {
                const counts = new Array(10).fill(0);
                nums.forEach(num => {
                    counts[num] += 1;
                });
                // 2,000 expected per value, standard deviation about 42
                counts.forEach(count => {
                    expect(count)
                        .to.be.above(1700)
                        .and.below(2300);
                });
            });
        });

        it("can return the upper bound of a two-value range", function() {
            return generateRandomNumbers(5, 6, 200).then(nums => {
                expect(nums).to.include(5);
                expect(nums).to.include(6);
            });
        });

        it("generates the correct number of random numbers", function() {
            return generateRandomNumbers(0, 50, 8).then(nums => {
                expect(nums).to.have.lengthOf(8);
                nums.forEach(num => {
                    expect(num).to.be.a("number");
                    expect(num)
                        .to.be.above(-1)
                        .and.below(51);
                });
            });
        });
    });

    describe("getRandomWords", function() {
        it("returns an array of words", function() {
            return getRandomWords(6).then(words => {
                expect(words).to.be.an("array");
                expect(words).to.have.lengthOf(6);
                words.forEach(word => {
                    expect(word).to.match(/^[a-z]+$/);
                });
            });
        });

        it("picks from the 8,192-word list (13 bits per word)", function() {
            const list = require("../../resources/words.json");
            expect(list).to.have.lengthOf(8192);
            expect(new Set(list).size).to.equal(8192);
            list.forEach(word => {
                expect(word).to.match(/^[a-z]{3,10}$/);
            });
            return getRandomWords(200).then(words => {
                words.forEach(word => {
                    expect(list).to.include(word);
                });
            });
        });
    });
});
