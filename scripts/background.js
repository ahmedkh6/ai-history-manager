/**
 * AI History Manager - Background Service Worker
 */

chrome.runtime.onInstalled.addListener(() => {
    console.log("AI History Manager installed.");
});

// We don't strictly need background logic for this version, 
// as most logic is in the popup and content scripts.
// But we keep it for future features like periodic saving.
