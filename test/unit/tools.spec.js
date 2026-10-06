const { removeIdenticalNeighbours } = require("../../source/tools.js");

describe("tools", function () {
    describe("removeIdenticalNeighbours", function () {
        it("drops an item that equals the one before it", function () {
            expect(
                removeIdenticalNeighbours(["a", "a", "b", "b", "a"]),
            ).to.deep.equal(["a", "b", "a"]);
        });

        it("keeps items that differ from their neighbours", function () {
            expect(removeIdenticalNeighbours(["a", "b", "a"])).to.deep.equal([
                "a",
                "b",
                "a",
            ]);
        });
    });
});
