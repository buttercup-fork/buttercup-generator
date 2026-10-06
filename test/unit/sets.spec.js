const sets = require("../../source/sets.js");

describe("sets", function () {
    it("can't be changed, at either level", function () {
        expect(Object.isFrozen(sets)).to.be.true;
        Object.values(sets).forEach((set) => {
            expect(Object.isFrozen(set)).to.be.true;
            expect(set.set).to.be.a("string").that.is.not.empty;
            expect(set.frequency).to.be.a("number");
        });
    });
});
