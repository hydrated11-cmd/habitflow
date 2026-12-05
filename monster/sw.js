/*
 * HabitFlow service worker — offline-first app shell.
 *
 * Strategy: cache-first for same-origin GET (the app is fully static and
 * versioned by the cache name), network fallback with cache update for
 * anything missed, and navigation fallback to the cached index.html so the
 * app launches with no connection.
 */
"use strict";

// Bump when shipping breaking shell changes; SWR (below) keeps the rest
// fresh automatically, so routine asset edits do NOT need a bump.
const CACHE_NAME = "habitflow-shell-v1";

const APP_SHELL = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.webmanifest",
    "./icon.svg",
    "./vendor/chart.umd.js",
    "./src/logic.js",
    "./src/state.js",
    "./src/renderer.js",
    "./src/utils.js",
    "./src/storage.js",
    "./src/events.js",
    "./src/navigation.js",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Stale-while-revalidate: serve from cache instantly (offline-first),
    // then re-fetch in the background so the cache converges on the latest
    // files. Pure cache-first would pin clients to the first-ever copy of
    // any asset whose URL never changes (no build step → no hash busting).
    event.respondWith(
        caches.match(request, { ignoreSearch: false }).then((cached) => {
            const revalidate = fetch(request)
                .then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches
                            .open(CACHE_NAME)
                            .then((cache) => cache.put(request, copy))
                            .catch(() => {});
                    }
                    return response;
                })
                .catch(() => {
                    if (cached) return cached;
                    // Offline navigation → fall back to the app shell.
                    if (request.mode === "navigate") {
                        return caches.match("./index.html");
                    }
                    return Response.error();
                });

            // Cached copy now; background revalidation refreshes the cache
            // (revalidate never rejects — its .catch returns a fallback).
            if (cached) return cached;
            return revalidate;
        }),
    );
});
