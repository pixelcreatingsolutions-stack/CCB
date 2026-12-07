self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let dados;
  try {
    dados = event.data.json();
  } catch {
    dados = { title: "Escala de Porteiros", body: event.data.text() };
  }
  event.waitUntil(
    self.registration.showNotification(dados.title || "Escala de Porteiros", {
      body: dados.body,
      icon: "/icone/192",
      badge: "/icone/192",
      vibrate: [100, 50, 100],
      data: { url: dados.url || "/escala" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/escala", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (janela.url === url && "focus" in janela) return janela.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
