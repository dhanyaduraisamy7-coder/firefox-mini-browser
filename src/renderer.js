
// ======================================
// HTML ELEMENTS
// ======================================

const addressBar = document.getElementById("address-bar");
const searchForm = document.getElementById("search-form");

const homepage = document.getElementById("homepage");
const homepageSearch = document.getElementById("homepage-search");
const homepageInput = document.getElementById("homepage-input");

const webviewContainer = document.getElementById("webview-container");
const tabsContainer = document.getElementById("tabs");

const backButton = document.getElementById("back");
const forwardButton = document.getElementById("forward");
const reloadButton = document.getElementById("reload");
const homeButton = document.getElementById("home");
const newTabButton = document.getElementById("new-tab");

const bookmarkButton = document.getElementById("bookmark");
const historyButton = document.getElementById("history");


// ======================================
// BROWSER DATA
// ======================================

let tabs = [];
let activeTabId = null;
let nextTabId = 1;

let historyList = [];
let bookmarks = [];


// ======================================
// CREATE NEW TAB
// ======================================

function createTab() {

    const id = nextTabId++;

    const view = document.createElement("webview");

    view.className = "browser-view";
    view.setAttribute("src", "about:blank");
    view.setAttribute("allowpopups", "");

    view.style.display = "none";

    webviewContainer.appendChild(view);

    const tab = {
        id: id,
        title: "New Tab",
        url: "",
        isHome: true,
        view: view
    };

    tabs.push(tab);

    // Website navigation

    view.addEventListener("did-navigate", (event) => {

        tab.url = event.url;

        if (
            event.url !== "about:blank" &&
            (
                historyList.length === 0 ||
                historyList[historyList.length - 1] !== event.url
            )
        ) {
            historyList.push(event.url);
        }

        if (event.url !== "about:blank") {
            try {
                tab.title = new URL(event.url).hostname;
            } catch {
                tab.title = "New Tab";
            }
        }

        if (activeTabId === tab.id) {
            addressBar.value = tab.isHome ? "" : tab.url;
            renderTabs();
        }

    });

    view.addEventListener("did-navigate-in-page", (event) => {

        tab.url = event.url;

        if (activeTabId === tab.id) {
            addressBar.value = tab.isHome ? "" : tab.url;
        }

    });

    view.addEventListener("page-title-updated", (event) => {

        tab.title = event.title || "New Tab";

        if (activeTabId === tab.id) {
            renderTabs();
        }

    });

    view.addEventListener("did-fail-load", (event) => {

        if (event.errorCode !== -3) {
            console.error(
                "Website loading failed:",
                event.errorDescription
            );
        }

    });

    switchTab(id);
}


// ======================================
// RENDER TABS
// ======================================

function renderTabs() {

    tabsContainer.innerHTML = "";

    tabs.forEach((tab) => {

        const tabElement = document.createElement("div");

        tabElement.className =
            "tab" + (tab.id === activeTabId ? " active" : "");

        const title = document.createElement("span");

        title.textContent =
            tab.title.length > 20
                ? tab.title.substring(0, 20) + "..."
                : tab.title;

        const closeButton = document.createElement("button");

        closeButton.className = "close-tab";
        closeButton.textContent = "×";
        closeButton.title = "Close Tab";

        closeButton.addEventListener("click", (event) => {
            event.stopPropagation();
            closeTab(tab.id);
        });

        tabElement.appendChild(title);
        tabElement.appendChild(closeButton);

        tabElement.addEventListener("click", () => {
            switchTab(tab.id);
        });

        tabsContainer.appendChild(tabElement);

    });

}


// ======================================
// SWITCH TAB
// ======================================

function switchTab(id) {

    const selectedTab = tabs.find(tab => tab.id === id);

    if (!selectedTab) return;

    activeTabId = id;

    tabs.forEach((tab) => {

        tab.view.style.display =
            tab.id === id && !tab.isHome ? "flex" : "none";

    });

    homepage.style.display =
        selectedTab.isHome ? "flex" : "none";

    // Keep address bar empty on homepage

    addressBar.value =
        selectedTab.isHome ? "" : selectedTab.url;

    renderTabs();
}


// ======================================
// CLOSE TAB
// ======================================

function closeTab(id) {

    const index = tabs.findIndex(tab => tab.id === id);

    if (index === -1) return;

    const closingTab = tabs[index];

    closingTab.view.remove();

    tabs.splice(index, 1);

    if (tabs.length === 0) {
        activeTabId = null;
        createTab();
        return;
    }

    if (activeTabId === id) {

        const nextTab = tabs[Math.max(0, index - 1)];

        switchTab(nextTab.id);

    } else {

        renderTabs();

    }

}


// ======================================
// CONVERT INPUT INTO URL
// ======================================

