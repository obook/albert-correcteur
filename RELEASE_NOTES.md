## Albert Correcteur v0.9.17

La fenêtre de réglage affichait "Aucune limite déclarée pour ce compte." et le délai de vérification ne suivait plus le quota du compte. Depuis la version 0.9.6 de son API, Albert publie les limites à un autre endroit : l'extension les y lit.

Derrière llm-proxy, les limites restent absentes tant que le proxy ne relaie pas ce nouvel endroit.

### Téléchargements

- Firefox : extension signée par Mozilla (.xpi)
- Thunderbird : extension non signée (-non-signe.xpi)
- Chromium : [Chrome Web Store](https://chromewebstore.google.com/detail/albert-correcteur/fgmcgbjfopmllhhbfimobcnkgobdpbfa), ou archive (.zip) à charger en mode développeur
