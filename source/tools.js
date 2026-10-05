function removeIdenticalNeighbours(items) {
    return items.filter(
        (item, index) => index === 0 || item !== items[index - 1],
    );
}

module.exports = {
    removeIdenticalNeighbours,
};
