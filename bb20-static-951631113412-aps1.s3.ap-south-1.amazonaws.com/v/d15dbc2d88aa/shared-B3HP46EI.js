var entries = [
    ["qazi", "Qazi Tauqeer", "Singer", "vest", "sweep", "#25282c", "#f4efe5", "#35373b", "#bd927c", 1.02],
    ["mahhi", "Mahhi Vij", "Actor", "graphic", "halftie", "#397aa1", "#ed9259", "#212126", "#c1846a", .96],
    ["mary", "MC Mary Kom", "Boxer", "track", "topknot", "#8294b3", "#233858", "#242c36", "#af7e6c", .94],
    ["kanika", "Kanika Mann", "Actor", "halter", "long", "#c8a896", "#eee1ca", "#b8a090", "#c78c72", .98],
    ["aamrapali", "Aamrapali Dubey", "Actor", "scoop", "waves", "#262624", "#c4aa77", "#272823", "#c28d76", 1],
    ["uditi", "Uditi Singh", "Actor", "blouse", "waves", "#943d67", "#d99187", "#ede0ca", "#c67e6c", .99],
    ["arishfa", "Arishfa Khan", "Actor", "blouse", "halftie", "#edc5c5", "#c58298", "#f0dfd2", "#c9927b", .94],
    ["aman", "Aman Gandhi", "Actor", "jacket", "quiff", "#813b45", "#d3aa90", "#353039", "#ad7d68", 1.03],
    ["yung", "Yung DSA", "Rapper", "jacket", "crop", "#34343a", "#e6dcd2", "#242226", "#b37b60", 1.01],
    ["gullu", "Kushal Tanwar", "Gullu \xB7 Reality TV", "jacket", "sweep", "#48594e", "#eee9dd", "#484743", "#d09a80", 1.04],
    ["love", "Love Gill", "Actor", "kurta", "braid", "#bec78c", "#ece6bc", "#c2b993", "#c58d77", .97],
    ["rohed", "Rohed Khan", "Actor", "jacket", "quiff", "#243448", "#ded7ca", "#2a2c38", "#ba8569", 1.06],
    ["isha", "Isha Rikhi", "Actor", "halter", "long", "#811355", "#cbaa97", "#582743", "#ce9f81", 1.01],
    ["aasif", "Aasif Khan", "Actor", "jacket", "short", "#676570", "#e3e0d4", "#41404a", "#b87f61", .99],
    ["rhiti", "Rhiti Tiwari", "Singer", "graphic", "waves", "#656575", "#c78d9e", "#39343e", "#c38974", .96],
    ["scout", "Tanmay Singh", "ScoutOP \xB7 Gamer", "jersey", "quiff", "#eeeaf0", "#f2ae38", "#867e63", "#cb9277", 1],
    ["manish", "Manish Goel", "Actor", "kurta", "short", "#e7e0cb", "#907b67", "#48453f", "#c98964", 1.03],
    ["nakul", "Nakul Dhull", "Creator", "shirt", "curly", "#ece7dd", "#9b8b70", "#39383a", "#c29377", 1.04]
];
var dialogueName = id => id === "scout" ? "Scout" : id === "gullu" ? "Gullu" : cast.find(person => person.id === id) ? .name ? ? "Housemate";

function dialogueText(text) {
    return text.replace(/\b(?:Tanmay(?: Singh)?|Scout ?OP)\b/gi, "Scout").replace(/\bKushal(?: Tanwar)?\b/gi, "Gullu").replace(/तन्मय(?: सिंह)?|तनमय(?: सिंह)?|स्काउट ?ओपी/g, "Scout").replace(/कुशल (?:तंवर|तनवर)/g, "Gullu")
}
var cast = entries.map(([id, name, role, outfit, hair, color, accent, trousers, skin, scale], index) => ({
    id,
    name,
    role,
    outfit,
    hair,
    color,
    accent,
    trousers,
    skin,
    scale,
    entry: index < 16 ? "Premiere" : "Wildcard",
    portrait: "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/cast/" + (id === "scout" ? "scout-jersey-portrait" : id) + ".webp",
    featured: id === "qazi" || id === "mahhi"
}));
export {
    dialogueName,
    dialogueText,
    cast
};