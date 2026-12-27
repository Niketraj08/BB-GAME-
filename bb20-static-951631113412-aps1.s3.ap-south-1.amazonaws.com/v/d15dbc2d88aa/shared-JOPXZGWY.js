var facePresets = [{
    id: "neutral",
    label: "Neutral",
    key: 0
}, {
    id: "cast-smile",
    label: "Smile",
    key: 1,
    start: 8.65,
    end: 9.87
}, {
    id: "cast-scowl",
    label: "Scowl",
    key: 2,
    start: 14.75,
    end: 15.77
}, {
    id: "cast-gasp",
    label: "Gasp",
    key: 3,
    start: 16.45,
    end: 17.12
}, {
    id: "cast-pout",
    label: "Pout",
    key: 4,
    start: 30.38,
    end: 31.07
}, {
    id: "cast-smirk",
    label: "Side smirk",
    key: 5,
    start: 13.48,
    end: 14.03
}, {
    id: "cast-brows",
    label: "Raised brows",
    key: 6,
    start: 19.25,
    end: 20.09
}, {
    id: "cast-take",
    label: "Full performance",
    key: 7,
    start: 0
}];
var capturedFaces = new Map(facePresets.filter(p => p.start !== void 0).map(p => [p.id, p]));
var numpadFace = new Map(facePresets.map(p => ["Numpad" + p.key, p.id]));
export {
    facePresets,
    capturedFaces
};