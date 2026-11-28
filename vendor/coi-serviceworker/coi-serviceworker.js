/*! coi-serviceworker v0.1.7 - Guido Zuidhof and contributors, licensed under MIT */
// Adapted for Local Judge on GitHub Pages.
if (typeof window === 'undefined') {
    self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
    self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

    self.addEventListener("message", (ev) => {
        if (!ev.data) {
            return;
        } else if (ev.data.type === "deregister") {
            self.registration
                .unregister()
                .then(() => {
                    return self.clients.matchAll();
                })
                .then(clients => {
                    clients.forEach((client) => client.navigate(client.url));
                });
        } else if (ev.data.type === "claim") {
            ev.waitUntil(self.clients.claim());
        }
    });

    self.addEventListener("fetch", function (event) {
        const r = event.request;
        if (r.cache === "only-if-cached" && r.mode !== "same-origin") {
            return;
        }

        event.respondWith(
            fetch(r)
                .then((response) => {
                    if (response.status === 0) {
                        return response;
                    }

                    const newHeaders = new Headers(response.headers);
                    newHeaders.set("Cross-Origin-Embedder-Policy", "require-corp");
                    newHeaders.set("Cross-Origin-Resource-Policy", "cross-origin");
                    newHeaders.set("Cross-Origin-Opener-Policy", "same-origin");

                    return new Response(response.body, {
                        status: response.status,
                        statusText: response.statusText,
                        headers: newHeaders,
                    });
                })
                .catch((e) => console.error(e))
        );
    });

} else {
    (async () => {
        if (!window.isSecureContext || !navigator.serviceWorker) return;
        const workers = navigator.serviceWorker;
        const scriptURL = window.document.currentScript.src;
        const history = window.history;
        // Keep the retry guard on this navigation, including when storage is disabled.
        const alreadyReloaded = history.state?.localJudgeIsolationReload === scriptURL;
        if (alreadyReloaded) {
            const state = { ...history.state };
            delete state.localJudgeIsolationReload;
            history.replaceState(state, "");
        }
        if (window.crossOriginIsolated &&
            (!workers.controller || workers.controller.scriptURL === scriptURL)) return;

        const registration = await workers.register(scriptURL);
        // An already isolated page can adopt an updated worker without a reload.
        if (window.crossOriginIsolated) return;
        function reloadWhenControlled() {
            if (workers.controller?.scriptURL !== scriptURL) return;
            workers.removeEventListener("controllerchange", reloadWhenControlled);

            // Allow one automatic navigation, even if this browser cannot isolate.
            if (alreadyReloaded) return;
            history.replaceState({ ...history.state, localJudgeIsolationReload: scriptURL }, "");
            window.location.reload();
        }

        // The worker may claim this page before register() resolves.
        workers.addEventListener("controllerchange", reloadWhenControlled);
        if (workers.controller?.scriptURL === scriptURL) {
            reloadWhenControlled();
        } else if (registration.active?.scriptURL === scriptURL) {
            // An already-active worker will not receive another activate event.
            registration.active.postMessage({ type: "claim" });
        }
    })().catch((error) => console.error("Could not enable cross-origin isolation.", error));
}
