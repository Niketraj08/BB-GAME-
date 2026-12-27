function browserStore(key) {
    const temporary = new Map;
    return {
        getItem(name) {
            if (temporary.has(name)) return temporary.get(name);
            try {
                return globalThis[key] ? .getItem(name) ? ? null
            } catch {
                return null
            }
        },
        setItem(name, value) {
            const text = String(value);
            try {
                globalThis[key].setItem(name, text);
                temporary.delete(name)
            } catch {
                temporary.set(name, text)
            }
        },
        removeItem(name) {
            try {
                globalThis[key].removeItem(name);
                temporary.delete(name)
            } catch {
                temporary.set(name, null)
            }
        },
        json(name, fallback) {
            try {
                return JSON.parse(this.getItem(name)) ? ? fallback
            } catch {
                this.removeItem(name);
                return fallback
            }
        }
    }
}
var deviceStore = browserStore("localStorage");
var tabStore = browserStore("sessionStorage");
export {
    deviceStore,
    tabStore
};