function getURL(input) {

    input = input.trim();

    if (!input) return null;

    if (/^https?:\/\//i.test(input)) {

        try {
            return new URL(input).href;
        } catch {
            return null;
        }

    }

    if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(input)) {
        return null;
    }

    if (input.includes(".") && !input.includes(" ")) {

        try {
            return new URL("https://" + input).href;
        } catch {
            return null;
        }

    }

    return "https://www.google.com/search?q=" +
        encodeURIComponent(input);

}


// ======================================
// NAVIGATE TO WEBSITE
// ======================================

async function navigate(input) {

    const url = getURL(input);

    if (!url) {
        alert("Please enter a valid website or search term.");
        return;
    }

    let tab = tabs.find(item => item.id === activeTabId);

    if (!tab) {
        createTab();
        tab = tabs.find(item => item.id === activeTabId);
    }

    tab.isHome = false;
    tab.url = url;
    tab.title = "Loading...";

    switchTab(tab.id);

    addressBar.value = url;

    try {

        await tab.view.loadURL(url);

    } catch (error) {

        console.error("Navigation error:", error);

        alert("Unable to load the website. Check your internet connection.");

    }

}


// ======================================
// ADDRESS BAR SEARCH
// ======================================

searchForm.addEventListener("submit", (event) => {

    event.preventDefault();
    navigate(addressBar.value);

});


// ======================================
// HOMEPAGE SEARCH
// ======================================

homepageSearch.addEventListener("submit", (event) => {

    event.preventDefault();
    navigate(homepageInput.value);

});


// ======================================
// QUICK LINKS
// ======================================

document.querySelectorAll(".quick-links a").forEach((link) => {

    link.addEventListener("click", (event) => {

        event.preventDefault();
        navigate(link.href);

    });

});


// ======================================
// BACK BUTTON
// ======================================

backButton.addEventListener("click", () => {

    const tab = tabs.find(item => item.id === activeTabId);

    if (tab && !tab.isHome && tab.view.canGoBack()) {
        tab.view.goBack();
    }

});


// ======================================
// FORWARD BUTTON
// ======================================

forwardButton.addEventListener("click", () => {

    const tab = tabs.find(item => item.id === activeTabId);

    if (tab && !tab.isHome && tab.view.canGoForward()) {
        tab.view.goForward();
    }

});


// ======================================
// RELOAD BUTTON
// ======================================

reloadButton.addEventListener("click", () => {

    const tab = tabs.find(item => item.id === activeTabId);

    if (tab && !tab.isHome) {
        tab.view.reload();
    }

});


// ======================================
// HOME BUTTON
// ======================================

homeButton.addEventListener("click", () => {

    const tab = tabs.find(item => item.id === activeTabId);

    if (!tab) return;

    tab.isHome = true;
    tab.url = "";
    tab.title = "New Tab";

    homepageInput.value = "";

    switchTab(tab.id);

});


// ======================================
// NEW TAB BUTTON
// ======================================

newTabButton.addEventListener("click", () => {

    homepageInput.value = "";
    createTab();

});


// ======================================
// BOOKMARK BUTTON
// ======================================

bookmarkButton.addEventListener("click", () => {

    const tab = tabs.find(item => item.id === activeTabId);

    if (!tab || tab.isHome || !tab.url) {
        alert("Open a website before bookmarking.");
        return;
    }

    if (!bookmarks.includes(tab.url)) {

        bookmarks.push(tab.url);
        alert("Bookmark added successfully!");

    } else {

        alert("This website is already bookmarked.");

    }

});


// ======================================
// HISTORY BUTTON
// ======================================

historyButton.addEventListener("click", () => {

    if (historyList.length === 0) {
        alert("No browsing history available.");
        return;
    }

    alert(
        "Browsing History:\n\n" +
        historyList.slice().reverse().join("\n")
    );

});


// ======================================
// KEYBOARD SHORTCUTS
// ======================================

document.addEventListener("keydown", (event) => {

    if (event.ctrlKey && event.key.toLowerCase() === "l") {

        event.preventDefault();
        addressBar.focus();
        addressBar.select();

    }

    if (event.ctrlKey && event.key.toLowerCase() === "t") {

        event.preventDefault();
        createTab();

    }

    if (event.ctrlKey && event.key.toLowerCase() === "w") {

        event.preventDefault();

        if (activeTabId !== null) {
            closeTab(activeTabId);
        }

    }

});


// ======================================
// APPLICATION INFORMATION
// ======================================

console.log("Application:", window.browserAPI?.appName);
console.log("Version:", window.browserAPI?.version);


// ======================================
// START BROWSER
// ======================================

createTab();

// Explicitly keep the initial address bar empty

addressBar.value = "";

console.log("Firefox Mini Browser is ready!");
