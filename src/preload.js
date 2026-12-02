
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("browserAPI", {
    appName: "Firefox Mini Browser",
    version: "1.0.0"
});
